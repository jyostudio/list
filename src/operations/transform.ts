import { checkCount, indexArg, separatorArg } from "../internal/type-checking.js";

export function copyTo<T>(items: readonly T[], target: T[], start: number | undefined, count: number | undefined, arity: number): void {
    if (!Array.isArray(target)) throw new TypeError("目标必须是数组。");
    if ((arity >= 2 && start === undefined) || (arity === 3 && count === undefined)) {
        throw new TypeError("起始位置和复制数量必须是数字。");
    }
    const offset = start === undefined ? 0 : indexArg(start);
    const size = count === undefined ? items.length : indexArg(count);
    checkCount(offset);
    checkCount(size);
    if (size > items.length || offset + size > 0xffffffff) {
        throw new RangeError("复制范围超出限制。");
    }
    for (let i = 0; i < size; i++) target[offset + i] = items[i];
}

export function join(items: readonly unknown[], separator: string | undefined, arity: number): string {
    if (arity === 0) return items.join();
    if (separator === undefined) throw new TypeError("分隔符必须是字符串。");
    return items.join(separatorArg(separator));
}
