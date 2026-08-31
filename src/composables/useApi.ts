import type { AuthUser, InspectionAlert, RankingRow, Station, SystemConfig, WorkOrder } from '@/types'
import { initDb, isDbReady } from '@/db/client'
import { DEMO_PASSWORDS, MOCK_USERS } from '@/db/constants'
import {
  dashboardQuery,
  listAuditQuery,
  listConfigsQuery,
  listInspectionsQuery,
  listStationsQuery,
  listWorkOrdersQuery,
  loginQuery,
  rankingQuery,
  rectifyInspectionQuery,
  tenderQuery,
  updateConfigQuery,
} from '@/db/queries'

export const DEMO_USERS: Array<AuthUser & { password: string }> = MOCK_USERS.map((u) => ({
  ...u,
  password: DEMO_PASSWORDS[u.username] || '',
}))

async function ensureDb() {
  if (!isDbReady()) await initDb()
}

export async function loginApi(username: string, password: string) {
  await ensureDb()
  return loginQuery(username, password)
}

export async function fetchStations() {
  await ensureDb()
  return listStationsQuery()
}

export async function fetchWorkOrders(params: Record<string, string | number> = {}) {
  await ensureDb()
  return listWorkOrdersQuery(params)
}

export async function fetchInspections(params: Record<string, string> = {}) {
  await ensureDb()
  return listInspectionsQuery(params)
}

export async function rectifyInspection(id: string, remark: string, status?: string) {
  await ensureDb()
  return rectifyInspectionQuery(id, remark, status)
}

export async function fetchDashboard() {
  await ensureDb()
  return dashboardQuery()
}

export async function fetchRanking() {
  await ensureDb()
  return rankingQuery()
}

export async function fetchConfigs() {
  await ensureDb()
  return listConfigsQuery()
}

export async function updateConfig(config_key: string, config_value: string) {
  await ensureDb()
  return updateConfigQuery(config_key, config_value)
}

export async function fetchAudit() {
  await ensureDb()
  return listAuditQuery()
}

export async function fetchTender() {
  await ensureDb()
  return tenderQuery()
}
