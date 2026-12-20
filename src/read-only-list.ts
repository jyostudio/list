import type List from "./list.js";
import type { BoundList, Builtin, ConstructorType, Converter, ForEachCallback, ListValue, Predicate } from "./types.js";

/**
 * 只读的强类型对象列表
 */
export abstract class ReadOnlyList<T> {
    readonly [index: number]: ListValue<T>;

    /**
     * 获取包含的元素数
     */
    abstract get length(): number;

    /** 按索引顺序遍历，视图与原列表共享数据。 */
    abstract [Symbol.iterator](): IterableIterator<ListValue<T>>;

    /** 按下标读取，越界返回 undefined。 */
    abstract get(index: number): ListValue<T> | undefined;

    /**
     * 获取指定元素类型的 List 类型
     * @param _innerType 元素类型构造函数
     */
    static T<T>(_innerType: ConstructorType<T>): BoundList<T> {
        throw new Error("Method not implemented.");
    }

    /**
     * 合并两个 List
     * @param list 要合并的 List
     * @returns 合并后的 List
     */
    abstract concat(list: ListValue<T>[] | List<T>): List<T>;

    /**
     * 复制一个 List
     * @returns 复制的 List
     */
    abstract clone(): List<T>;

    /**
     * 判断是否包含某个元素
     * @param item 要判断的元素
     * @returns 是否包含
     */
    abstract contains(item: ListValue<T>): boolean;

    /**
     * 将当前 List 的元素转换为另一种类型，并返回包含转换后元素的 List
     * @param targetType 目标类型构造函数
     * @param converter 转换函数
     * @returns 转换后的 List
     */
    abstract convertAll<U>(targetType: Builtin<U>, converter: Converter<T, NoInfer<U>>): List<U>;
    abstract convertAll<U>(targetType: ConstructorType<U>, converter: Converter<T, NoInfer<U>>): List<U>;

    /**
     * 复制到一个数组
     * @param array 目标数组
     * @param arrayIndex 数组起始位置
     * @param count 复制数量
     */
    abstract copyTo(array: ListValue<T>[], arrayIndex?: number, count?: number): void;

    /**
     * 确定 List 中是否包含与指定谓词定义的条件匹配的元素
     * @param predicate 判断函数
     * @returns 是否包含
     */
    abstract exists(predicate: Predicate<T>): boolean;

    /**
     * 检索与指定谓词定义的条件匹配的所有元素
     * @param predicate 判断函数
     * @returns 包含所有匹配元素的 List
     */
    abstract findAll(predicate: Predicate<T>): List<T>;

    /**
     * 对 List 中每个元素执行指定操作
     * @param callback 操作函数
     */
    abstract forEach(callback: ForEachCallback<T, this>): void;

    /**
     * 搜索与指定谓词所定义的条件相匹配的元素，并返回整个 List 中的第一个匹配元素
     * @param predicate 判断函数
     * @returns 符合条件的元素
     */
    abstract find(predicate: Predicate<T>): ListValue<T> | undefined;

    /**
     * 搜索与指定谓词所定义的条件相匹配的元素，并返回整个 List 中的第一个匹配元素的从零开始的索引
     * @param predicate 判断函数
     * @returns 符合条件的元素索引
     */
    abstract findIndex(predicate: Predicate<T>): number;

    /**
     * 搜索与指定谓词所定义的条件相匹配的元素，并返回整个 List 中的最后一个匹配元素
     * @param predicate 判断函数
     * @returns 符合条件的元素
     */
    abstract findLast(predicate: Predicate<T>): ListValue<T> | undefined;

    /**
     * 搜索与指定谓词所定义的条件相匹配的元素，并返回整个 List 中的最后一个匹配元素的从零开始的索引
     * @param predicate 判断函数
     * @returns 符合条件的元素索引
     */
    abstract findLastIndex(predicate: Predicate<T>): number;

    /**
     * 获取内部元素类型
     * @returns 元素类型
     */
    abstract getInnerType(): ConstructorType<T>;

    /**
     * 搜索指定的对象，并返回整个 List 中第一个匹配项的从零开始的索引
     * @param item 要搜索的元素
     * @returns 元素索引
     */
    abstract indexOf(item: ListValue<T>): number;

    /**
     * 搜索指定的对象，并返回整个 List 中最后一个匹配项的从零开始的索引
     * @param item 要搜索的元素
     * @returns 元素索引
     */
    abstract lastIndexOf(item: ListValue<T>): number;

    /**
     * 在源 List 中创建元素范围的浅表副本
     * @param start 起始索引
     * @param end 结束索引（不包含）
     * @returns 新 List
     */
    abstract slice(start: number, end: number): List<T>;

    /**
     * 将整个 List 中的元素复制到新数组中
     * @returns 新数组
     */
    abstract toArray(): ListValue<T>[];

    /**
     * 判断是否所有元素都符合条件
     * @param predicate 判断函数
     * @returns 是否所有元素都符合条件
     */
    abstract trueForAll(predicate: Predicate<T>): boolean;

    /**
     * 串联 List 的成员，其中在每个成员之间使用指定的分隔符
     * @param separator 分隔符
     * @returns 拼接后的字符串
     */
    abstract join(separator?: string): string;

    /**
     * 返回 List 的字符串表示形式
     * @returns 字符串
     */
    abstract toString(): string;
}
