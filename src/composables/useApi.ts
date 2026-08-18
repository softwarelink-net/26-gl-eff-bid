import type { AuthUser, InspectionAlert, RankingRow, Station, SystemConfig, WorkOrder } from '@/types'

const TOKEN_KEY = 'gleff_token'

export const DEMO_USERS: Array<AuthUser & { password: string }> = [
  {
    id: 'u-01',
    username: 'admin',
    password: 'Admin@2026',
    full_name: '系统管理员',
    org_name: '古蔺县行政审批局信息技术股',
    township_code: '510525000',
    role: 'ROLE_SUPER_ADMIN',
    phone: '15892948211',
  },
  {
    id: 'u-02',
    username: 'supervisor',
    password: 'Super@2026',
    full_name: '李巡查',
    org_name: '古蔺县行政效能督查大队',
    township_code: '510525000',
    role: 'ROLE_EFFICIENCY_SUPERVISOR',
    phone: '15892948002',
  },
  {
    id: 'u-03',
    username: 'station_mgr',
    password: 'Station@2026',
    full_name: '王站长',
    org_name: '彰德街道便民服务中心',
    township_code: '510525001',
    role: 'ROLE_STATION_DIRECTOR',
    phone: '15892948003',
  },
  {
    id: 'u-04',
    username: 'leader',
    password: 'Leader@2026',
    full_name: '陈局长',
    org_name: '古蔺县行政审批局领导班子',
    township_code: '510525000',
    role: 'ROLE_DECISION_MAKER',
    phone: '15892948004',
  },
]

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem(TOKEN_KEY) || ''
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(init.headers as Record<string, string> | undefined),
  }
  if (token) headers.Authorization = `Bearer ${token}`
  const res = await fetch(path, { ...init, headers })
  const data = (await res.json().catch(() => ({}))) as T & { success?: boolean; error?: string }
  if (!res.ok || (data && data.success === false)) {
    throw new Error(data.error || `请求失败 (${res.status})`)
  }
  return data
}

export async function loginApi(username: string, password: string) {
  return request<{ success: boolean; token: string; user: AuthUser }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  })
}

export async function fetchStations() {
  return request<{ success: boolean; data: Station[] }>('/api/stations')
}

export async function fetchWorkOrders(params: Record<string, string | number> = {}) {
  const q = new URLSearchParams()
  Object.entries(params).forEach(([k, v]) => {
    if (v !== '' && v !== undefined) q.set(k, String(v))
  })
  return request<{ success: boolean; data: WorkOrder[]; total: number; page: number; pageSize: number }>(
    `/api/work-orders?${q.toString()}`,
  )
}

export async function fetchInspections(params: Record<string, string> = {}) {
  const q = new URLSearchParams()
  Object.entries(params).forEach(([k, v]) => {
    if (v) q.set(k, v)
  })
  return request<{ success: boolean; data: InspectionAlert[]; ai_enabled: boolean }>(`/api/inspections?${q.toString()}`)
}

export async function rectifyInspection(id: string, remark: string, status?: string) {
  return request(`/api/inspections/${id}/rectify`, {
    method: 'POST',
    body: JSON.stringify({ remark, status }),
  })
}

export async function fetchDashboard() {
  return request<{ success: boolean; data: Record<string, unknown> }>('/api/dashboard/stats')
}

export async function fetchRanking() {
  return request<{
    success: boolean
    data: {
      list: RankingRow[]
      honor: RankingRow[]
      black: RankingRow[]
      radar: Array<{ name: string; value: number[] }>
    }
  }>('/api/ranking')
}

export async function fetchConfigs() {
  return request<{ success: boolean; data: SystemConfig[] }>('/api/system/configs')
}

export async function updateConfig(config_key: string, config_value: string) {
  return request('/api/system/configs', {
    method: 'POST',
    body: JSON.stringify({ config_key, config_value }),
  })
}

export async function fetchAudit() {
  return request<{ success: boolean; data: Array<Record<string, unknown>> }>('/api/audit')
}

export async function fetchTender() {
  return request<{ success: boolean; data: Record<string, unknown> }>('/api/tender')
}
