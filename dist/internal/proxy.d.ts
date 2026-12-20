import { type Matcher } from "./type-checking.js";
import type List from "../list.js";
import type { BoundList, ConstructorType, ListValue } from "../types.js";
/** 只能通过原对象读取私有字段；方法缓存按视图隔离。 */
export declare function createView<T, L extends List<T>>(target: L, items: ListValue<T>[], type: ConstructorType<T>, match: Matcher<T>, readOnly?: boolean): L;
/** List.T 的构造器标记与实例标记由 overload 按引用比较。 */
export declare function typedList<T>(ListClass: typeof List, type: ConstructorType<T>): BoundList<T>;
