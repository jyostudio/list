import { ReadOnlyList } from "./read-only-list.js";
import type { BoundList, Builtin, Comparison, ConstructorType, Converter, ForEachCallback, ListValue, NativeType, Predicate } from "./types.js";
export { ReadOnlyList };
export type { ConstructorType, ListValue, NativeType };
/** 强类型对象列表，存储只由实例持有，所有视图共享同一数组。 */
export default class List<T> extends ReadOnlyList<T> {
    #private;
    [index: number]: ListValue<T>;
    get length(): number;
    get [Symbol.isConcatSpreadable](): boolean;
    get [Symbol.toStringTag](): string;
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
    /** 返回已绑定元素类型的构造器，可用作 overload 的参数描述符。 */
    static T<T>(type: Builtin<T>): BoundList<T>;
    static T<T>(type: ConstructorType<T>): BoundList<T>;
    [Symbol.iterator](): IterableIterator<ListValue<T>>;
    /** 可在循环外缓存此方法；和下标读取一样，越界返回 undefined。 */
    get(index: number): ListValue<T> | undefined;
    /** 覆盖已有元素，执行与下标写入相同的范围和类型检查。 */
    set(index: number, value: ListValue<T>): void;
    /**
     * 添加一个元素
     * @param item 要添加的元素
     */
    add(item: ListValue<T>): void;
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
    /**
     * 返回一个只读的 List
     * @returns 只读的 List
     */
    asReadOnly(): ReadOnlyList<T>;
    /**
     * 合并两个 List
     * @param list 要合并的 List
     * @returns 合并后的 List
     */
    concat(list: ListValue<T>[] | List<T>): List<T>;
    /**
     * 清空所有元素
     */
    clear(): void;
    /**
     * 复制一个 List
     * @returns 复制的 List
     */
    clone(): List<T>;
    /**
     * 判断是否包含某个元素
     * @param item 要判断的元素
     * @returns 是否包含
     */
    contains(item: ListValue<T>): boolean;
    /**
     * 将当前 List 的元素转换为另一种类型，并返回包含转换后元素的 List
     * @param targetType 目标类型构造函数
     * @param converter 转换函数
     * @returns 转换后的 List
     */
    convertAll<U>(targetType: Builtin<U>, converter: Converter<T, NoInfer<U>>): List<U>;
    convertAll<U>(targetType: ConstructorType<U>, converter: Converter<T, NoInfer<U>>): List<U>;
    /**
     * 复制到一个数组
     * @param array 目标数组
     * @param arrayIndex 数组起始位置
     * @param count 复制数量
     */
    copyTo(array: ListValue<T>[], arrayIndex?: number, count?: number): void;
    /**
     * 确定 List 中是否包含与指定谓词定义的条件匹配的元素
     * @param predicate 判断函数
     * @returns 是否包含
     */
    exists(predicate: Predicate<T>): boolean;
    /**
     * 检索与指定谓词定义的条件匹配的所有元素
     * @param predicate 判断函数
     * @returns 包含所有匹配元素的 List
     */
    findAll(predicate: Predicate<T>): List<T>;
    /**
     * 对 List 中每个元素执行指定操作
     * @param callback 操作函数
     */
    forEach(callback: ForEachCallback<T, this>): void;
    /**
     * 搜索与指定谓词所定义的条件相匹配的元素，并返回整个 List 中的第一个匹配元素
     * @param predicate 判断函数
     * @returns 符合条件的元素
     */
    find(predicate: Predicate<T>): ListValue<T> | undefined;
    /**
     * 搜索与指定谓词所定义的条件相匹配的元素，并返回整个 List 中的第一个匹配元素的从零开始的索引
     * @param predicate 判断函数
     * @returns 符合条件的元素索引
     */
    findIndex(predicate: Predicate<T>): number;
    /**
     * 搜索与指定谓词所定义的条件相匹配的元素，并返回整个 List 中的最后一个匹配元素
     * @param predicate 判断函数
     * @returns 符合条件的元素
     */
    findLast(predicate: Predicate<T>): ListValue<T> | undefined;
    /**
     * 搜索与指定谓词所定义的条件相匹配的元素，并返回整个 List 中的最后一个匹配元素的从零开始的索引
     * @param predicate 判断函数
     * @returns 符合条件的元素索引
     */
    findLastIndex(predicate: Predicate<T>): number;
    /**
     * 获取内部元素类型
     * @returns 元素类型
     */
    getInnerType(): ConstructorType<T>;
    /**
     * 将元素插入 List 的指定索引处
     * @param index 索引
     * @param item 要插入的元素
     */
    insert(index: number, item: ListValue<T>): void;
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
    /**
     * 搜索指定的对象，并返回整个 List 中第一个匹配项的从零开始的索引
     * @param item 要搜索的元素
     * @returns 元素索引
     */
    indexOf(item: ListValue<T>): number;
    /**
     * 搜索指定的对象，并返回整个 List 中最后一个匹配项的从零开始的索引
     * @param item 要搜索的元素
     * @returns 元素索引
     */
    lastIndexOf(item: ListValue<T>): number;
    /**
     * 从 List 中移除特定对象的第一个匹配项
     * @param item 要移除的元素
     * @returns 是否成功移除
     */
    remove(item: ListValue<T>): boolean;
    /**
     * 移除 List 中指定索引处的元素
     * @param index 索引
     */
    removeAt(index: number): void;
    /**
     * 删除与指定谓词所定义的条件匹配的所有元素
     * @param predicate 判断函数
     * @returns 删除数量
     */
    removeAll(predicate: Predicate<T>): number;
    /**
     * 移除 List 中指定索引处的元素
     * @param index 索引
     * @param count 移除数量
     */
    removeRange(index: number, count: number): void;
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
    /**
     * 在源 List 中创建元素范围的浅表副本
     * @param start 起始索引
     * @param end 结束索引（不包含）
     * @returns 新 List
     */
    slice(start: number, end: number): List<T>;
    /**
     * 使用默认比较器对整个 List 中的元素进行排序
     */
    sort(): void;
    /**
     * 使用指定的比较器对整个 List 中的元素进行排序
     * @param compareFn 比较函数
     */
    sort(compareFn: Comparison<T>): void;
    /**
     * 将整个 List 中的元素复制到新数组中
     * @returns 新数组
     */
    toArray(): ListValue<T>[];
    /**
     * 判断是否所有元素都符合条件
     * @param predicate 判断函数
     * @returns 是否所有元素都符合条件
     */
    trueForAll(predicate: Predicate<T>): boolean;
    /**
     * 串联 List 的成员，其中在每个成员之间使用指定的分隔符
     * @param separator 分隔符
     * @returns 拼接后的字符串
     */
    join(separator?: string): string;
    /**
     * 返回 List 的字符串表示形式
     * @returns 字符串
     */
    toString(): string;
}
