import type List from "../list.js";
import type { ListValue, Predicate } from "../types.js";
import { checkArity, checkCount, checkRange, rangeArgs, type Matcher } from "../internal/type-checking.js";

export type RangeArgs<T> = ListValue<T>[] | [ListValue<T>[] | List<T>];

function isCollection<T>(args: RangeArgs<T>, ListClass: typeof List): args is [ListValue<T>[] | List<T>] {
    return args.length === 1 && (Array.isArray(args[0]) || args[0] instanceof ListClass);
}

/** 先快照 List，避免来源是自身或同源只读视图时无限增长。 */
export function rangeItems<T>(args: RangeArgs<T>, ListClass: typeof List): ListValue<T>[] {
    if (isCollection(args, ListClass)) {
        const source: ListValue<T>[] | List<T> = args[0];
        return source instanceof ListClass ? source.toArray() : source;
    }
    return args;
}

/** 上限以内用单次原生 splice；大批量避免引擎的函数实参数量限制。 */
export function insertRange<T>(items: ListValue<T>[], index: number, source: ListValue<T>[], match: Matcher<T>): void {
    const count = source.length;
    if (!count) return;
    checkCount(items.length + count);
    const values = new Array<ListValue<T>>(count);
    for (let i = 0; i < count; i++) values[i] = match(source[i]);
    if (count <= 8192) {
        items.splice(index, 0, ...values);
        return;
    }
    const end = items.length;
    items.length = end + count;
    items.copyWithin(index + count, index, end);
    for (let i = 0; i < count; i++) items[index + i] = values[i];
}

export function removeAll<T>(items: ListValue<T>[], predicate: Predicate<T>): number {
    // 保留从后向前的谓词顺序。先标记，再稳定压缩，谓词抛错不会留下半个结果。
    const length = items.length;
    let removed: Uint8Array | undefined;
    for (let i = length - 1; i >= 0; i--) {
        const drop = predicate(items[i], i);
        if (items.length !== length) throw new Error("removeAll 的回调不能改变列表长度。");
        if (drop) {
            removed ??= new Uint8Array(length);
            removed[i] = 1;
        }
    }
    if (!removed) return 0;
    let write = 0;
    for (let i = 0; i < length; i++) {
        if (!removed[i]) items[write++] = items[i];
    }
    items.length = write;
    return length - write;
}

export function reverse<T>(items: T[], ...args: [] | [number, number]): void {
    if (args.length === 0) {
        items.reverse();
        return;
    }
    checkArity(args.length, 2);
    const [index, count] = rangeArgs(args[0], args[1]);
    checkRange(items.length, index, count);
    for (let left = index, right = index + count - 1; left < right; left++, right--) {
        [items[left], items[right]] = [items[right], items[left]];
    }
}
