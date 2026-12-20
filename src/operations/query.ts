import { checkArity, checkCallback } from "../internal/type-checking.js";
import type { Predicate } from "../types.js";

/** 不把底层数组作为回调的第三个参数传给调用方。 */
export function predicateFor<T>(predicate: Predicate<T>, arity: number): Predicate<T> {
    checkArity(arity, 1);
    checkCallback(predicate);
    return (item, index) => predicate(item, index);
}
