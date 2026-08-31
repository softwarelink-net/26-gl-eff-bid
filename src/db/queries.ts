import type { AuthUser, InspectionAlert, RankingRow, Station, SystemConfig, WorkOrder } from '@/types'
import { signJwt } from './auth-token'
import { queryAll, queryFirst, runSql, writeAudit } from './client'
import { DEMO_PASSWORDS, FALLBACK_STATIONS, MOCK_USERS, STATION_LAYOUT, TENDER } from './constants'
import { getSessionUser } from './session'
import { computeSlaStatus, filterByStationRole, maskIdCard, maskPhone, round1 } from './utils'

function flagOn(key: string, fallback = true) {
  const row = queryFirst<{ config_value: string }>(
    'SELECT config_value FROM gleff_system_configs WHERE config_key = ?',
    [key],
  )
  if (!row) return fallback
  return row.config_value === 'true'
}

function yellowPercent() {
  const row = queryFirst<{ config_value: string }>(
    'SELECT config_value FROM gleff_system_configs WHERE config_key = ?',
    ['SLA_YELLOW_ALERT_PERCENT'],
  )
  const n = Number(row?.config_value || 80)
  return Number.isFinite(n) ? n : 80
}

export async function loginQuery(username: string, password: string) {
  const name = username.trim()
  let user = queryFirst<AuthUser>(
    'SELECT id, username, full_name, org_name, township_code, role, phone FROM gleff_users WHERE username = ? AND status = 1',
    [name],
  )
  if (!user) user = MOCK_USERS.find((u) => u.username === name) || null
  const expected = DEMO_PASSWORDS[name]
  if (!user || expected !== password) {
    await writeAudit(null, 'LOGIN_FAILED', '/login', 'POST', 401)
    throw new Error('账号或密码错误')
  }
  const token = await signJwt({
    id: user.id,
    username: user.username,
    full_name: user.full_name,
    org_name: user.org_name,
    township_code: user.township_code,
    role: user.role,
    phone: user.phone,
  })
  await writeAudit(user, 'LOGIN', '/login', 'POST', 200)
  return { success: true as const, token, user }
}

export function listStationsQuery() {
  const user = getSessionUser()
  let rows = queryAll<Record<string, unknown>>('SELECT * FROM gleff_stations ORDER BY station_code')
  const orders = queryAll<Record<string, unknown>>('SELECT * FROM gleff_work_orders')
  const alerts = queryAll<Record<string, unknown>>('SELECT * FROM gleff_inspection_alerts')
  const data = rows.map((s) => {
    const sid = String(s.id)
    const mine = orders.filter((o) => o.station_id === sid)
    const openAlerts = alerts.filter((a) => a.station_id === sid && a.rectification_status !== 'VERIFIED_CLOSED')
    const hit = FALLBACK_STATIONS.find((f) => f.id === sid)
    return {
      ...s,
      queue: hit?.queue ?? Math.max(2, mine.filter((o) => o.status !== 'COMPLETED').length * 2),
      today_orders: mine.length,
      open_alerts: openAlerts.length,
      yellow: mine.filter((o) => o.sla_status === 'YELLOW').length,
      red: mine.filter((o) => o.sla_status === 'RED').length,
    } as Station
  })
  return { success: true as const, data: filterByStationRole(data, user, FALLBACK_STATIONS) }
}

export function listWorkOrdersQuery(params: Record<string, string | number> = {}) {
  const user = getSessionUser()
  const q = String(params.q || '').trim()
  const sla = String(params.sla || '')
  const status = String(params.status || '')
  const category = String(params.category || '')
  const page = Math.max(1, Number(params.page || 1))
  const pageSize = Math.min(50, Math.max(5, Number(params.pageSize || 12)))
  const yellowPct = yellowPercent()
  let rows = queryAll<WorkOrder>('SELECT * FROM gleff_work_orders ORDER BY created_at DESC').map((r) => ({
    ...r,
    sla_status: computeSlaStatus(Number(r.current_duration_minutes), Number(r.sla_standard_minutes), yellowPct),
    sla_progress: Math.min(
      120,
      Math.round((Number(r.current_duration_minutes) / Math.max(1, Number(r.sla_standard_minutes))) * 100),
    ),
  }))
  rows = filterByStationRole(rows, user, FALLBACK_STATIONS)
  if (q) rows = rows.filter((r) => [r.order_no, r.applicant_name, r.service_item, r.station_name, r.window_no].join(' ').includes(q))
  if (sla) rows = rows.filter((r) => r.sla_status === sla)
  if (status) rows = rows.filter((r) => r.status === status)
  if (category) rows = rows.filter((r) => r.service_category === category)
  const mask = flagOn('FEATURE_SM4_MASKING', true)
  const total = rows.length
  const sliced = rows.slice((page - 1) * pageSize, page * pageSize).map((r) => ({
    ...r,
    applicant_phone: maskPhone(String(r.applicant_phone || ''), mask),
    applicant_id_card: maskIdCard(String(r.applicant_id_card || ''), mask),
  }))
  void writeAudit(user, 'LIST_WORK_ORDERS', '/monitor', 'GET', 200)
  return { success: true as const, data: sliced, total, page, pageSize }
}

export function listInspectionsQuery(params: Record<string, string> = {}) {
  const user = getSessionUser()
  const type = String(params.type || '')
  const status = String(params.status || '')
  const severity = String(params.severity || '')
  const aiOn = flagOn('FEATURE_AI_VIDEO_INSPECTION', true)
  let rows = queryAll<InspectionAlert>('SELECT * FROM gleff_inspection_alerts ORDER BY created_at DESC')
  rows = filterByStationRole(rows, user, FALLBACK_STATIONS)
  if (!aiOn) rows = rows.filter((r) => r.alert_type === 'LOW_RATING_DISPUTE')
  if (type) rows = rows.filter((r) => r.alert_type === type)
  if (status) rows = rows.filter((r) => r.rectification_status === status)
  if (severity) rows = rows.filter((r) => r.severity === severity)
  void writeAudit(user, 'LIST_INSPECTIONS', '/inspection', 'GET', 200)
  return { success: true as const, data: rows, ai_enabled: aiOn }
}

export function rectifyInspectionQuery(id: string, remark: string, status?: string) {
  const user = getSessionUser()
  if (
    !user ||
    (user.role !== 'ROLE_SUPER_ADMIN' &&
      !['ROLE_EFFICIENCY_SUPERVISOR', 'ROLE_STATION_DIRECTOR'].includes(user.role))
  ) {
    throw new Error('权限不足')
  }
  if (!remark.trim()) throw new Error('请填写整改反馈说明')

  const nextStatus =
    status === 'VERIFIED_CLOSED' && user.role !== 'ROLE_STATION_DIRECTOR' ? 'VERIFIED_CLOSED' : 'RECTIFYING'

  runSql(
    `UPDATE gleff_inspection_alerts SET rectification_status = ?, rectification_remark = ? WHERE id = ?`,
    [nextStatus, remark.trim(), id],
  )
  void writeAudit(user, 'RECTIFY_INSPECTION', `/inspections/${id}/rectify`, 'POST', 200)
  return {
    success: true as const,
    data: { id, rectification_status: nextStatus, rectification_remark: remark.trim() },
  }
}

export function dashboardQuery() {
  const user = getSessionUser()
  const yellowPct = yellowPercent()
  let orders: Array<Record<string, unknown>> = queryAll<Record<string, unknown>>('SELECT * FROM gleff_work_orders').map((o) => ({
    ...o,
    sla_status: computeSlaStatus(Number(o.current_duration_minutes), Number(o.sla_standard_minutes), yellowPct),
  }))
  let alerts = queryAll<Record<string, unknown>>('SELECT * FROM gleff_inspection_alerts')
  let stations = queryAll<Record<string, unknown>>('SELECT * FROM gleff_stations')

  orders = filterByStationRole(orders, user, FALLBACK_STATIONS)
  alerts = filterByStationRole(alerts, user, FALLBACK_STATIONS)
  stations = filterByStationRole(stations, user, FALLBACK_STATIONS)

  const total = orders.length
  const processing = orders.filter((o) => o.status === 'PROCESSING' || o.status === 'WAITING').length
  const completed = orders.filter((o) => o.status === 'COMPLETED').length
  const disputed = orders.filter((o) => o.status === 'DISPUTED').length
  const yellow = orders.filter((o) => o.sla_status === 'YELLOW').length
  const red = orders.filter((o) => o.sla_status === 'RED').length
  const scored = orders.filter((o) => Number(o.satisfaction_level || 0) > 0)
  const satisfaction =
    scored.length > 0
      ? Math.round((scored.reduce((s, o) => s + Number(o.satisfaction_level || 0), 0) / scored.length) * 20)
      : 98
  const slaRate = total ? Math.round(((total - red) / total) * 1000) / 10 : 100
  const completeRate = total ? Math.round((completed / total) * 1000) / 10 : 100

  const byCategory: Record<string, number> = {}
  for (const o of orders) {
    const cat = String(o.service_category || '其他')
    byCategory[cat] = (byCategory[cat] || 0) + 1
  }

  const queueTotal = stations.reduce((s, st) => {
    const hit = FALLBACK_STATIONS.find((f) => f.id === st.id)
    return s + (hit?.queue || 4)
  }, 0)

  const heatmap = STATION_LAYOUT.filter((n) => stations.some((s) => s.id === n.id)).map((n) => {
    const st = stations.find((s) => s.id === n.id)
    const mine = orders.filter((o) => o.station_id === n.id)
    const hit = FALLBACK_STATIONS.find((f) => f.id === n.id)
    return {
      ...n,
      station_name: st?.station_name || n.name,
      health_score: Number(st?.health_score || 96),
      count: mine.length,
      queue: hit?.queue || 4,
      red: mine.filter((o) => o.sla_status === 'RED').length,
      yellow: mine.filter((o) => o.sla_status === 'YELLOW').length,
    }
  })

  const hourly = Array.from({ length: 24 }).map((_, h) => ({
    h: `${String(h).padStart(2, '0')}:00`,
    n: 4 + ((h * 3 + 2) % 9) + (h >= 8 && h <= 11 ? 18 : 0) + (h >= 14 && h <= 16 ? 14 : 0) + (h === 12 ? 8 : 0),
  }))

  const openAlerts = alerts
    .filter((a) => a.rectification_status !== 'VERIFIED_CLOSED')
    .sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')))

  const absence = alerts.filter(
    (a) => a.alert_type === 'ABSENCE_TIMEOUT' && a.rectification_status !== 'VERIFIED_CLOSED',
  ).length

  return {
    success: true as const,
    data: {
      kpis: {
        total,
        processing,
        completed,
        disputed,
        yellow,
        red,
        slaRate,
        completeRate,
        satisfaction,
        queue: queueTotal,
        absence,
        openAlerts: openAlerts.length,
      },
      byCategory: Object.entries(byCategory)
        .map(([name, value]) => ({ name, value }))
        .sort((a, b) => b.value - a.value),
      heatmap,
      hourly,
      alerts: openAlerts.slice(0, 12),
      latest: orders.slice(0, 8),
      stations,
    },
  }
}

export function rankingQuery() {
  const stations = queryAll<Record<string, unknown>>('SELECT * FROM gleff_stations')
  const orders = queryAll<Record<string, unknown>>('SELECT * FROM gleff_work_orders')
  const alerts = queryAll<Record<string, unknown>>('SELECT * FROM gleff_inspection_alerts')

  const rows = stations.map((st) => {
    const mine = orders.filter((o) => o.station_id === st.id)
    const mineAlerts = alerts.filter((a) => a.station_id === st.id)
    const total = mine.length || 1
    const completed = mine.filter((o) => o.status === 'COMPLETED').length
    const ontime = mine.filter((o) => o.sla_status === 'GREEN' || o.status === 'COMPLETED').length
    const scored = mine.filter((o) => Number(o.satisfaction_level || 0) > 0)
    const sat =
      scored.length > 0
        ? (scored.reduce((s, o) => s + Number(o.satisfaction_level || 0), 0) / scored.length / 5) * 100
        : Number(st.health_score || 96)
    const closed = mineAlerts.filter((a) => a.rectification_status === 'VERIFIED_CLOSED').length
    const rectifyRate = mineAlerts.length ? (closed / mineAlerts.length) * 100 : 100
    const completeRate = (completed / total) * 100
    const ontimeRate = (ontime / total) * 100
    const composite = completeRate * 0.3 + ontimeRate * 0.3 + sat * 0.25 + rectifyRate * 0.15
    return {
      id: st.id,
      station_name: st.station_name,
      station_type: st.station_type,
      health_score: Number(st.health_score || 0),
      complete_rate: round1(completeRate),
      ontime_rate: round1(ontimeRate),
      satisfaction: round1(sat),
      rectify_rate: round1(rectifyRate),
      composite: round1(composite),
      orders: mine.length,
      windows: Number(st.active_windows || 0),
    } as RankingRow
  })

  rows.sort((a, b) => b.composite - a.composite)
  const ranked = rows.map((r, i) => ({
    ...r,
    rank: i + 1,
    board: i < 3 ? 'RED_HONOR' : i >= rows.length - 2 ? 'BLACK' : 'NORMAL',
  }))

  return {
    success: true as const,
    data: {
      list: ranked,
      honor: ranked.filter((r) => r.board === 'RED_HONOR'),
      black: ranked.filter((r) => r.board === 'BLACK'),
      radar: ranked.slice(0, 5).map((r) => ({
        name: String(r.station_name).replace('便民服务中心', '').replace('（分中心）', ''),
        value: [r.complete_rate, r.ontime_rate, r.satisfaction, r.rectify_rate, r.health_score],
      })),
    },
  }
}

export function listConfigsQuery() {
  const rows = queryAll<SystemConfig>('SELECT * FROM gleff_system_configs ORDER BY category, config_key')
  return { success: true as const, data: rows }
}

export function updateConfigQuery(config_key: string, config_value: string) {
  const user = getSessionUser()
  if (!user || user.role !== 'ROLE_SUPER_ADMIN') throw new Error('仅超级管理员可调整系统参数')
  runSql(
    'UPDATE gleff_system_configs SET config_value = ?, updated_at = CURRENT_TIMESTAMP WHERE config_key = ?',
    [config_value, config_key],
  )
  void writeAudit(user, 'UPDATE_CONFIG', '/system/configs', 'POST', 200)
  return { success: true as const }
}

export function listAuditQuery() {
  const user = getSessionUser()
  if (!user || user.role !== 'ROLE_SUPER_ADMIN') throw new Error('权限不足')
  const rows = queryAll<Record<string, unknown>>('SELECT * FROM gleff_audit_logs ORDER BY created_at DESC LIMIT 100')
  return { success: true as const, data: rows }
}

export function tenderQuery() {
  const end = new Date(TENDER.deadline.replace(' ', 'T') + '+08:00').getTime()
  const diff = Math.max(0, end - Date.now())
  return {
    success: true as const,
    data: {
      ...TENDER,
      countdown: {
        days: Math.floor(diff / 86400000),
        hours: Math.floor((diff % 86400000) / 3600000),
        minutes: Math.floor((diff % 3600000) / 60000),
        seconds: Math.floor((diff % 60000) / 1000),
        expired: diff <= 0,
      },
    },
  }
}
