import {
  type Env,
  FALLBACK_ALERTS,
  FALLBACK_STATIONS,
  error,
  filterByStationRole,
  isAiInspectionEnabled,
  json,
  parseBody,
  queryAll,
  requireAuth,
  runSql,
  writeAudit,
} from '../lib'

export async function handleInspections(request: Request, env: Env) {
  const auth = await requireAuth(request, env)
  if (auth.error) return auth.error

  const url = new URL(request.url)
  const type = url.searchParams.get('type') || ''
  const status = url.searchParams.get('status') || ''
  const severity = url.searchParams.get('severity') || ''

  const aiOn = await isAiInspectionEnabled(env)
  let rows = await queryAll<Record<string, unknown>>(
    env,
    'SELECT * FROM gleff_inspection_alerts ORDER BY created_at DESC',
  )
  if (!rows || !rows.length) rows = FALLBACK_ALERTS as unknown as Record<string, unknown>[]

  rows = filterByStationRole(rows, auth.user, FALLBACK_STATIONS)
  if (!aiOn) {
    rows = rows.filter((r) => r.alert_type === 'LOW_RATING_DISPUTE')
  }
  if (type) rows = rows.filter((r) => r.alert_type === type)
  if (status) rows = rows.filter((r) => r.rectification_status === status)
  if (severity) rows = rows.filter((r) => r.severity === severity)

  await writeAudit(env, auth.user, 'LIST_INSPECTIONS', request, 200)
  return json({ success: true, data: rows, ai_enabled: aiOn })
}

export async function handleRectify(request: Request, env: Env, id: string) {
  const auth = await requireAuth(request, env, ['ROLE_EFFICIENCY_SUPERVISOR', 'ROLE_STATION_DIRECTOR'])
  if (auth.error) return auth.error

  const body = await parseBody<{ remark?: string; status?: string }>(request)
  const remark = (body?.remark || '').trim()
  if (!remark) return error('请填写整改反馈说明')

  const nextStatus =
    body?.status === 'VERIFIED_CLOSED' && auth.user.role !== 'ROLE_STATION_DIRECTOR'
      ? 'VERIFIED_CLOSED'
      : 'RECTIFYING'

  const ok = await runSql(
    env,
    `UPDATE gleff_inspection_alerts
     SET rectification_status = ?, rectification_remark = ?
     WHERE id = ?`,
    [nextStatus, remark, id],
  )

  const fallback = FALLBACK_ALERTS.find((a) => a.id === id)
  if (!ok && !fallback) return error('督办记录不存在', 404)

  await writeAudit(env, auth.user, 'RECTIFY_INSPECTION', request, 200)
  return json({
    success: true,
    data: {
      id,
      rectification_status: nextStatus,
      rectification_remark: remark,
    },
  })
}
