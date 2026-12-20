import { ReadOnlyList } from "./read-only-list.js";
import type { BoundList, Builtin, Comparison, ConstructorType, Converter, ForEachCallback, ListValue, NativeType, Predicate } from "./types.js";
import { isSchema } from "./overload-signature.js";
import { createView, typedList } from "./internal/proxy.js";
import {
    checkArity, checkCallback, checkInsertRange, checkRange, createMatcher,
    fillDefaults, indexArg, rangeArgs, type Matcher,
} from "./internal/type-checking.js";
import { insertRange, rangeItems, removeAll, reverse, type RangeArgs } from "./operations/mutation.js";
import { predicateFor } from "./operations/query.js";
import { copyTo, join } from "./operations/transform.js";

export { ReadOnlyList };
export type { ConstructorType, ListValue, NativeType };

// 只接管本模块新建且已经校验的数组；调用方传来的数组始终复制，不能共享可写存储。
const owned = new WeakSet<object>();

function checkType(type: unknown): void {
    if (typeof type !== "function" && !isSchema(type)) throw new TypeError("必须指定列表元素的类型。");
}

/** 强类型对象列表，存储只由实例持有，所有视图共享同一数组。 */
export default class List<T> extends ReadOnlyList<T> {
    [index: number]: ListValue<T>;
    readonly #items: ListValue<T>[];
    readonly #type: ConstructorType<T>;
    readonly #view: this;
    readonly #match: Matcher<T>;

    get length() { return this.#items.length; }
    get [Symbol.isConcatSpreadable]() { return true; }
    get [Symbol.toStringTag]() { return `List<${this.#type.name ?? "JSONSchema"}>`; }

    /** 从内置构造器推导原始类型。 */
    constructor(innerType: Builtin<T>, ...args: [] | [number | ListValue<T>[] | List<T>]);

    /**
     * 初始化 List 类的新实例
     * @param innerType 元素类型构造函数
     */
    constructor(innerType: ConstructorType<T>);
    /**
     * 初始化 List 类的新实例
     * @param innerType 元素类型构造函数
     * @param list 要复制的元素列表
     */
    constructor(innerType: ConstructorType<T>, list: ListValue<T>[] | List<T>);
    /**
     * 初始化 List 类的新实例
     * @param innerType 元素类型构造函数
     * @param count 初始元素数量
     */
    constructor(innerType: ConstructorType<T>, count: number);
    constructor(type: ConstructorType<T>, source?: number | ListValue<T>[] | List<T>) {
        super();
        checkType(type);
        this.#type = type;
        const match = this.#match = createMatcher(type);
        if (arguments.length === 1) {
            this.#items = [];
        } else if (arguments.length === 2 && typeof source === "number") {
            const items: ListValue<T>[] = [];
            fillDefaults(type, source, value => items.push(match(value)));
            this.#items = items;
        } else if (arguments.length === 2 && Array.isArray(source)) {
            if (owned.delete(source)) {
                this.#items = source;
            } else {
                const items = new Array<ListValue<T>>(source.length);
                for (let i = 0; i < items.length; i++) items[i] = match(source[i]);
                this.#items = items;
            }
        } else if (arguments.length === 2 && source instanceof List) {
            if (source.getInnerType() !== type) {
                throw new TypeError("列表元素类型不匹配。");
            }
            const items: ListValue<T>[] = [];
            for (const item of source) items.push(match(item));
            this.#items = items;
        } else {
            throw new TypeError("列表初始值必须为数组、List 或元素数量。");
        }
        this.#view = createView<T, this>(this, this.#items, type, match);
        return this.#view;
    }

    /** 返回已绑定元素类型的构造器，可用作 overload 的参数描述符。 */
    static T<T>(type: Builtin<T>): BoundList<T>;
    static T<T>(type: ConstructorType<T>): BoundList<T>;
    static T<T>(type: ConstructorType<T>): BoundList<T> {
        if (arguments.length !== 1) throw new TypeError("必须指定一个元素类型。");
        checkType(type);
        return typedList(List, type);
    }

    [Symbol.iterator](): IterableIterator<ListValue<T>> {
        return this.#items.values();
    }

    /** 可在循环外缓存此方法；和下标读取一样，越界返回 undefined。 */
    get(index: number): ListValue<T> | undefined {
        if (!Number.isInteger(index) || index < 0 || index >= this.#items.length) return undefined;
        return this.#items[index];
    }

    /** 覆盖已有元素，执行与下标写入相同的范围和类型检查。 */
    set(index: number, value: ListValue<T>): void {
        checkRange(this.#items.length, index);
        this.#items[index] = this.#match(value);
    }

    static #fromOwned<U>(type: ConstructorType<U>, items: ListValue<U>[]): List<U> {
        owned.add(items);
        return new List<U>(type, items);
    }

    /**
     * 添加一个元素
     * @param item 要添加的元素
     */
    add(item: ListValue<T>): void {
        this.#items.push(this.#match(item));
    }

    /**
     * 添加一组元素
     * @param list 要添加的元素列表
     */
    addRange(list: ListValue<T>[] | List<T>): void;
    /**
     * 添加一组元素
     * @param items 要添加的元素列表
     */
    addRange(...items: ListValue<T>[]): void;
    addRange(...items: RangeArgs<T>): void {
        const source = rangeItems<T>(items, List);
        const target = this.#items, match = this.#match;
        for (let i = 0; i < source.length; i++) target.push(match(source[i]));
    }

    /**
     * 返回一个只读的 List
     * @returns 只读的 List
     */
    asReadOnly(): ReadOnlyList<T> {
        checkArity(arguments.length, 0);
        return createView<T, this>(this, this.#items, this.#type, this.#match, true);
    }

    /**
     * 合并两个 List
     * @param list 要合并的 List
     * @returns 合并后的 List
     */
    concat(list: ListValue<T>[] | List<T>): List<T> {
        if (arguments.length !== 1 || !(Array.isArray(list) || list instanceof List)) throw new TypeError("需要数组或 List。");
        const result = this.clone();
        result.addRange(list);
        return result;
    }

    /**
     * 清空所有元素
     */
    clear(): void {
        checkArity(arguments.length, 0);
        this.#items.length = 0;
    }

    /**
     * 复制一个 List
     * @returns 复制的 List
     */
    clone(): List<T> {
        checkArity(arguments.length, 0);
        return List.#fromOwned<T>(this.#type, this.#items.slice());
    }

    /**
     * 判断是否包含某个元素
     * @param item 要判断的元素
     * @returns 是否包含
     */
    contains(item: ListValue<T>): boolean {
        checkArity(arguments.length, 1);
        return this.#items.includes(this.#match(item));
    }

    /**
     * 将当前 List 的元素转换为另一种类型，并返回包含转换后元素的 List
     * @param targetType 目标类型构造函数
     * @param converter 转换函数
     * @returns 转换后的 List
     */
    convertAll<U>(targetType: Builtin<U>, converter: Converter<T, NoInfer<U>>): List<U>;
    convertAll<U>(targetType: ConstructorType<U>, converter: Converter<T, NoInfer<U>>): List<U>;
    convertAll<U>(targetType: ConstructorType<U>, converter: Converter<T, U>): List<U> {
        if (arguments.length !== 2) throw new TypeError("需要目标类型和转换函数。");
        checkCallback(converter);
        checkType(targetType);
        const match = createMatcher(targetType);
        const values = this.#items;
        const result: ListValue<U>[] = [];
        for (let i = 0; i < values.length; i++) result.push(match(converter(values[i])));
        return List.#fromOwned<U>(targetType, result);
    }

    /**
     * 复制到一个数组
     * @param array 目标数组
     * @param arrayIndex 数组起始位置
     * @param count 复制数量
     */
    copyTo(array: ListValue<T>[], arrayIndex?: number, count?: number): void {
        checkArity(arguments.length, 1, 3);
        copyTo(this.#items, array, arrayIndex, count, arguments.length);
    }

    /**
     * 确定 List 中是否包含与指定谓词定义的条件匹配的元素
     * @param predicate 判断函数
     * @returns 是否包含
     */
    exists(predicate: Predicate<T>): boolean {
        return this.#items.some(predicateFor(predicate, arguments.length));
    }

    /**
     * 检索与指定谓词定义的条件匹配的所有元素
     * @param predicate 判断函数
     * @returns 包含所有匹配元素的 List
     */
    findAll(predicate: Predicate<T>): List<T> {
        checkArity(arguments.length, 1);
        checkCallback(predicate);
        const values = this.#items, length = values.length;
        const result: ListValue<T>[] = [];
        for (let i = 0; i < length && i < values.length; i++) {
            const value = values[i];
            if (predicate(value, i)) result.push(value);
        }
        return List.#fromOwned<T>(this.#type, result);
    }

    /**
     * 对 List 中每个元素执行指定操作
     * @param callback 操作函数
     */
    forEach(callback: ForEachCallback<T, this>): void {
        checkArity(arguments.length, 1);
        checkCallback(callback);
        this.#items.forEach((item, index) => callback(item, index, this.#view));
    }

    /**
     * 搜索与指定谓词所定义的条件相匹配的元素，并返回整个 List 中的第一个匹配元素
     * @param predicate 判断函数
     * @returns 符合条件的元素
     */
    find(predicate: Predicate<T>): ListValue<T> | undefined {
        return this.#items.find(predicateFor(predicate, arguments.length));
    }

    /**
     * 搜索与指定谓词所定义的条件相匹配的元素，并返回整个 List 中的第一个匹配元素的从零开始的索引
     * @param predicate 判断函数
     * @returns 符合条件的元素索引
     */
    findIndex(predicate: Predicate<T>): number {
        return this.#items.findIndex(predicateFor(predicate, arguments.length));
    }

    /**
     * 搜索与指定谓词所定义的条件相匹配的元素，并返回整个 List 中的最后一个匹配元素
     * @param predicate 判断函数
     * @returns 符合条件的元素
     */
    findLast(predicate: Predicate<T>): ListValue<T> | undefined {
        return this.#items.findLast(predicateFor(predicate, arguments.length));
    }

    /**
     * 搜索与指定谓词所定义的条件相匹配的元素，并返回整个 List 中的最后一个匹配元素的从零开始的索引
     * @param predicate 判断函数
     * @returns 符合条件的元素索引
     */
    findLastIndex(predicate: Predicate<T>): number {
        return this.#items.findLastIndex(predicateFor(predicate, arguments.length));
    }

    /**
     * 获取内部元素类型
     * @returns 元素类型
     */
    getInnerType(): ConstructorType<T> {
        checkArity(arguments.length, 0);
        return this.#type;
    }

    /**
     * 将元素插入 List 的指定索引处
     * @param index 索引
     * @param item 要插入的元素
     */
    insert(index: number, item: ListValue<T>): void {
        checkArity(arguments.length, 2);
        const position = indexArg(index);
        checkInsertRange(this.length, position);
        this.#items.splice(position, 0, this.#match(item));
    }

    /**
     * 将集合的元素插入 List 的指定索引处
     * @param index 索引
     * @param list 要插入的元素列表
     */
    insertRange(index: number, list: ListValue<T>[] | List<T>): void;
    /**
     * 将集合的元素插入 List 的指定索引处
     * @param index 索引
     * @param items 要插入的元素列表
     */
    insertRange(index: number, ...items: ListValue<T>[]): void;
    insertRange(index: number, ...items: RangeArgs<T>): void {
        checkInsertRange(this.length, index);
        insertRange<T>(this.#items, index, rangeItems<T>(items, List), this.#match);
    }

    /**
     * 搜索指定的对象，并返回整个 List 中第一个匹配项的从零开始的索引
     * @param item 要搜索的元素
     * @returns 元素索引
     */
    indexOf(item: ListValue<T>): number {
        checkArity(arguments.length, 1);
        return this.#items.indexOf(this.#match(item));
    }

    /**
     * 搜索指定的对象，并返回整个 List 中最后一个匹配项的从零开始的索引
     * @param item 要搜索的元素
     * @returns 元素索引
     */
    lastIndexOf(item: ListValue<T>): number {
        checkArity(arguments.length, 1);
        return this.#items.lastIndexOf(this.#match(item));
    }

    /**
     * 从 List 中移除特定对象的第一个匹配项
     * @param item 要移除的元素
     * @returns 是否成功移除
     */
    remove(item: ListValue<T>): boolean {
        checkArity(arguments.length, 1);
        const index = this.#items.indexOf(this.#match(item));
        if (index < 0) return false;
        this.#items.splice(index, 1);
        return true;
    }

    /**
     * 移除 List 中指定索引处的元素
     * @param index 索引
     */
    removeAt(index: number): void {
        checkArity(arguments.length, 1);
        index = indexArg(index);
        checkRange(this.length, index);
        this.#items.splice(index, 1);
    }

    /**
     * 删除与指定谓词所定义的条件匹配的所有元素
     * @param predicate 判断函数
     * @returns 删除数量
     */
    removeAll(predicate: Predicate<T>): number {
        checkArity(arguments.length, 1);
        checkCallback(predicate);
        return removeAll(this.#items, predicate);
    }

    /**
     * 移除 List 中指定索引处的元素
     * @param index 索引
     * @param count 移除数量
     */
    removeRange(index: number, count: number): void {
        checkArity(arguments.length, 2);
        [index, count] = rangeArgs(index, count);
        checkRange(this.length, index, count);
        this.#items.splice(index, count);
    }

    /**
     * 反转整个 List 中元素的顺序
     */
    reverse(): void;
    /**
     * 反转整个 List 中元素的顺序
     * @param index 起始索引
     * @param count 反转数量
     */
    reverse(index: number, count: number): void;
    reverse(...args: [] | [number, number]): void {
        reverse(this.#items, ...args);
    }

    /**
     * 在源 List 中创建元素范围的浅表副本
     * @param start 起始索引
     * @param end 结束索引（不包含）
     * @returns 新 List
     */
    slice(start: number, end: number): List<T> {
        checkArity(arguments.length, 2);
        [start, end] = rangeArgs(start, end);
        return List.#fromOwned<T>(this.#type, this.#items.slice(start, end));
    }

    /**
     * 使用默认比较器对整个 List 中的元素进行排序
     */
    sort(): void;
    /**
     * 使用指定的比较器对整个 List 中的元素进行排序
     * @param compareFn 比较函数
     */
    sort(compareFn: Comparison<T>): void;
    sort(compareFn?: Comparison<T>): void {
        checkArity(arguments.length, 0, 1);
        if (arguments.length === 1) checkCallback(compareFn);
        this.#items.sort(compareFn);
    }

    /**
     * 将整个 List 中的元素复制到新数组中
     * @returns 新数组
     */
    toArray(): ListValue<T>[] {
        checkArity(arguments.length, 0);
        return this.#items.slice();
    }

    /**
     * 判断是否所有元素都符合条件
     * @param predicate 判断函数
     * @returns 是否所有元素都符合条件
     */
    trueForAll(predicate: Predicate<T>): boolean {
        return this.#items.every(predicateFor(predicate, arguments.length));
    }

    /**
     * 串联 List 的成员，其中在每个成员之间使用指定的分隔符
     * @param separator 分隔符
     * @returns 拼接后的字符串
     */
    join(separator?: string): string {
        checkArity(arguments.length, 0, 1);
        return join(this.#items, separator, arguments.length);
    }

    /**
     * 返回 List 的字符串表示形式
     * @returns 字符串
     */
    toString(): string {
        return this.#items.toString();
    }
}
