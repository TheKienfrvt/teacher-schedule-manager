import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { dirname, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'
import ts from 'typescript'

const root = fileURLToPath(new URL('../../', import.meta.url))
function sources(folder) {
  return readdirSync(folder, { withFileTypes: true }).flatMap(entry => {
    const file = resolve(folder, entry.name)
    return entry.isDirectory() ? sources(file) : /\.(ts|tsx|mts)$/.test(file) ? [file] : []
  })
}
const name = file => relative(root, file).replaceAll('\\', '/')
function imports(file) {
  const source = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true)
  const results = []
  function visit(node) {
    if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier) results.push(node.moduleSpecifier.text)
    if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword && ts.isStringLiteral(node.arguments[0])) results.push(node.arguments[0].text)
    ts.forEachChild(node, visit)
  }
  visit(source)
  return results
}

test('business stays independent of presentation, persistence and framework runtime', () => {
  const violations = []
  for (const file of sources(resolve(root, 'src/business'))) {
    for (const specifier of imports(file)) {
      const target = specifier.startsWith('.') ? name(resolve(dirname(file), specifier)) : specifier
      if (!target.startsWith('src/business/')) violations.push(`${name(file)} -> ${target}`)
    }
    const content = readFileSync(file, 'utf8')
    if (/\b(?:D1Database|D1PreparedStatement)\b|\b(?:SELECT .+ FROM|INSERT INTO|UPDATE .+ SET|DELETE FROM)\b/.test(content)) violations.push(`${name(file)} contains persistence details`)
  }
  assert.deepEqual(violations, [])
})

test('web UI and entrypoints cannot query data access directly', () => {
  const violations = []
  for (const file of [...sources(resolve(root, 'src/web')), ...sources(resolve(root, 'app'))]) {
    for (const specifier of imports(file)) {
      const target = specifier.startsWith('.') ? name(resolve(dirname(file), specifier)) : specifier
      if (target.startsWith('src/data-access/') || /^(drizzle-orm|cloudflare:workers)/.test(target) && name(file).startsWith('src/web/')) {
        violations.push(`${name(file)} -> ${target}`)
      }
    }
  }
  assert.deepEqual(violations, [])
})

test('data access never imports UI or composition and moved imports resolve', () => {
  const violations = []
  const authored = [...sources(resolve(root, 'src')), ...sources(resolve(root, 'app'))]
  for (const file of authored) {
    for (const specifier of imports(file)) {
      if (!specifier.startsWith('.')) continue
      const target = resolve(dirname(file), specifier)
      if (!['', '.ts', '.tsx', '.mts', '.mjs', '.css', '/index.ts'].some(suffix => {
        try { readFileSync(target + suffix); return true } catch { return false }
      })) violations.push(`${name(file)} -> missing ${specifier}`)
      if (name(file).startsWith('src/data-access/') && /^src\/(web|composition)\//.test(name(target))) violations.push(`${name(file)} -> ${name(target)}`)
    }
  }
  assert.deepEqual(violations, [])
})
