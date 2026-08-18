import {
  type Env,
  FALLBACK_ALERTS,
  FALLBACK_ORDERS,
  FALLBACK_STATIONS,
  filterByStationRole,
  json,
  queryAll,
  requireAuth,
} from '../lib'

export async function handleListStations(request: Request, env: Env) {
  const auth = await requireAuth(request, env)
  if (auth.error) return auth.error

  let rows = await queryAll<Record<string, unknown>>(env, 'SELECT * FROM gleff_stations ORDER BY station_code')
  if (!rows || !rows.length) rows = FALLBACK_STATIONS as unknown as Record<string, unknown>[]

  const orders = (await queryAll<Record<string, unknown>>(env, 'SELECT * FROM gleff_work_orders')) || FALLBACK_ORDERS
  const alerts = (await queryAll<Record<string, unknown>>(env, 'SELECT * FROM gleff_inspection_alerts')) || FALLBACK_ALERTS

  const data = rows.map((s) => {
    const sid = String(s.id)
    const mine = orders.filter((o) => o.station_id === sid)
    const openAlerts = alerts.filter(
      (a) => a.station_id === sid && a.rectification_status !== 'VERIFIED_CLOSED',
    )
    const queue = FALLBACK_STATIONS.find((f) => f.id === sid)?.queue ?? Math.max(2, mine.filter((o) => o.status !== 'COMPLETED').length * 2)
    return {
      ...s,
      queue,
      today_orders: mine.length,
      open_alerts: openAlerts.length,
      yellow: mine.filter((o) => o.sla_status === 'YELLOW').length,
      red: mine.filter((o) => o.sla_status === 'RED').length,
    }
  })

  const filtered = filterByStationRole(
    data as Array<Record<string, unknown>>,
    auth.user,
    FALLBACK_STATIONS,
  )
  return json({ success: true, data: filtered })
}
