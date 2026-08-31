import initSqlJs, { type Database, type SqlJsStatic } from 'sql.js'
import { PROJECT_SLUG, SQLITE_FILE } from './constants'

let sql: SqlJsStatic | null = null
let db: Database | null = null
let persistTimer: ReturnType<typeof setTimeout> | null = null
let ready: Promise<void> | null = null

export function getDb(): Database {
  if (!db) throw new Error('SQLite 尚未初始化，请先调用 initDb()')
  return db
}

export function isDbReady() {
  return !!db
}

export async function initDb() {
  if (ready) return ready
  ready = (async () => {
    sql = await initSqlJs({
      locateFile: (file) => `/sql-wasm/${file}`,
    })
    const res = await fetch(SQLITE_FILE, { cache: 'no-store' })
    if (!res.ok) throw new Error(`无法加载 SQLite：${SQLITE_FILE} (${res.status})`)
    const buf = await res.arrayBuffer()
    db = new sql.Database(new Uint8Array(buf))
  })()
  return ready
}

export function queryAll<T = Record<string, unknown>>(sqlText: string, binds: unknown[] = []): T[] {
  const database = getDb()
  const stmt = database.prepare(sqlText)
  try {
    if (binds.length) stmt.bind(binds)
    const rows: T[] = []
    while (stmt.step()) rows.push(stmt.getAsObject() as T)
    return rows
  } finally {
    stmt.free()
  }
}

export function queryFirst<T = Record<string, unknown>>(sqlText: string, binds: unknown[] = []): T | null {
  const rows = queryAll<T>(sqlText, binds)
  return rows[0] || null
}

export function runSql(sqlText: string, binds: unknown[] = []) {
  const database = getDb()
  if (binds.length) database.run(sqlText, binds as (string | number | null)[])
  else database.run(sqlText)
  schedulePersist()
}

function schedulePersist() {
  if (persistTimer) clearTimeout(persistTimer)
  persistTimer = setTimeout(() => {
    void persistDb()
  }, 600)
}

export async function persistDb() {
  if (!db) return
  const data = db.export()
  const res = await fetch(SQLITE_FILE, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/x-sqlite3' },
    body: data,
  })
  if (!res.ok && res.status !== 204) {
    console.warn(`[${PROJECT_SLUG}] SQLite 回写 R2 失败:`, res.status)
  }
}

export async function writeAudit(
  user: { id?: string; username?: string } | null,
  actionName: string,
  uri: string,
  method: string,
  statusCode: number,
) {
  runSql(
    `INSERT INTO gleff_audit_logs (id, user_id, username, action_name, ip_address, request_uri, request_method, status_code)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      `aud-${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`,
      user?.id || null,
      user?.username || 'anonymous',
      actionName,
      'browser',
      uri,
      method,
      statusCode,
    ],
  )
}
