import {
  type Env,
  FALLBACK_ALERTS,
  FALLBACK_ORDERS,
  FALLBACK_STATIONS,
  STATION_LAYOUT,
  computeSlaStatus,
  filterByStationRole,
  json,
  queryAll,
  requireAuth,
  yellowPercent,
} from '../lib'

export async function handleDashboard(request: Request, env: Env) {
  const auth = await requireAuth(request, env)
  if (auth.error) return auth.error

  let orders = await queryAll<Record<string, unknown>>(env, 'SELECT * FROM gleff_work_orders')
  if (!orders || !orders.length) orders = FALLBACK_ORDERS as unknown as Record<string, unknown>[]

  let alerts = await queryAll<Record<string, unknown>>(env, 'SELECT * FROM gleff_inspection_alerts')
  if (!alerts || !alerts.length) alerts = FALLBACK_ALERTS as unknown as Record<string, unknown>[]

  let stations = await queryAll<Record<string, unknown>>(env, 'SELECT * FROM gleff_stations')
  if (!stations || !stations.length) stations = FALLBACK_STATIONS as unknown as Record<string, unknown>[]

  const yellowPct = await yellowPercent(env)
  orders = orders.map((o) => ({
    ...o,
    sla_status: computeSlaStatus(Number(o.current_duration_minutes), Number(o.sla_standard_minutes), yellowPct),
  }))

  orders = filterByStationRole(orders, auth.user, FALLBACK_STATIONS)
  alerts = filterByStationRole(alerts, auth.user, FALLBACK_STATIONS)
  stations = filterByStationRole(stations, auth.user, FALLBACK_STATIONS)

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

  return json({
    success: true,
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
  })
}
