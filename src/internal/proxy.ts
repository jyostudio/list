import { checkArity, checkCallback, checkRange, type Matcher } from "./type-checking.js";
import type List from "../list.js";
import type { ReadOnlyList } from "../read-only-list.js";
import type { BoundList, ConstructorType, ForEachCallback, ListValue } from "../types.js";

const mutations = new Set([
    "add", "addRange", "set", "insert", "insertRange", "remove", "removeAt", "removeAll",
    "removeRange", "clear", "reverse", "sort", "asReadOnly",
]);

// 动态键没有静态返回类型；先收窄为 unknown，不能让反射的返回值传播到集合方法。
const getProperty: (target: object, key: string | symbol, receiver: unknown) => unknown = Reflect.get;
const construct: (target: typeof List, args: unknown[]) => object = Reflect.construct;
type Method = (...args: never[]) => unknown;

function isMethod(value: unknown): value is Method {
    return typeof value === "function";
}

function indexOfKey(key: string | symbol): number | undefined {
    if (typeof key !== "string") return undefined;
    const first = key.charCodeAt(0) - 48;
    if (!(first >= 0 && first <= 9)) return undefined;
    if (key.length === 1) return first;
    let index = first;
    for (let i = 1; i < key.length; i++) {
        const digit = key.charCodeAt(i) - 48;
        if (digit < 0 || digit > 9) return undefined;
        index = index * 10 + digit;
    }
    return Number.isSafeInteger(index) ? index : undefined;
}

/** 只能通过原对象读取私有字段；方法缓存按视图隔离。 */
export function createView<T, L extends List<T>>(target: L, items: ListValue<T>[], type: ConstructorType<T>, match: Matcher<T>, readOnly = false): L {
    let methods: Map<Method, Method> | undefined;
    let add: L["add"] | undefined;
    function forEach(callback: ForEachCallback<T, ReadOnlyList<T>>): void {
        checkArity(arguments.length, 1);
        checkCallback(callback);
        items.forEach((item, index) => callback(item, index, view));
    }
    const view: L = new Proxy(target, {
        get(target, key): unknown {
            if (key === "length") return items.length;
            if (key === "add" && !readOnly) return add ??= target.add.bind(target);
            const index = indexOfKey(key);
            if (index !== undefined) return items[index];
            if (key === "@@INNER_TYPE@@") return type;
            if (readOnly && typeof key === "string" && mutations.has(key)) {
                throw new Error(`无法访问只读列表上的方法 ${key}。`);
            }
            if (readOnly && key === "forEach") return forEach;
            const value = getProperty(target, key, target);
            if (!isMethod(value) || key === "constructor") return value;
            methods ??= new Map();
            let bound = methods.get(value);
            if (!bound) {
                bound = key === "valueOf" ? () => view : value.bind(target);
                methods.set(value, bound);
            }
            return bound;
        },
        has(target, key) {
            if (key === "@@INNER_TYPE@@") return true;
            const index = indexOfKey(key);
            return index === undefined ? Reflect.has(target, key) : index < items.length;
        },
        set(_target, key, value: unknown) {
            if (readOnly) throw new Error(`无法在只读列表上设置属性 ${String(key)}。`);
            const index = indexOfKey(key);
            if (index === undefined) throw new Error(`无法在此列表上设置属性 ${String(key)}。`);
            checkRange(items.length, index);
            items[index] = match(value);
            return true;
        },
        defineProperty: () => false,
        deleteProperty: () => false,
        setPrototypeOf: () => false,
    });
    return view;
}

const typedLists = new WeakMap<object, object>();

/** List.T 的构造器标记与实例标记由 overload 按引用比较。 */
export function typedList<T>(ListClass: typeof List, type: ConstructorType<T>): BoundList<T> {
    let proxy = typedLists.get(type);
    if (!proxy) {
        proxy = new Proxy(ListClass, {
            get(target, key, receiver: unknown): unknown {
                return key === "##INNER_TYPE##" ? type : getProperty(target, key, receiver);
            },
            has: (target, key) => key === "##INNER_TYPE##" || Reflect.has(target, key),
            construct: (target, args: unknown[]) => construct(target, [type, ...args]),
        });
        typedLists.set(type, proxy);
    }
    // Proxy 的 construct 已绑定首参，但 TS 默认沿用被代理类的 new 签名。
    return proxy as BoundList<T>;
}
