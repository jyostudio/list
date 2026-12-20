import type { ConstructorType, ListValue } from "../types.js";
/** 只检查实参数量，不把无类型的 arguments 传入业务方法。 */
export declare function checkArity(actual: number, min: number, max?: number): void;
export declare function checkCallback(value: unknown): void;
export declare const indexArg: (index: number) => number;
export declare const rangeArgs: (a: number, b: number) => readonly [number, number];
export declare const separatorArg: (separator: string) => string;
export declare function checkCount(count: number): void;
export declare function checkRange(length: number, index: number, count?: number): void;
export declare function checkInsertRange(length: number, index: number): void;
export type Matcher<T> = (value: unknown) => ListValue<T>;
export declare function createMatcher<T>(type: ConstructorType<T>): Matcher<T>;
export declare function fillDefaults<T>(type: ConstructorType<T>, count: number, add: (item: unknown) => void): void;
