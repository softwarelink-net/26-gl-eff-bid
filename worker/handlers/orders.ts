import {
  type Env,
  FALLBACK_ORDERS,
  FALLBACK_STATIONS,
  computeSlaStatus,
  filterByStationRole,
  isMaskEnabled,
  json,
  maskIdCard,
  maskPhone,
  queryAll,
  requireAuth,
  writeAudit,
  yellowPercent,
} from '../lib'

type OrderRow = Record<string, unknown> & {
  id: string
  station_id?: string
  station_name?: string
  applicant_phone: string
  applicant_id_card: string
  sla_standard_minutes: number
  current_duration_minutes: number
  sla_status: string
}

export async function handleListWorkOrders(request: Request, env: Env) {
  const auth = await requireAuth(request, env)
  if (auth.error) return auth.error

  const url = new URL(request.url)
  const q = (url.searchParams.get('q') || '').trim()
  const sla = url.searchParams.get('sla') || ''
  const status = url.searchParams.get('status') || ''
  const category = url.searchParams.get('category') || ''
  const stationId = url.searchParams.get('station_id') || ''
  const page = Math.max(1, Number(url.searchParams.get('page') || 1))
  const pageSize = Math.min(50, Math.max(5, Number(url.searchParams.get('pageSize') || 12)))

  let rows = await queryAll<OrderRow>(env, 'SELECT * FROM gleff_work_orders ORDER BY created_at DESC')
  if (!rows || !rows.length) rows = FALLBACK_ORDERS as unknown as OrderRow[]

  const yellowPct = await yellowPercent(env)
  rows = rows.map((r) => ({
    ...r,
    sla_status: computeSlaStatus(Number(r.current_duration_minutes), Number(r.sla_standard_minutes), yellowPct),
    sla_progress: Math.min(120, Math.round((Number(r.current_duration_minutes) / Math.max(1, Number(r.sla_standard_minutes))) * 100)),
  }))

  rows = filterByStationRole(rows, auth.user, FALLBACK_STATIONS)
  if (q) {
    rows = rows.filter((r) =>
      [r.order_no, r.applicant_name, r.service_item, r.station_name, r.window_no].join(' ').includes(q),
    )
  }
  if (sla) rows = rows.filter((r) => r.sla_status === sla)
  if (status) rows = rows.filter((r) => r.status === status)
  if (category) rows = rows.filter((r) => r.service_category === category)
  if (stationId) rows = rows.filter((r) => r.station_id === stationId)

  const mask = await isMaskEnabled(env)
  const total = rows.length
  const sliced = rows.slice((page - 1) * pageSize, page * pageSize).map((r) => ({
    ...r,
    applicant_phone: maskPhone(String(r.applicant_phone || ''), mask),
    applicant_id_card: maskIdCard(String(r.applicant_id_card || ''), mask),
  }))

  await writeAudit(env, auth.user, 'LIST_WORK_ORDERS', request, 200)
  return json({ success: true, data: sliced, total, page, pageSize })
}
