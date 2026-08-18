export type Role =
  | 'ROLE_SUPER_ADMIN'
  | 'ROLE_EFFICIENCY_SUPERVISOR'
  | 'ROLE_STATION_DIRECTOR'
  | 'ROLE_DECISION_MAKER'

export const ALL_ROLES: Role[] = [
  'ROLE_SUPER_ADMIN',
  'ROLE_EFFICIENCY_SUPERVISOR',
  'ROLE_STATION_DIRECTOR',
  'ROLE_DECISION_MAKER',
]

export const ROLE_LABELS: Record<Role, string> = {
  ROLE_SUPER_ADMIN: '县审批局系统管理员',
  ROLE_EFFICIENCY_SUPERVISOR: '县行政效能督查专员',
  ROLE_STATION_DIRECTOR: '乡镇便民中心站长',
  ROLE_DECISION_MAKER: '局领导 / 评估专家',
}

export interface AuthUser {
  id: string
  username: string
  full_name: string
  org_name: string
  township_code?: string
  role: Role
  phone?: string
}

export interface Station {
  id: string
  station_code: string
  station_name: string
  station_type: 'TOWNSHIP_CENTER' | 'VILLAGE_BRANCH' | string
  address: string
  director_name: string
  contact_phone: string
  active_windows: number
  camera_count: number
  health_score: number
  queue?: number
  today_orders?: number
  open_alerts?: number
  yellow?: number
  red?: number
}

export interface WorkOrder {
  id: string
  order_no: string
  station_id: string
  station_name: string
  window_no: string
  applicant_name: string
  applicant_phone: string
  applicant_id_card: string
  service_item: string
  service_category: string
  sla_standard_minutes: number
  current_duration_minutes: number
  sla_status: 'GREEN' | 'YELLOW' | 'RED' | string
  sla_progress?: number
  satisfaction_level?: number | null
  status: 'WAITING' | 'PROCESSING' | 'COMPLETED' | 'DISPUTED' | string
  accept_time?: string
  complete_time?: string | null
  created_at?: string
}

export interface InspectionAlert {
  id: string
  station_id: string
  station_name: string
  window_no?: string | null
  alert_type: 'ABSENCE_TIMEOUT' | 'PLAYING_PHONE' | 'QUEUE_CONGESTION' | 'LOW_RATING_DISPUTE' | string
  snapshot_url?: string | null
  description: string
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' | string
  rectification_status: 'PENDING' | 'RECTIFYING' | 'VERIFIED_CLOSED' | string
  rectification_remark?: string | null
  created_at?: string
}

export interface SystemConfig {
  config_key: string
  config_value: string
  category: string
  description?: string
}

export interface RankingRow {
  id: string
  rank: number
  station_name: string
  station_type: string
  health_score: number
  complete_rate: number
  ontime_rate: number
  satisfaction: number
  rectify_rate: number
  composite: number
  orders: number
  windows: number
  board: 'RED_HONOR' | 'BLACK' | 'NORMAL' | string
}

export const SLA_LABELS: Record<string, string> = {
  GREEN: '绿灯·正常',
  YELLOW: '黄灯·预警',
  RED: '红灯·超期',
}

export const STATUS_LABELS: Record<string, string> = {
  WAITING: '等待叫号',
  PROCESSING: '办理中',
  COMPLETED: '已办结',
  DISPUTED: '差评争议',
}

export const ALERT_TYPE_LABELS: Record<string, string> = {
  ABSENCE_TIMEOUT: '空岗脱岗',
  PLAYING_PHONE: '玩手机',
  QUEUE_CONGESTION: '排队拥堵',
  LOW_RATING_DISPUTE: '差评争议',
}

export const SEVERITY_LABELS: Record<string, string> = {
  LOW: '一般',
  MEDIUM: '较重',
  HIGH: '严重',
  CRITICAL: '特别重大',
}

export const RECTIFY_LABELS: Record<string, string> = {
  PENDING: '待认领',
  RECTIFYING: '整改中',
  VERIFIED_CLOSED: '已核销',
}

export const CATEGORIES = ['社保民政', '农业农村', '规划建设', '市场准入']
