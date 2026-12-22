import assert from 'node:assert/strict';
import test from 'node:test';
import overload from '@jyostudio/overload';
import JSONSchema from '@jyostudio/overload/json-schema';
import * as plain from '../dist/list.js';
import * as full from '../dist/list-with-json-schema.js';

for (const [name, api] of [['默认版', plain], ['Schema 版', full]]) {
    const List = api.default;

    test(`${name}：公共导出和重载类型标记`, () => {
        assert.equal(Object.hasOwn(api.ReadOnlyList, 'T'), false);
        const Numbers = List.T(Number);
        const list = new Numbers([1, 2]);
        assert.ok(list instanceof api.ReadOnlyList);
        assert.equal(List.T(Number), Numbers);
        const length = overload([Numbers], value => value.length).compile();
        assert.equal(length(list), 2);
        assert.throws(() => length(new List(String)));
        assert.deepEqual([].concat(list), [1, 2]);
    });

    test(`${name}：自身和同源视图按操作前的内容插入`, () => {
        // 限制迭代次数，避免回归时测试进程无限增长。
        class BoundedList extends List {
            *[Symbol.iterator]() {
                let remaining = this.length;
                for (const item of super[Symbol.iterator]()) {
                    assert.ok(remaining-- > 0);
                    yield item;
                }
            }
        }
        const list = new BoundedList(Number, [1, 2]);
        list.addRange(list);
        assert.deepEqual(list.toArray(), [1, 2, 1, 2]);
        list.insertRange(1, list.asReadOnly());
        assert.deepEqual(list.toArray(), [1, 1, 2, 1, 2, 2, 1, 2]);
    });

    test(`${name}：只读视图不泄露存储，反向查找抛错不改变顺序`, () => {
        const list = new List(Number, [1, 2, 3]);
        const view = list.asReadOnly();
        assert.equal(view.valueOf(), view);
        view.forEach((_, i, owner) => {
            assert.equal(owner, view);
            assert.throws(() => { owner[i] = 0; });
        });
        for (const key of ['findLast', 'findLastIndex']) {
            assert.throws(() => view[key]((_, i, storage) => {
                assert.equal(storage, undefined);
                throw new Error('stop');
            }), /^Error: stop$/);
            assert.deepEqual(list.toArray(), [1, 2, 3]);
        }
        list.clear();
        list.add(4);
        assert.equal(view[0], 4);
    });

    test(`${name}：范围边界和复制`, () => {
        const list = new List(Number);
        list.insert(0, 1);
        list.insertRange(1, [2, 3]);
        list.reverse(3, 0);
        list.removeRange(0, 0);
        const array = [];
        list.copyTo(array);
        assert.deepEqual(array, [1, 2, 3]);
        assert.throws(() => list.copyTo(array, 0, 4), RangeError);
        assert.throws(() => list.removeRange(0, -1), RangeError);
        assert.throws(() => new List(Number, 1.5), RangeError);
    });

    test(`${name}：直接调用仍检查签名，无效输入不改变数据`, () => {
        const list = new List(Number, [2, 1]);
        for (const call of [
            () => list.contains(1, 2), () => list.indexOf('2'), () => list.removeAt('0'),
            () => list.insert(0, 'bad'), () => list.reverse(1), () => list.sort(undefined),
            () => list.copyTo([], undefined), () => list.join(undefined), () => list.clear(1),
            () => list.find(null), () => list.findLast(() => true, 0), () => list.forEach(1),
            () => list.convertAll(String, value => value), () => { list[0] = 'bad'; },
        ]) assert.throws(call);
        assert.deepEqual(list.toArray(), [2, 1]);
        assert.equal(list.join('-'), '2-1');
        assert.deepEqual(list.convertAll(String, String).toArray(), ['2', '1']);
    });

    test(`${name}：重复值按真实索引筛选，绑定构造器允许嵌套`, () => {
        const Numbers = List.T(Number);
        const list = new Numbers([5, 5, 7]);
        assert.deepEqual(list.findAll((_, index) => index === 1).toArray(), [5]);
        assert.equal(list.removeAll((_, index) => index === 1), 1);
        const nested = new List(Numbers, [list]);
        assert.throws(() => nested.add(new List(String)));
        assert.deepEqual(nested[0].toArray(), [5, 7]);
        assert.deepEqual(new List(BigInt, 2).toArray(), [0n, 0n]);
        assert.equal(typeof new List(Symbol, 1)[0], 'symbol');
    });

    test(`${name}：所有元素入口都允许 null，但拒绝 undefined`, () => {
        const list = new List(Number, [null]);
        list.add(null);
        list.insert(0, null);
        list[0] = null;
        list.addRange([null, 1]);
        list.insertRange(1, null);
        assert.equal(list.contains(null), true);
        assert.equal(list.indexOf(null), 0);
        assert.equal(list.remove(null), true);
        assert.throws(() => list.add(undefined));
        assert.throws(() => list.insert(0, undefined));
        assert.throws(() => list.addRange([undefined]));
        assert.throws(() => { list[0] = undefined; });
    });

    test(`${name}：空值覆盖所有类型、绑定构造器、视图和派生结果`, () => {
        class Point {}
        for (const type of [Number, String, Boolean, BigInt, Symbol, Object, Point, List.T(Number)]) {
            const Bound = List.T(type);
            const list = new Bound([null]);
            list.add(null);
            list[1] = null;
            list.insertRange(0, [null]);
            assert.equal(list.lastIndexOf(null), 2);
            assert.equal(list.asReadOnly().contains(null), true);
            assert.equal(list.find(x => x === null), null);
            assert.equal(list.findLast(() => false), undefined);
            assert.deepEqual([...list.clone().slice(1, 3)], [null, null]);
            assert.deepEqual(list.findAll(x => x === null).toArray(), [null, null, null]);
            const dest = [];
            list.convertAll(String, x => x).concat([null]).copyTo(dest);
            assert.deepEqual(dest, [null, null, null, null]);
            assert.equal(list.removeAll(x => x === null), 3);
            assert.throws(() => list.add(undefined));
        }
        assert.throws(() => new List(null));
        assert.throws(() => new List(Number, [undefined]));
    });

    test(`${name}：缓存访问方法与下标共享检查和视图`, () => {
        const list = new List(Number, [1, 2]);
        const view = list.asReadOnly();
        const { get, set } = list;
        set(1, null);
        assert.equal(get(1), null);
        assert.equal(view.get(1), null);
        list[1] = 7;
        assert.equal(get(1), 7);
        for (const index of [-1, 0.5, NaN, 2]) {
            assert.equal(get(index), undefined);
            assert.throws(() => set(index, 0), RangeError);
        }
        assert.throws(() => set(0, '1'));
        assert.throws(() => set(0, undefined));
        assert.throws(() => view.set(0, null));
        assert.throws(() => { view[0] = null; });
        assert.deepEqual(list.toArray(), [1, 7]);
    });

    test(`${name}：大区间插入和批量删除保持顺序、视图及独立副本`, () => {
        const input = [0, 1, 2];
        const list = new List(Number, input);
        const view = list.asReadOnly();
        const before = [list.clone(), list.slice(0, 3), list.findAll(() => true)];
        input[0] = -1;
        assert.throws(() => list.insertRange(1, [null, 'bad']));
        assert.deepEqual(list.toArray(), [0, 1, 2]);
        const values = Array.from({length: 150_000}, (_, i) => i % 3 === 0 ? null : i);
        list.insertRange(1, values);
        const expected = [0, ...values, 1, 2];
        assert.deepEqual(view.toArray(), expected);
        let next = expected.length;
        const removed = list.removeAll((x, index) => {
            assert.equal(index, --next);
            return x === null;
        });
        assert.equal(removed, 50_000);
        assert.deepEqual(view.toArray(), expected.filter(x => x !== null));
        list.clear();
        for (const copy of before) assert.deepEqual(copy.toArray(), [0, 1, 2]);
    });

    test(`${name}：删除谓词异常时不提交部分删除`, () => {
        const list = new List(Number, [1, 2, 3]);
        assert.throws(() => list.removeAll(x => {
            if (x === 2) throw new Error('stop');
            return true;
        }), /stop/);
        assert.deepEqual(list.toArray(), [1, 2, 3]);
        assert.throws(() => list.removeAll(() => { list.add(4); return true; }), /长度/);
        assert.deepEqual(list.toArray(), [1, 2, 3, 4]);
    });
}

test('仅完整版接受调用方创建的 JSONSchema', () => {
    const schema = new JSONSchema({ type: 'integer' });
    assert.throws(() => new plain.default(schema));
    const list = new full.default(schema, [1, 2]);
    assert.throws(() => list.add('2'));
    assert.throws(() => { list[0] = 1.5; });
    assert.deepEqual(list.toArray(), [1, 2]);
    list.add(null);
    list.set(0, null);
    assert.equal(list.indexOf(null), 0);
    assert.throws(() => list.set(1, 1.5));
    assert.deepEqual(list.toArray(), [null, 2, null]);
});
