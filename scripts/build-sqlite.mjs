#!/usr/bin/env node
/**
 * 从 schema.sql 生成 public/26-gl-eff-bid.sqlite，并复制 sql.js WASM 到 public/
 */
import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import initSqlJs from 'sql.js'

const root = join(fileURLToPath(import.meta.url), '..', '..')
const schemaPath = join(root, 'schema.sql')
const outDb = join(root, 'public', '26-gl-eff-bid.sqlite')
const wasmDir = join(root, 'public', 'sql-wasm')
const wasmDist = join(root, 'node_modules', 'sql.js', 'dist')
const wasmFiles = ['sql-wasm.wasm', 'sql-wasm-browser.wasm']

function stripComments(sql) {
  return sql
    .split('\n')
    .filter((line) => !line.trim().startsWith('--'))
    .join('\n')
}

function statements(sql) {
  return stripComments(sql)
    .split(';')
    .map((s) => s.trim())
    .filter(Boolean)
}

const SQL = await initSqlJs()
const db = new SQL.Database()
const schema = readFileSync(schemaPath, 'utf8')

for (const stmt of statements(schema)) {
  try {
    db.run(stmt)
  } catch (err) {
    console.error('Failed statement:', stmt.slice(0, 120))
    throw err
  }
}

mkdirSync(dirname(outDb), { recursive: true })
writeFileSync(outDb, Buffer.from(db.export()))
db.close()

mkdirSync(wasmDir, { recursive: true })
for (const name of wasmFiles) {
  cpSync(join(wasmDist, name), join(wasmDir, name))
  console.log(`Copied WASM -> ${join(wasmDir, name)}`)
}

console.log(`Built ${outDb} (${readFileSync(outDb).length} bytes)`)
