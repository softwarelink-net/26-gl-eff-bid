import type { Env } from './lib'
import { CORS_HEADERS, json } from './lib'
import { handleLogin, handleMe } from './handlers/auth'
import { handleListStations } from './handlers/stations'
import { handleListWorkOrders } from './handlers/orders'
import { handleInspections, handleRectify } from './handlers/inspections'
import { handleDashboard } from './handlers/dashboard'
import { handleRanking } from './handlers/ranking'
import { handleAuditLogs, handleConfigs, handleUpdateConfig } from './handlers/system'
import { handleHealth, handleTender } from './handlers/tender'

function matchParam(pathname: string, pattern: string) {
  const pParts = pathname.replace(/\/$/, '').split('/')
  const tParts = pattern.split('/')
  if (pParts.length !== tParts.length) return null
  const params: Record<string, string> = {}
  for (let i = 0; i < tParts.length; i++) {
    if (tParts[i].startsWith(':')) params[tParts[i].slice(1)] = decodeURIComponent(pParts[i])
    else if (tParts[i] !== pParts[i]) return null
  }
  return params
}

export async function handleApi(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url)
  const path = url.pathname.replace(/\/$/, '') || '/'
  const method = request.method.toUpperCase()

  if (method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS_HEADERS })
  }

  if (path === '/api/health' && method === 'GET') return handleHealth(env)
  if (path === '/api/tender' && method === 'GET') return handleTender()
  if (path === '/api/auth/login' && method === 'POST') return handleLogin(request, env)
  if (path === '/api/auth/me' && method === 'GET') return handleMe(request, env)
  if (path === '/api/stations' && method === 'GET') return handleListStations(request, env)
  if (path === '/api/work-orders' && method === 'GET') return handleListWorkOrders(request, env)
  if (path === '/api/inspections' && method === 'GET') return handleInspections(request, env)
  if (path === '/api/dashboard/stats' && method === 'GET') return handleDashboard(request, env)
  if (path === '/api/ranking' && method === 'GET') return handleRanking(request, env)
  if (path === '/api/system/configs' && method === 'GET') return handleConfigs(request, env)
  if (path === '/api/system/configs' && (method === 'POST' || method === 'PATCH')) {
    return handleUpdateConfig(request, env)
  }
  if (path === '/api/audit' && method === 'GET') return handleAuditLogs(request, env)

  const rectify = matchParam(path, '/api/inspections/:id/rectify')
  if (rectify && method === 'POST') return handleRectify(request, env, rectify.id)

  return json({ success: false, error: 'Not Found' }, 404)
}
