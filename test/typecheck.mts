import List, { ReadOnlyList, type ListValue } from "../dist/index.js";
import SchemaList from "../dist/list-with-json-schema.js";

class Person {
    constructor(readonly id: number) {}
}

const numbers = new List(Number, [1, 2, 3]);
const people = new List(Person, [new Person(1)]);
const bigints = new List(BigInt, [1n, 2n]);
const symbols = new List(Symbol, [Symbol("a")]);
const strings = numbers.convertAll(String, value => value === null ? null : value.toFixed());
const bound = List.T(Number);
const boundNumbers = new bound([1, 2]);

const numberValue: number | null = numbers[0];
const personValue: Person | null = people[0];
const bigintValue: bigint | null = bigints[0];
const symbolValue: symbol | null = symbols[0];
const stringList: List<string> = strings;
const boundList: List<number> = boundNumbers;
const nested: List<List<number>> = new List(bound, [boundNumbers]);
const readOnly: ReadOnlyList<number> = numbers.asReadOnly();
const snapshot: Array<number | null> = [...readOnly];
const converted: List<Person> = readOnly.convertAll(Person, id => id === null ? null : new Person(id));
const flags: List<boolean> = new SchemaList(Boolean, [true]);
const inferredNumber: NumberConstructor = numbers.getInnerType();
const marker: NumberConstructor = bound["##INNER_TYPE##"];
const found: number | null | undefined = numbers.find((value, index) => value === index);
const nullable: List<number> = new List(Number, [null, 1]);
const onlyNull: List<number> = new bound([null]);
const nullableCopy: ListValue<number>[] = nullable.toArray();
nullable[0] = null;
nullable.set(0, null);
nullable.addRange(null, 2);
nullable.insertRange(1, [null, 3]);
nullable.contains(null);
nullable.remove(null);
const read: number | null | undefined = readOnly.get(1);
// @ts-expect-error 只读视图没有 set
readOnly.set(0, null);
// @ts-expect-error 读取的元素可能为 null
const unsafe: number = numbers[0];
// @ts-expect-error null 是有效元素，undefined 不是
nullable.add(undefined);
// @ts-expect-error 可空不表示可以混入字符串
nullable.set(0, "wrong");
numbers.forEach((value, index, owner) => { owner[index] = value === null ? null : value + 1; });
readOnly.forEach((value, index, owner) => {
    // @ts-expect-error 只读回调中的 owner 同样不可修改
    owner[index] = value;
});

// @ts-expect-error 字符串不能加入数字列表
numbers.add("wrong");
// @ts-expect-error 错误的转换函数返回值
numbers.convertAll(String, value => (value ?? 0) + 1);
// @ts-expect-error 绑定后的构造器不应再次接收 Number
new bound(Number);
// @ts-expect-error 字符串数组不能作为数字列表初始值
new List(Number, ["wrong"]);
// @ts-expect-error 只读列表不能写入索引
numbers.asReadOnly()[0] = 3;
// @ts-expect-error 错误的返回类型不能作为谓词
numbers.find(value => (value ?? 0) + 1);
// @ts-expect-error 自定义类需要合法的实例结构
people.insert(0, { id: "wrong" });
// @ts-expect-error 不允许 number 写入 bigint 列表
bigints[0] = 1;
// @ts-expect-error 数字列表不能复制到字符串数组
numbers.copyTo(["wrong"]);
// @ts-expect-error 排序比较器必须返回数字
numbers.sort((a, b) => (a ?? 0) < (b ?? 0));
// @ts-expect-error 绑定构造器不能误接收字符串列表
new bound(new List(String));
