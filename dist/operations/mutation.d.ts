import type List from "../list.js";
import type { ListValue, Predicate } from "../types.js";
import { type Matcher } from "../internal/type-checking.js";
export type RangeArgs<T> = ListValue<T>[] | [ListValue<T>[] | List<T>];
/** 先快照 List，避免来源是自身或同源只读视图时无限增长。 */
export declare function rangeItems<T>(args: RangeArgs<T>, ListClass: typeof List): ListValue<T>[];
/** 上限以内用单次原生 splice；大批量避免引擎的函数实参数量限制。 */
export declare function insertRange<T>(items: ListValue<T>[], index: number, source: ListValue<T>[], match: Matcher<T>): void;
export declare function removeAll<T>(items: ListValue<T>[], predicate: Predicate<T>): number;
export declare function reverse<T>(items: T[], ...args: [] | [number, number]): void;
