import type List from "./list.js";

// never[] 只描述构造器的身份，不限制自定义类实际需要的构造参数。
type ClassType<T> = abstract new (...args: never[]) => T;

// 内置构造器优先从调用签名推导原始值，而非从 new 签名推导包装对象。
// 这也覆盖了只能调用、不能 new 的 BigInt 和 Symbol。
export type Builtin<T> = ((...args: never[]) => T) & ConstructorType<NoInfer<T>> &
    (NumberConstructor | StringConstructor | BooleanConstructor | BigIntConstructor | SymbolConstructor);

/** 将元素类型映射为列表构造时使用的类型描述符。 */
export type ConstructorType<T> =
    T extends String ? StringConstructor :
    T extends Number ? NumberConstructor :
    T extends Boolean ? BooleanConstructor :
    T extends BigInt ? BigIntConstructor :
    T extends Symbol ? SymbolConstructor :
    ClassType<T>;

/** 将包装类型映射为读写元素时使用的原始值类型。 */
export type NativeType<T> =
    T extends String ? string :
    T extends Number ? number :
    T extends Boolean ? boolean :
    T extends Symbol ? symbol :
    T extends BigInt ? bigint :
    T;

/** 列表元素值；所有元素类型都允许显式存储 null。 */
export type ListValue<T> = NativeType<T> | null;

/** 绑定后不再接收元素构造器。保留类的静态成员，不继承原来的 new 签名。 */
export type BoundList<T> = Pick<typeof List<T>, "T" | "prototype"> & {
    readonly "##INNER_TYPE##": ConstructorType<T>;
    new (): List<T>;
    new (source: number | ListValue<T>[] | List<T>): List<T>;
};

export type Predicate<T> = (item: ListValue<T>, index: number) => boolean;
export type ForEachCallback<T, TList> = (item: ListValue<T>, index: number, list: TList) => void;
export type Converter<T, U> = (item: ListValue<T>) => ListValue<U>;
export type Comparison<T> = (left: ListValue<T>, right: ListValue<T>) => number;
