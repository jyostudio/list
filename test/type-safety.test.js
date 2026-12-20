import assert from 'node:assert/strict';
import { relative } from 'node:path';
import test from 'node:test';
import ts from 'typescript';

test('源码和发布声明不使用 any，调用结果与参数不退化为 any', () => {
    const config = ts.getParsedCommandLineOfConfigFile('tsconfig.json', {}, ts.sys);
    const program = ts.createProgram(config.fileNames, config.options);
    const checker = program.getTypeChecker();
    const issues = [];

    function inspect(file) {
        function visit(node) {
            // 解构声明本身没有单独的值类型，检查它声明的每个绑定。
            const value = ts.isCallExpression(node) || ts.isNewExpression(node) ||
                ts.isElementAccessExpression(node) || ts.isPropertyAccessExpression(node) ||
                ts.isBindingElement(node) || ts.isParameter(node) ||
                (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name));
            const unsafe = node.kind === ts.SyntaxKind.AnyKeyword ||
                (ts.isTypeReferenceNode(node) && node.typeName.getText(file) === 'Function') ||
                (value && !file.isDeclarationFile && (checker.getTypeAtLocation(node).flags & ts.TypeFlags.Any));
            if (unsafe) {
                const { line } = file.getLineAndCharacterOfPosition(node.getStart(file));
                issues.push(`${relative('.', file.fileName)}:${line + 1} ${node.getText(file)}`);
            }
            ts.forEachChild(node, visit);
        }
        visit(file);
    }

    for (const path of config.fileNames) inspect(program.getSourceFile(path));
    const declarations = ts.sys.readDirectory('dist', ['.d.ts']);
    assert.ok(declarations.length > 0, '请先构建声明文件');
    for (const path of declarations) {
        inspect(ts.createSourceFile(path, ts.sys.readFile(path), ts.ScriptTarget.Latest, true));
    }
    assert.deepEqual(issues, []);
});
