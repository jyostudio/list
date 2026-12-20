# @jyostudio/list

强类型对象列表。

## 引用

浏览器

```HTML
<script type="importmap">
  {
    "imports": {
      "@jyostudio/list": "https://unpkg.com/@jyostudio/list"
    }
  }
</script>
```

Node.js

```bash
npm install @jyostudio/list
```

根据环境引用后，用法完全一致，不需要在使用时区分引用地址和方式。

## 构建版本说明

本库提供两个构建版本：

1.  **`dist/list.js`** (默认):
    *   不包含 `JSONSchema` 依赖。
    *   适用于不需要 JSON Schema 验证的场景，体积更小。
    *   构建时使用无 Schema 的校验模块，元素类型只接受构造器。

2.  **`dist/list-with-json-schema.js`**:
    *   包含完整的 `JSONSchema` 支持。
    *   如果你的项目依赖于 `@jyostudio/overload` 的 JSON Schema 功能，请使用此版本。

可以通过修改引用路径来选择特定版本：

```javascript
// 默认引用 (list.js)
import List from "@jyostudio/list";

// 引用带 JSON Schema 的版本
import List from "@jyostudio/list/dist/list-with-json-schema.js";
```

源码按职责拆分在 `src/` 下：`list.ts` 负责公开类 API，`read-only-list.ts` 负责只读抽象，`types.ts` 负责类型映射，`internal/` 负责代理、类型校验和构建变体，`operations/` 负责集合操作。`src/index.ts` 只作为稳定的公共导出入口。

## 用法

### 1. 创建列表

支持多种初始化方式，必须指定列表元素的类型。

所有列表都允许显式存储 `null`，但拒绝 `undefined`；`null` 本身不能作为元素类型。Schema 版也允许空值，非空元素仍需通过 Schema 校验。`find` 和 `findLast` 找到空值返回 `null`，未找到返回 `undefined`。开启 `strictNullChecks` 时，索引、迭代和回调的元素类型均为 `ListValue<T>`（即 `NativeType<T> | null`）。

```ts
const values = new List(Number, [1, null, 3]);
values[0] = null;
values.add(null);
values.remove(null); // 删除第一个空值
const labels = values.convertAll(String, n => n === null ? null : n.toFixed());
```

```javascript
import List from "@jyostudio/list";

// 创建空的数字列表
const numList = new List(Number);

// 创建指定初始容量的列表（填充默认值）
const strList = new List(String, 5); // ["", "", "", "", ""]

// 从数组创建
const fromArray = new List(Number, [1, 2, 3]);

// 从另一个 List 创建（复制）
const copyList = new List(Number, fromArray);

// 支持自定义类
class Person {
    constructor(name) { this.name = name; }
}
const personList = new List(Person);
```

### 2. 基本增删改查

```javascript
const list = new List(Number);

// 添加元素
list.add(1);
list.addRange([2, 3, 4]);
list.addRange(5, 6); // 支持多参数

// 插入元素
list.insert(0, 0); // 在索引 0 处插入 0
list.insertRange(1, [1.5, 1.6]);

// 索引访问与修改
console.log(list[0]); // 0
list[0] = 100;

// 移除元素
list.remove(100); // 移除第一个匹配项，返回 boolean
list.removeAt(0); // 移除指定索引处的元素
list.removeRange(0, 2); // 从索引 0 开始移除 2 个元素
list.removeAll(x => x < 0); // 移除所有符合条件的元素

// 清空
list.clear();

// 获取长度
console.log(list.length);
```

### 3. 查找与筛选

```javascript
const list = new List(Number, [1, 2, 3, 4, 5, 2]);

// 判断包含
list.contains(3); // true
list.exists(x => x > 4); // true
list.trueForAll(x => x > 0); // true

// 查找索引
list.indexOf(2); // 1
list.lastIndexOf(2); // 5

// 查找元素
list.find(x => x > 3); // 4 (第一个匹配项)
list.findLast(x => x > 3); // 5 (最后一个匹配项)
list.findIndex(x => x > 3); // 3
list.findLastIndex(x => x > 3); // 4

// 筛选 (返回新 List)
const evens = list.findAll(x => x % 2 === 0); // List<Number> [2, 4, 2]
```

### 4. 转换与导出

```javascript
const list = new List(Number, [1, 2, 3]);

// 转换为原生数组
const arr = list.toArray();

// 转换为其他类型的 List
// convertAll(目标类型构造函数, 转换函数)
const strList = list.convertAll(String, x => `Value: ${x}`); 

// 拼接字符串
list.join(", "); // "1, 2, 3"

// 截取 (返回新 List)
const subList = list.slice(0, 2);

// 复制到数组
const targetArr = new Array(5);
list.copyTo(targetArr, 1); // 从目标数组索引 1 开始填充
```

### 5. 迭代与遍历

```javascript
const list = new List(Number, [1, 2, 3]);

// forEach
list.forEach((item, index) => {
    console.log(index, item);
});

// for...of
for (const item of list) {
    console.log(item);
}
```

### 6. 排序与反转

```javascript
const list = new List(Number, [3, 1, 2]);

// 排序
list.sort(); // [1, 2, 3]
list.sort((a, b) => b - a); // [3, 2, 1]

// 反转
list.reverse();
```

### 7. 只读包装

```javascript
const list = new List(Number, [1, 2, 3]);
const readOnly = list.asReadOnly();

console.log(readOnly[0]); // 1
// readOnly.add(4); // Error: 无法访问只读列表上的方法 add
// readOnly[0] = 5; // Error: 无法在只读列表上设置属性 0
```

### 8. 配合 @jyostudio/overload 使用

`List.T(Type)` 可用于在重载函数中指定参数必须是特定类型的 List。

```javascript
import overload from "@jyostudio/overload";
import List from "@jyostudio/list";

const fn = overload()
  .add([List.T(Number)], function (list) {
    console.log("接收到数字列表，长度：", list.length);
  })
  .add([List.T(String)], function (list) {
    console.log("接收到字符串列表，第一个元素：", list[0]);
  });

fn(new List(Number, [1, 2]));
fn(new List(String, ["a", "b"]));
```

### 9. 构建与 overload AOT

本库要求 `@jyostudio/overload` 最低 0.2.0，并在构建脚本中接入 `@jyostudio/overload/esbuild` 提供的 AOT 插件：

```js
import overloadPlugin from "@jyostudio/overload/esbuild";

await esbuild.build({
    entryPoints: ["src/index.ts"],
    bundle: true,
    format: "esm",
    outfile: "dist/list-with-json-schema.js",
    plugins: [overloadPlugin({ onReport: console.log })]
});
```

- 源码中固定签名的重载注册链均以 `.compile()` 结尾，既供 AOT 插件静态识别，也启用编译后的运行时分派模板。
- 构建输出中的 `modules`、`declarations`、`direct`、`guarded`、`crossFile`、`fallback` 为插件统计；未识别的声明与间接调用会保留运行时决议。
- `List.T(Type)` 代理提供 `##INNER_TYPE##`/`@@INNER_TYPE@@` 类型标记，overload 0.2.0 会据此区分不同元素类型的 `List`，并拒绝元素类型不匹配的列表。

TypeScript 5.4 及以上版本可以直接从内置构造器推导原始值类型。`List.T` 已绑定元素类型，创建实例时无需再传构造器。

```ts
const Numbers = List.T(Number);
const values = new Numbers([1, 2]); // List<number>
const labels = values.convertAll(String, n => n === null ? null : n.toFixed()); // List<string>
```

开发命令：

```bash
npm install
npm test          # 构建两个版本，检查消费端声明、类型安全和运行时行为
npm run test:types # 单独检查已构建的声明
npm run benchmark  # 比较已构建的默认版和原生 Array
npm run doc
```

### 10. 性能与批量操作

优先用 `addRange` 批量追加、`for...of` 或 `forEach` 遍历。下标语法每次都经过 Proxy。高频随机访问可在循环外缓存绑定好的 `get` 和 `set`，避免每次都解析代理属性。`get` 越界返回 `undefined`；`set` 只允许覆盖已有元素，仍检查类型。只读视图只提供 `get`。

```ts
const { get, set, length } = values;
for (let i = 0; i < length; i++) {
    const n = get(i);
    if (n != null) set(i, n + 1);
}
```

`insertRange` 先校验输入，再一次性插入。`removeAll` 从后向前执行谓词，再按原顺序压缩保留项，使用 O(n) 临时标记空间。谓词不应增删列表元素；检测到长度改变会抛错，回调自身的修改不会回滚。

基准脚本在独立 Node 进程中运行各实现，预热 5 轮，取 11 轮中位数，准备数据和校验结果不计时。默认 50,000 个元素；批量插入为中间插入 4,000 项，删除为 20,000 项中删除偶数。原生对照分别使用 `splice` 和原地压缩。要比较两个版本，先将旧版独立 ESM 产物保存为 `before.mjs`，再构建新版并运行 `npm run benchmark -- ./before.mjs`。不同引擎、数据类型和机器负载会影响结果。

## 许可证

MIT License

Copyright (c) 2025 nivk

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
