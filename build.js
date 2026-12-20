import * as esbuild from 'esbuild';
import fs from 'fs';
import overloadPlugin from '@jyostudio/overload/esbuild';

function createOverloadPlugin(label) {
    return overloadPlugin({
        onReport(report) {
            console.log(
                `[${label}] overload AOT: modules=${report.modules}, declarations=${report.declarations}, ` +
                `direct=${report.direct}, guarded=${report.guarded}, crossFile=${report.crossFile}, fallback=${report.fallback}`
            );
        }
    });
}

// 两份产物共用入口，只在解析模块时切换可选的 Schema 支持。
const withoutSchema = {
    name: 'list-without-schema',
    setup(build) {
        build.onResolve({ filter: /^\.\/overload-signature\.js$/ }, () => ({
            path: fs.realpathSync('src/internal/no-schema.ts'),
        }));
    },
};

async function build(label, plugins = []) {
    await esbuild.build({
        entryPoints: ['src/index.ts'],
        bundle: true,
        minify: true,
        sourcemap: true,
        format: 'esm',
        outfile: `dist/${label}.js`,
        plugins: [...plugins, createOverloadPlugin(label)],
    });
}

await build('list-with-json-schema');
await build('list', [withoutSchema]);
fs.copyFileSync('dist/index.d.ts', 'dist/list-with-json-schema.d.ts');
