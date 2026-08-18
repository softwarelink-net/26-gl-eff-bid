import {
  type Env,
  FALLBACK_ALERTS,
  FALLBACK_ORDERS,
  FALLBACK_STATIONS,
  json,
  queryAll,
  requireAuth,
} from '../lib'

function round1(n: number) {
  return Math.round(n * 10) / 10
}

export async function handleRanking(request: Request, env: Env) {
  const auth = await requireAuth(request, env)
  if (auth.error) return auth.error

  let stations = await queryAll<Record<string, unknown>>(env, 'SELECT * FROM gleff_stations')
  if (!stations || !stations.length) stations = FALLBACK_STATIONS as unknown as Record<string, unknown>[]

  let orders = await queryAll<Record<string, unknown>>(env, 'SELECT * FROM gleff_work_orders')
  if (!orders || !orders.length) orders = FALLBACK_ORDERS as unknown as Record<string, unknown>[]

  let alerts = await queryAll<Record<string, unknown>>(env, 'SELECT * FROM gleff_inspection_alerts')
  if (!alerts || !alerts.length) alerts = FALLBACK_ALERTS as unknown as Record<string, unknown>[]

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
    }
  })

  rows.sort((a, b) => b.composite - a.composite)
  const ranked = rows.map((r, i) => ({ ...r, rank: i + 1, board: i < 3 ? 'RED_HONOR' : i >= rows.length - 2 ? 'BLACK' : 'NORMAL' }))

  return json({
    success: true,
    data: {
      list: ranked,
      honor: ranked.filter((r) => r.board === 'RED_HONOR'),
      black: ranked.filter((r) => r.board === 'BLACK'),
      radar: ranked.slice(0, 5).map((r) => ({
        name: String(r.station_name).replace('便民服务中心', '').replace('（分中心）', ''),
        value: [r.complete_rate, r.ontime_rate, r.satisfaction, r.rectify_rate, r.health_score],
      })),
    },
  })
}
