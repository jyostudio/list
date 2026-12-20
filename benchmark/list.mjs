// 用法：node benchmark/list.mjs [优化前的独立 ESM 文件路径]
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpus } from 'node:os';
import { performance } from 'node:perf_hooks';
import { fileURLToPath, pathToFileURL } from 'node:url';

const N = 50_000, batch = 4_000, removeSize = 20_000;
const rounds = 11, warmup = 5;
const data = Array.from({ length: N }, (_, i) => i);
const extra = data.slice(0, batch);
const small = data.slice(0, removeSize);
const even = x => (x & 1) === 0;
const next = x => x + 1;
class Point { constructor(x) { this.x = x; } }
const points = extra.map(x => new Point(x));

function cases(List) {
    const from = values => List ? new List(Number, values) : values.slice();
    const empty = () => List ? new List(Number) : [];
    const full = () => from(data);
    const value = full();
    const original = () => value;
    // [准备输入（不计时），执行操作，校验值（不计时）]
    return {
        'fromArray': [original, full, a => a.length + a[N - 1]],
        'fromObjects (4k)': [original, () => List ? new List(Point, points) : points.slice(), a => a.length + a[1].x],
        'add': [empty, List ? a => { for (let i = 0; i < N; i++) a.add(i); return a; }
            : a => { for (let i = 0; i < N; i++) a.push(i); return a; }, a => a.length + a[N - 1]],
        'addRange': [empty, List ? a => { a.addRange(data); return a; }
            : a => { for (let i = 0; i < data.length; i++) a.push(data[i]); return a; }, a => a.length + a[N - 1]],
        'index get': [original, a => { let sum = 0; for (let i = 0; i < N; i++) sum += a[i]; return sum; }],
        'index set': [full, a => { for (let i = 0; i < N; i++) a[i] = N - i; return a; }, a => a[0] + a[N - 1]],
        ...(!List || value.get ? {
            'cached get': [original, List ? a => { const get = a.get; let sum = 0; for (let i = 0; i < N; i++) sum += get(i); return sum; }
                : a => { let sum = 0; for (let i = 0; i < N; i++) sum += a[i]; return sum; }],
            'cached set': [full, List ? a => { const set = a.set; for (let i = 0; i < N; i++) set(i, N - i); return a; }
                : a => { for (let i = 0; i < N; i++) a[i] = N - i; return a; }, a => a[0] + a[N - 1]],
        } : {}),
        'forEach': [original, a => { let sum = 0; a.forEach(x => { sum += x; }); return sum; }],
        'for...of': [original, a => { let sum = 0; for (const x of a) sum += x; return sum; }],
        'findAll': [original, a => List ? a.findAll(even) : a.filter(even), a => a.length + a[12]],
        'convertAll': [original, a => List ? a.convertAll(Number, next) : a.map(next), a => a.length + a[N - 1]],
        'clone': [original, a => List ? a.clone() : a.slice(), a => a.length + a[12]],
        'slice (25k)': [original, a => a.slice(100, 25100), a => a.length + a[12]],
        'insertRange (+4k)': [full, a => {
            if (List) a.insertRange(N / 2, extra); else a.splice(N / 2, 0, ...extra);
            return a;
        }, a => a.length + a[N / 2 + batch] + a[N / 2 + 1]],
        'removeAll (20k)': [() => from(small), a => {
            if (List) a.removeAll(even);
            else {
                let j = 0;
                for (let i = 0; i < a.length; i++) if (!even(a[i])) a[j++] = a[i];
                a.length = j;
            }
            return a;
        }, a => a.length + a[0] + a[a.length - 1]],
    };
}

function measure([setup, run, check = x => x]) {
    const expected = check(run(setup()));
    function sample(repeat) {
        const inputs = Array.from({ length: repeat }, setup);
        const results = new Array(repeat);
        const start = performance.now();
        for (let i = 0; i < repeat; i++) results[i] = run(inputs[i]);
        const elapsed = (performance.now() - start) / repeat;
        for (const r of results) assert.equal(check(r), expected);
        return elapsed;
    }
    let ms;
    for (let i = 0; i < warmup; i++) ms = sample(1);
    const repeat = Math.min(16, Math.max(1, Math.ceil(2 / ms)));
    const samples = Array.from({ length: rounds }, () => sample(repeat)).sort((a, b) => a - b);
    return { ms: samples[Math.floor(rounds / 2)], expected };
}

if (process.argv[2] === '--worker') {
    const List = process.argv[3] === 'array' ? null : (await import(process.argv[3])).default;
    const results = {};
    for (const [name, task] of Object.entries(cases(List))) results[name] = measure(task);
    process.stdout.write(JSON.stringify(results));
} else {
    // 各实现独立进程，避免同一个热循环依次接收 Array 和 Proxy 影响 JIT。
    function run(url) {
        return JSON.parse(execFileSync(process.execPath, [fileURLToPath(import.meta.url), '--worker', url], { encoding: 'utf8' }));
    }
    const native = run('array');
    const old = process.argv[2] && run(pathToFileURL(process.argv[2]).href);
    const current = run(new URL('../dist/list.js', import.meta.url).href);
    console.log(`${process.version} / ${cpus()[0].model} / N=${N}, warmup=${warmup}, median of ${rounds} (ms)`);
    const rows = {};
    for (const [name, base] of Object.entries(native)) {
        const now = current[name];
        assert.equal(now.expected, base.expected, name);
        const before = old?.[name];
        if (before) assert.equal(before.expected, base.expected, name);
        rows[name] = { Array: base.ms.toFixed(4), ...(old && { before: before?.ms.toFixed(4) ?? '—' }),
            List: now.ms.toFixed(4), 'List/Array': (now.ms / base.ms).toFixed(2),
            ...(old && { 'before/List': before ? (before.ms / now.ms).toFixed(2) : '—' }) };
    }
    console.table(rows);
}
