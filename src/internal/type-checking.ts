import overload from "@jyostudio/overload";
import type { ConstructorType, ListValue } from "../types.js";

/** 只检查实参数量，不把无类型的 arguments 传入业务方法。 */
export function checkArity(actual: number, min: number, max = min): void {
    if (actual < min || actual > max) throw new TypeError(`参数数量不匹配：收到 ${actual} 个参数。`);
}

export function checkCallback(value: unknown): void {
    if (typeof value !== "function") throw new TypeError("必须指定回调函数。");
}

// 固定签名供 overload AOT 识别，显式限定返回类型，避免生成内部依赖的声明。
export const indexArg: (index: number) => number = overload([Number], index => index).compile();
export const rangeArgs: (a: number, b: number) => readonly [number, number] =
    overload([Number, Number], (a, b) => [a, b] as const).compile();
export const separatorArg: (separator: string) => string = overload([String], value => value).compile();

export function checkCount(count: number): void {
    if (!Number.isInteger(count) || count < 0 || count > 0xffffffff) {
        throw new RangeError("元素数量必须是有效的非负整数。");
    }
}

export function checkRange(length: number, index: number, count = 1): void {
    checkCount(count);
    if (!Number.isInteger(index) || index < 0 || index + count > length) {
        throw new RangeError(`索引 ${index} 或数量 ${count} 超出范围，列表长度为 ${length}。`);
    }
}

export function checkInsertRange(length: number, index: number): void {
    if (!Number.isInteger(index) || index < 0 || index > length) {
        throw new RangeError(`索引 ${index} 超出范围，列表长度为 ${length}。`);
    }
}

export type Matcher<T> = (value: unknown) => ListValue<T>;

// 缓存的是无状态的分派器，不缓存匹配结果。每次写入仍校验对象和 Schema。
const matchers = new WeakMap<object, Matcher<unknown>>();

export function createMatcher<T>(type: ConstructorType<T>): Matcher<T> {
    const cached = matchers.get(type);
    if (cached) return cached as Matcher<T>;

    const primitive = type === Number ? "number" : type === String ? "string" :
        type === Boolean ? "boolean" : type === BigInt ? "bigint" : type === Symbol ? "symbol" : undefined;
    const plainClass = !primitive && typeof type === "function" && !Object.is(type, Object) && !Object.is(type, Array) &&
        "prototype" in type && !("##INNER_TYPE##" in type) && !("##INNER_TYPE_FN##" in type) &&
        !("⇄" in type) && type[Symbol.hasInstance] === Function.prototype[Symbol.hasInstance];
    let dispatch: ((value: unknown) => unknown) | undefined;
    const match = (value: unknown) => {
        if (value === null) return null;
        if (value === undefined) throw new TypeError("列表元素不能为 undefined。");
        if (primitive && typeof value === primitive) return value;
        if (plainClass && typeof value === "object" && value instanceof type) return value;
        // 保留 overload 对包装对象、类型转换、List.T 及自定义匹配器的处理。
        dispatch ??= overload([type], (...args: unknown[]) => args[0]).compile() as (value: unknown) => unknown;
        return dispatch(value);
    };
    matchers.set(type, match);
    // 运行时已按 type 校验；WeakMap 无法表达键与返回类型的关联。
    return match as Matcher<T>;
}

export function fillDefaults<T>(type: ConstructorType<T>, count: number, add: (item: unknown) => void): void {
    checkCount(count);
    const fallback = type === Number ? 0 : type === String ? "" : type === Boolean ? false :
        type === BigInt ? 0n : type === Symbol ? Symbol() : null;
    const factory: unknown = "##STRUCT_CONSTRUCTOR##" in type ? type["##STRUCT_CONSTRUCTOR##"] : undefined;
    const create = isFactory(factory) ? factory.bind(type) : undefined;
    for (let i = 0; i < count; i++) add(create?.() ?? fallback);
}

function isFactory(value: unknown): value is () => unknown {
    return typeof value === "function";
}
