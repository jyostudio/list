import type { Predicate } from "../types.js";
/** 不把底层数组作为回调的第三个参数传给调用方。 */
export declare function predicateFor<T>(predicate: Predicate<T>, arity: number): Predicate<T>;
