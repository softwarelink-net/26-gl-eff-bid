export interface Env {
  Allworld: D1Database
  ASSETS?: Fetcher
  STORAGE?: R2Bucket
  SITES?: R2Bucket
  JWT_SECRET: string
  PROJECT_SLUG: string
  REPO_NAME: string
  DEPLOYMENT_HOST: string
  HOST_DOMAIN: string
  ROOT_DOMAIN: string
}

export type Role =
  | 'ROLE_SUPER_ADMIN'
  | 'ROLE_EFFICIENCY_SUPERVISOR'
  | 'ROLE_STATION_DIRECTOR'
  | 'ROLE_DECISION_MAKER'

export interface AuthUser {
  id: string
  username: string
  full_name: string
  org_name: string
  township_code?: string
  role: Role
  phone?: string
}

export const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
}

export const DEMO_PASSWORDS: Record<string, string> = {
  admin: 'Admin@2026',
  supervisor: 'Super@2026',
  station_mgr: 'Station@2026',
  leader: 'Leader@2026',
}

export const MOCK_USERS: AuthUser[] = [
  {
    id: 'u-01',
    username: 'admin',
    full_name: '系统管理员',
    org_name: '古蔺县行政审批局信息技术股',
    township_code: '510525000',
    role: 'ROLE_SUPER_ADMIN',
    phone: '15892948211',
  },
  {
    id: 'u-02',
    username: 'supervisor',
    full_name: '李巡查',
    org_name: '古蔺县行政效能督查大队',
    township_code: '510525000',
    role: 'ROLE_EFFICIENCY_SUPERVISOR',
    phone: '15892948002',
  },
  {
    id: 'u-03',
    username: 'station_mgr',
    full_name: '王站长',
    org_name: '彰德街道便民服务中心',
    township_code: '510525001',
    role: 'ROLE_STATION_DIRECTOR',
    phone: '15892948003',
  },
  {
    id: 'u-04',
    username: 'leader',
    full_name: '陈局长',
    org_name: '古蔺县行政审批局领导班子',
    township_code: '510525000',
    role: 'ROLE_DECISION_MAKER',
    phone: '15892948004',
  },
]

export function json(data: unknown, status = 200, extraHeaders: Record<string, string> = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...CORS_HEADERS,
      ...extraHeaders,
    },
  })
}

export function error(message: string, status = 400) {
  return json({ success: false, error: message }, status)
}

export async function parseBody<T = Record<string, unknown>>(request: Request): Promise<T | null> {
  try {
    return (await request.json()) as T
  } catch {
    return null
  }
}

export function getDB(env: Env): D1Database | undefined {
  return env.Allworld
}

function bytesToBase64Url(bytes: ArrayBuffer | Uint8Array) {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes)
  let bin = ''
  for (let i = 0; i < arr.length; i++) bin += String.fromCharCode(arr[i])
  return btoa(bin).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_')
}

function utf8ToBase64Url(str: string) {
  return bytesToBase64Url(new TextEncoder().encode(str))
}

function base64UrlToBytes(s: string) {
  const pad = s.replace(/-/g, '+').replace(/_/g, '/')
  const padded = pad + '='.repeat((4 - (pad.length % 4)) % 4)
  const bin = atob(padded)
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out
}

function base64UrlToUtf8(s: string) {
  return new TextDecoder().decode(base64UrlToBytes(s))
}

export async function signJwt(payload: Record<string, unknown>, secret: string) {
  const header = { alg: 'HS256', typ: 'JWT' }
  const h = utf8ToBase64Url(JSON.stringify(header))
  const p = utf8ToBase64Url(JSON.stringify({ ...payload, iat: Date.now(), exp: Date.now() + 8 * 3600 * 1000 }))
  const data = `${h}.${p}`
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(data))
  return `${data}.${bytesToBase64Url(sig)}`
}

export async function verifyJwt(token: string, secret: string) {
  if (!token) return null
  const parts = token.replace(/^Bearer\s+/i, '').split('.')
  if (parts.length !== 3) return null
  const data = `${parts[0]}.${parts[1]}`
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['verify'],
  )
  const ok = await crypto.subtle.verify('HMAC', key, base64UrlToBytes(parts[2]), new TextEncoder().encode(data))
  if (!ok) return null
  try {
    const payload = JSON.parse(base64UrlToUtf8(parts[1])) as Record<string, unknown> & { exp?: number }
    if (payload.exp && Date.now() > payload.exp) return null
    return payload
  } catch {
    return null
  }
}

export async function requireAuth(request: Request, env: Env, roles: Role[] = []) {
  const auth = request.headers.get('Authorization') || ''
  const secret = env.JWT_SECRET || 'gl-eff-bid-demo-jwt-secret-2026'
  const payload = (await verifyJwt(auth, secret)) as AuthUser | null
  if (!payload?.id) return { error: error('未授权，请先登录', 401) }
  if (roles.length && payload.role !== 'ROLE_SUPER_ADMIN' && !roles.includes(payload.role)) {
    return { error: error('权限不足', 403) }
  }
  return { user: payload }
}

export async function queryAll<T = Record<string, unknown>>(env: Env, sql: string, binds: unknown[] = []) {
  const db = getDB(env)
  if (!db) return null
  try {
    const stmt = db.prepare(sql)
    const res = binds.length ? await stmt.bind(...binds).all() : await stmt.all()
    return (res.results || []) as T[]
  } catch {
    return null
  }
}

export async function queryFirst<T = Record<string, unknown>>(env: Env, sql: string, binds: unknown[] = []) {
  const db = getDB(env)
  if (!db) return null
  try {
    const stmt = db.prepare(sql)
    return (binds.length ? await stmt.bind(...binds).first() : await stmt.first()) as T | null
  } catch {
    return null
  }
}

export async function runSql(env: Env, sql: string, binds: unknown[] = []) {
  const db = getDB(env)
  if (!db) return false
  try {
    const stmt = db.prepare(sql)
    if (binds.length) await stmt.bind(...binds).run()
    else await stmt.run()
    return true
  } catch {
    return false
  }
}

export function clientIp(request: Request) {
  return request.headers.get('CF-Connecting-IP') || request.headers.get('X-Forwarded-For') || '127.0.0.1'
}

export function newId(prefix: string) {
  return `${prefix}-${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`
}

export function nowSql() {
  return new Date().toISOString().slice(0, 19).replace('T', ' ')
}

export function maskIdCard(value: string, enabled = true) {
  if (!enabled || !value) return value
  if (value.length < 8) return '****'
  return `${value.slice(0, 4)}**********${value.slice(-4)}`
}

export function maskPhone(value: string, enabled = true) {
  if (!enabled || !value) return value
  if (value.length < 7) return '****'
  return `${value.slice(0, 3)}****${value.slice(-4)}`
}

async function flagOn(env: Env, key: string, fallback = true) {
  const row = await queryFirst<{ config_value: string }>(
    env,
    'SELECT config_value FROM gleff_system_configs WHERE config_key = ?',
    [key],
  )
  if (!row) return fallback
  return row.config_value === 'true'
}

export async function isMaskEnabled(env: Env) {
  return flagOn(env, 'FEATURE_SM4_MASKING', true)
}

export async function isAiInspectionEnabled(env: Env) {
  return flagOn(env, 'FEATURE_AI_VIDEO_INSPECTION', true)
}

export async function yellowPercent(env: Env) {
  const row = await queryFirst<{ config_value: string }>(
    env,
    'SELECT config_value FROM gleff_system_configs WHERE config_key = ?',
    ['SLA_YELLOW_ALERT_PERCENT'],
  )
  const n = Number(row?.config_value || 80)
  return Number.isFinite(n) ? n : 80
}

export function computeSlaStatus(used: number, standard: number, yellowPct = 80): 'GREEN' | 'YELLOW' | 'RED' {
  if (!standard) return 'GREEN'
  const ratio = (used / standard) * 100
  if (ratio >= 100) return 'RED'
  if (ratio >= yellowPct) return 'YELLOW'
  return 'GREEN'
}

export async function writeAudit(
  env: Env,
  user: AuthUser | null | undefined,
  actionName: string,
  request: Request,
  statusCode: number,
) {
  const url = new URL(request.url)
  await runSql(
    env,
    `INSERT INTO gleff_audit_logs (id, user_id, username, action_name, ip_address, request_uri, request_method, status_code)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      newId('aud'),
      user?.id || null,
      user?.username || 'anonymous',
      actionName,
      clientIp(request),
      url.pathname,
      request.method,
      statusCode,
    ],
  )
}

export function filterByStationRole<T extends Record<string, unknown>>(
  rows: T[],
  user: AuthUser,
  stations: Array<{ id: string; station_code: string; station_name: string }> = [],
): T[] {
  if (user.role !== 'ROLE_STATION_DIRECTOR') return rows
  const code = user.township_code || ''
  const mine = stations.find((s) => s.station_code === code)
  return rows.filter((r) => {
    if (mine && (String(r.station_id || '') === mine.id || String(r.station_name || '') === mine.station_name)) return true
    if (mine && String(r.id || '') === mine.id) return true
    return String(r.station_name || r.station_code || '').includes('彰德')
  })
}

export const TENDER = {
  title: '古蔺县行政审批局乡镇（街道）便民服务中心（分中心）行政效能监控系统集成服务竞争性磋商公告',
  issuer: '古蔺县行政审批局',
  project_no: 'N5105252026000225',
  publish_time: '2026-08-14 16:29',
  keywords: '古蔺县行政审批局, 行政效能监控系统, 系统集成服务, 便民服务中心, N5105252026000225, 竞争性磋商, 四川政府采购',
  summary:
    '古蔺县行政审批局发布乡镇（街道）便民服务中心行政效能监控系统集成服务竞争性磋商公告，预算52.2万元，合同履行期限为签订后1095日（3年），通过四川省政府采购一体化平台项目电子化交易系统实行电子化采购，响应文件提交截止时间为2026年8月25日09:30。',
  budget: 522000,
  deadline: '2026-08-25 09:30:00',
  period: '合同签订后 1095 日（3 年）',
  tech_points: [
    '多级多网点异构设备统一集成：打通全县乡镇（街道）及村级分中心视频监控、排号机、好差评器及政务一体机数据。',
    '办件流转时序精准监测：建立窗口从叫号受理到办结评价的全流程 SLA 动态跟踪与红黄牌三色预警。',
    'AI 视觉分析与作风巡检集成：窗口脱岗、离岗超时、异常聚集等违规行为自动抓拍并生成督办整改单。',
    '信创国密合规与极简无服务器架构：市民隐私数据动态脱敏，基于 Cloudflare Serverless + D1 实现低成本三年稳定运行。',
  ],
  innovation: [
    '基层政务效能综合画像模型：基于多维服务指标（办件量、时效履约率、差评整改率、巡检合规率）建立乡镇效能雷达算法。',
    '红黄牌超时自动穿透式督办：工单超时即时触发短信/钉钉式全链路督办闭环，杜绝政务审批“体外循环”。',
  ],
  ca_guide: [
    '登录四川省政府采购一体化平台完成供应商注册与实名认证。',
    '申领符合国密 SM2 标准的 CA 数字证书（USB Key），安装驱动与签章控件。',
    '使用 CA 对响应文件加密签章后，于 2026 年 8 月 25 日 09:30 前完成网上递交。',
    '保留签章回执与文件哈希校验码，作为电子档案不可篡改存证。',
  ],
}

export const FALLBACK_STATIONS = [
  { id: 'st-01', station_code: '510525001', station_name: '彰德街道便民服务中心', station_type: 'TOWNSHIP_CENTER', address: '古蔺县彰德街道迎宾大道865号', director_name: '王站长', contact_phone: '0830-7100001', active_windows: 8, camera_count: 12, health_score: 99.2, queue: 6, today_orders: 86 },
  { id: 'st-02', station_code: '510525101', station_name: '太平镇便民服务中心', station_type: 'TOWNSHIP_CENTER', address: '古蔺县太平镇红军街12号', director_name: '周站长', contact_phone: '0830-7100002', active_windows: 6, camera_count: 8, health_score: 97.8, queue: 11, today_orders: 64 },
  { id: 'st-03', station_code: '510525102', station_name: '二郎镇便民服务中心', station_type: 'TOWNSHIP_CENTER', address: '古蔺县二郎镇郎酒大道58号', director_name: '张站长', contact_phone: '0830-7100003', active_windows: 7, camera_count: 10, health_score: 98.4, queue: 8, today_orders: 71 },
  { id: 'st-04', station_code: '510525103', station_name: '永乐街道便民服务中心', station_type: 'TOWNSHIP_CENTER', address: '古蔺县永乐街道永乐中路1号', director_name: '刘站长', contact_phone: '0830-7100004', active_windows: 5, camera_count: 6, health_score: 96.5, queue: 14, today_orders: 52 },
  { id: 'st-05', station_code: '510525104', station_name: '皇华镇便民服务中心（分中心）', station_type: 'VILLAGE_BRANCH', address: '古蔺县皇华镇金星村便民服务点', director_name: '赵主任', contact_phone: '0830-7100005', active_windows: 3, camera_count: 4, health_score: 95.0, queue: 4, today_orders: 28 },
  { id: 'st-06', station_code: '510525105', station_name: '古蔺镇便民服务中心', station_type: 'TOWNSHIP_CENTER', address: '古蔺县古蔺镇酒城大道26号', director_name: '黄站长', contact_phone: '0830-7100006', active_windows: 6, camera_count: 8, health_score: 97.1, queue: 9, today_orders: 58 },
  { id: 'st-07', station_code: '510525106', station_name: '龙山镇便民服务中心', station_type: 'TOWNSHIP_CENTER', address: '古蔺县龙山镇龙山街8号', director_name: '杨站长', contact_phone: '0830-7100007', active_windows: 4, camera_count: 5, health_score: 96.8, queue: 5, today_orders: 36 },
  { id: 'st-08', station_code: '510525107', station_name: '石宝镇便民服务中心', station_type: 'TOWNSHIP_CENTER', address: '古蔺县石宝镇石宝中路3号', director_name: '吴站长', contact_phone: '0830-7100008', active_windows: 4, camera_count: 5, health_score: 94.6, queue: 16, today_orders: 41 },
  { id: 'st-09', station_code: '510525108', station_name: '观文镇便民服务中心', station_type: 'TOWNSHIP_CENTER', address: '古蔺县观文镇观文大道11号', director_name: '马站长', contact_phone: '0830-7100009', active_windows: 5, camera_count: 6, health_score: 98.0, queue: 7, today_orders: 49 },
  { id: 'st-10', station_code: '510525109', station_name: '德耀镇便民服务中心（分中心）', station_type: 'VILLAGE_BRANCH', address: '古蔺县德耀镇德耀村便民服务点', director_name: '蒋主任', contact_phone: '0830-7100010', active_windows: 3, camera_count: 3, health_score: 93.8, queue: 3, today_orders: 22 },
]

export const STATION_LAYOUT = [
  { id: 'st-01', name: '彰德街道', left: '48%', top: '42%' },
  { id: 'st-02', name: '太平镇', left: '36%', top: '58%' },
  { id: 'st-03', name: '二郎镇', left: '22%', top: '36%' },
  { id: 'st-04', name: '永乐街道', left: '58%', top: '34%' },
  { id: 'st-05', name: '皇华镇', left: '68%', top: '62%' },
  { id: 'st-06', name: '古蔺镇', left: '52%', top: '54%' },
  { id: 'st-07', name: '龙山镇', left: '74%', top: '44%' },
  { id: 'st-08', name: '石宝镇', left: '30%', top: '72%' },
  { id: 'st-09', name: '观文镇', left: '62%', top: '78%' },
  { id: 'st-10', name: '德耀镇', left: '78%', top: '28%' },
]

export const FALLBACK_ORDERS = [
  { id: 'ord-001', order_no: 'GL20260814-001', station_id: 'st-01', station_name: '彰德街道便民服务中心', window_no: '01号综窗', applicant_name: '罗世荣', applicant_phone: '13982711234', applicant_id_card: '510525198004152319', service_item: '城乡居民基本医疗保险参保登记', service_category: '社保民政', sla_standard_minutes: 20, current_duration_minutes: 12, sla_status: 'GREEN', satisfaction_level: 5, status: 'COMPLETED', accept_time: '2026-08-14 09:12:00', complete_time: '2026-08-14 09:24:00' },
  { id: 'ord-002', order_no: 'GL20260814-002', station_id: 'st-01', station_name: '彰德街道便民服务中心', window_no: '03号农建', applicant_name: '陈国富', applicant_phone: '13882776655', applicant_id_card: '510525197509124412', service_item: '农村宅基地建房规划许可初审', service_category: '规划建设', sla_standard_minutes: 45, current_duration_minutes: 38, sla_status: 'YELLOW', satisfaction_level: null, status: 'PROCESSING', accept_time: '2026-08-14 10:08:00', complete_time: null },
  { id: 'ord-003', order_no: 'GL20260814-003', station_id: 'st-02', station_name: '太平镇便民服务中心', window_no: '02号市监', applicant_name: '何秀英', applicant_phone: '13682798899', applicant_id_card: '510525199202283321', service_item: '个体工商户设立登记及营业执照申领', service_category: '市场准入', sla_standard_minutes: 30, current_duration_minutes: 42, sla_status: 'RED', satisfaction_level: 1, status: 'DISPUTED', accept_time: '2026-08-14 11:02:00', complete_time: null },
  { id: 'ord-004', order_no: 'GL20260815-004', station_id: 'st-03', station_name: '二郎镇便民服务中心', window_no: '01号综窗', applicant_name: '万德明', applicant_phone: '13982720011', applicant_id_card: '510525196812063318', service_item: '城乡居民养老保险待遇申领', service_category: '社保民政', sla_standard_minutes: 25, current_duration_minutes: 16, sla_status: 'GREEN', satisfaction_level: 5, status: 'COMPLETED', accept_time: '2026-08-15 09:12:00', complete_time: '2026-08-15 09:28:00' },
  { id: 'ord-005', order_no: 'GL20260815-005', station_id: 'st-03', station_name: '二郎镇便民服务中心', window_no: '04号农建', applicant_name: '李春花', applicant_phone: '13782731122', applicant_id_card: '510525198803214426', service_item: '农村宅基地使用权登记申请', service_category: '规划建设', sla_standard_minutes: 40, current_duration_minutes: 33, sla_status: 'YELLOW', satisfaction_level: null, status: 'PROCESSING', accept_time: '2026-08-15 10:05:00', complete_time: null },
  { id: 'ord-006', order_no: 'GL20260815-006', station_id: 'st-04', station_name: '永乐街道便民服务中心', window_no: '02号民政', applicant_name: '周明远', applicant_phone: '13582742233', applicant_id_card: '510525197211159915', service_item: '最低生活保障复核认定', service_category: '社保民政', sla_standard_minutes: 30, current_duration_minutes: 18, sla_status: 'GREEN', satisfaction_level: 4, status: 'COMPLETED', accept_time: '2026-08-15 11:20:00', complete_time: '2026-08-15 11:38:00' },
  { id: 'ord-007', order_no: 'GL20260816-007', station_id: 'st-05', station_name: '皇华镇便民服务中心（分中心）', window_no: '01号窗口', applicant_name: '赵桂兰', applicant_phone: '13682753344', applicant_id_card: '510525196503281107', service_item: '城乡居民医疗保险参保登记', service_category: '社保民政', sla_standard_minutes: 20, current_duration_minutes: 9, sla_status: 'GREEN', satisfaction_level: 5, status: 'COMPLETED', accept_time: '2026-08-16 08:46:00', complete_time: '2026-08-16 08:55:00' },
  { id: 'ord-008', order_no: 'GL20260816-008', station_id: 'st-06', station_name: '古蔺镇便民服务中心', window_no: '03号市监', applicant_name: '许成刚', applicant_phone: '13882764455', applicant_id_card: '510525199106172218', service_item: '食品经营许可证新办', service_category: '市场准入', sla_standard_minutes: 35, current_duration_minutes: 41, sla_status: 'RED', satisfaction_level: 2, status: 'DISPUTED', accept_time: '2026-08-16 09:30:00', complete_time: null },
  { id: 'ord-009', order_no: 'GL20260816-009', station_id: 'st-07', station_name: '龙山镇便民服务中心', window_no: '02号农服', applicant_name: '冯建军', applicant_phone: '13982775566', applicant_id_card: '510525197808094431', service_item: '耕地地力保护补贴申报', service_category: '农业农村', sla_standard_minutes: 25, current_duration_minutes: 21, sla_status: 'YELLOW', satisfaction_level: null, status: 'PROCESSING', accept_time: '2026-08-16 14:08:00', complete_time: null },
  { id: 'ord-010', order_no: 'GL20260817-010', station_id: 'st-01', station_name: '彰德街道便民服务中心', window_no: '05号社保', applicant_name: '邓小梅', applicant_phone: '15882786677', applicant_id_card: '510525199412253306', service_item: '灵活就业人员社保参保登记', service_category: '社保民政', sla_standard_minutes: 20, current_duration_minutes: 11, sla_status: 'GREEN', satisfaction_level: 5, status: 'COMPLETED', accept_time: '2026-08-17 09:02:00', complete_time: '2026-08-17 09:13:00' },
  { id: 'ord-011', order_no: 'GL20260817-011', station_id: 'st-08', station_name: '石宝镇便民服务中心', window_no: '01号综窗', applicant_name: '谭永强', applicant_phone: '13682797788', applicant_id_card: '510525198509186619', service_item: '乡村建设规划许可证初审', service_category: '规划建设', sla_standard_minutes: 45, current_duration_minutes: 52, sla_status: 'RED', satisfaction_level: null, status: 'PROCESSING', accept_time: '2026-08-17 08:40:00', complete_time: null },
  { id: 'ord-012', order_no: 'GL20260817-012', station_id: 'st-09', station_name: '观文镇便民服务中心', window_no: '02号市监', applicant_name: '何丽娟', applicant_phone: '13782808899', applicant_id_card: '510525199308072215', service_item: '个体工商户变更登记', service_category: '市场准入', sla_standard_minutes: 20, current_duration_minutes: 8, sla_status: 'GREEN', satisfaction_level: 5, status: 'COMPLETED', accept_time: '2026-08-17 10:16:00', complete_time: '2026-08-17 10:24:00' },
  { id: 'ord-013', order_no: 'GL20260817-013', station_id: 'st-10', station_name: '德耀镇便民服务中心（分中心）', window_no: '01号窗口', applicant_name: '罗昌林', applicant_phone: '13982819900', applicant_id_card: '510525196910214408', service_item: '农村危房改造申请受理', service_category: '规划建设', sla_standard_minutes: 40, current_duration_minutes: 34, sla_status: 'YELLOW', satisfaction_level: null, status: 'WAITING', accept_time: '2026-08-17 13:22:00', complete_time: null },
  { id: 'ord-014', order_no: 'GL20260818-014', station_id: 'st-02', station_name: '太平镇便民服务中心', window_no: '01号综窗', applicant_name: '杨秀珍', applicant_phone: '13582821011', applicant_id_card: '510525197706153319', service_item: '高龄津贴申领', service_category: '社保民政', sla_standard_minutes: 20, current_duration_minutes: 13, sla_status: 'GREEN', satisfaction_level: 4, status: 'COMPLETED', accept_time: '2026-08-18 09:11:00', complete_time: '2026-08-18 09:24:00' },
  { id: 'ord-015', order_no: 'GL20260818-015', station_id: 'st-03', station_name: '二郎镇便民服务中心', window_no: '02号市监', applicant_name: '郎金龙', applicant_phone: '13882832122', applicant_id_card: '510525198211289917', service_item: '小作坊食品生产备案', service_category: '市场准入', sla_standard_minutes: 30, current_duration_minutes: 17, sla_status: 'GREEN', satisfaction_level: 5, status: 'COMPLETED', accept_time: '2026-08-18 10:05:00', complete_time: '2026-08-18 10:22:00' },
  { id: 'ord-016', order_no: 'GL20260818-016', station_id: 'st-04', station_name: '永乐街道便民服务中心', window_no: '03号农建', applicant_name: '刘春燕', applicant_phone: '13682843233', applicant_id_card: '510525199001154426', service_item: '不动产登记资料查询', service_category: '规划建设', sla_standard_minutes: 15, current_duration_minutes: 14, sla_status: 'YELLOW', satisfaction_level: null, status: 'PROCESSING', accept_time: '2026-08-18 11:08:00', complete_time: null },
  { id: 'ord-017', order_no: 'GL20260818-017', station_id: 'st-01', station_name: '彰德街道便民服务中心', window_no: '02号民政', applicant_name: '王德全', applicant_phone: '13982854344', applicant_id_card: '510525195812063108', service_item: '残疾人两项补贴资格认定', service_category: '社保民政', sla_standard_minutes: 25, current_duration_minutes: 10, sla_status: 'GREEN', satisfaction_level: 5, status: 'COMPLETED', accept_time: '2026-08-18 14:16:00', complete_time: '2026-08-18 14:26:00' },
  { id: 'ord-018', order_no: 'GL20260818-018', station_id: 'st-06', station_name: '古蔺镇便民服务中心', window_no: '01号综窗', applicant_name: '陈雪梅', applicant_phone: '15882865455', applicant_id_card: '510525199605218812', service_item: '出生医学证明补发申请转办', service_category: '社保民政', sla_standard_minutes: 20, current_duration_minutes: 7, sla_status: 'GREEN', satisfaction_level: null, status: 'PROCESSING', accept_time: '2026-08-18 15:02:00', complete_time: null },
]

export const FALLBACK_ALERTS = [
  { id: 'alert-001', station_id: 'st-02', station_name: '太平镇便民服务中心', window_no: '02号市监', alert_type: 'LOW_RATING_DISPUTE', snapshot_url: 'https://26-gl-eff-bid-assets.softwarelink.net/snapshots/snap_dispute_01.jpg', description: '群众评价 1 星差评：反映窗口办事拖延且指导填写表单态度欠佳，触发效能红色督办。', severity: 'CRITICAL', rectification_status: 'RECTIFYING', rectification_remark: '太平镇站长已介入核实，并调取窗口音视频记录，组织当事经办人向群众致歉并补齐手续。', created_at: '2026-08-14 11:48:00' },
  { id: 'alert-002', station_id: 'st-04', station_name: '永乐街道便民服务中心', window_no: '04号窗口', alert_type: 'ABSENCE_TIMEOUT', snapshot_url: 'https://26-gl-eff-bid-assets.softwarelink.net/snapshots/snap_absence_02.jpg', description: 'AI 视觉巡检监测到窗口无故脱岗超过 18 分钟，无“暂停服务”标牌提示。', severity: 'HIGH', rectification_status: 'PENDING', rectification_remark: null, created_at: '2026-08-17 09:26:00' },
  { id: 'alert-003', station_id: 'st-08', station_name: '石宝镇便民服务中心', window_no: '01号综窗', alert_type: 'QUEUE_CONGESTION', snapshot_url: 'https://26-gl-eff-bid-assets.softwarelink.net/snapshots/snap_queue_03.jpg', description: '午高峰排队人数持续超过 18 人，等候时长突破 25 分钟，触发拥堵黄色预警。', severity: 'HIGH', rectification_status: 'RECTIFYING', rectification_remark: '已增开临时综窗，引导群众分流至自助一体机。', created_at: '2026-08-17 12:08:00' },
  { id: 'alert-004', station_id: 'st-06', station_name: '古蔺镇便民服务中心', window_no: '03号市监', alert_type: 'PLAYING_PHONE', snapshot_url: 'https://26-gl-eff-bid-assets.softwarelink.net/snapshots/snap_phone_04.jpg', description: 'AI 行为分析抓拍到窗口工作人员连续玩手机超过 6 分钟，群众在岗等候未予接待。', severity: 'MEDIUM', rectification_status: 'PENDING', rectification_remark: null, created_at: '2026-08-16 10:18:00' },
  { id: 'alert-005', station_id: 'st-01', station_name: '彰德街道便民服务中心', window_no: '03号农建', alert_type: 'QUEUE_CONGESTION', snapshot_url: 'https://26-gl-eff-bid-assets.softwarelink.net/snapshots/snap_queue_05.jpg', description: '宅基地规划许可窗口排队积压，系统建议启动 AB 岗互助与预约号优先叫号。', severity: 'MEDIUM', rectification_status: 'VERIFIED_CLOSED', rectification_remark: '已完成分流并恢复正常等候时长，督查专员复核通过。', created_at: '2026-08-15 14:40:00' },
  { id: 'alert-006', station_id: 'st-10', station_name: '德耀镇便民服务中心（分中心）', window_no: '01号窗口', alert_type: 'ABSENCE_TIMEOUT', snapshot_url: 'https://26-gl-eff-bid-assets.softwarelink.net/snapshots/snap_absence_06.jpg', description: '村级分中心窗口离岗超时 12 分钟，现场未放置暂停服务提示牌。', severity: 'HIGH', rectification_status: 'PENDING', rectification_remark: null, created_at: '2026-08-18 09:52:00' },
  { id: 'alert-007', station_id: 'st-03', station_name: '二郎镇便民服务中心', window_no: '04号农建', alert_type: 'LOW_RATING_DISPUTE', snapshot_url: 'https://26-gl-eff-bid-assets.softwarelink.net/snapshots/snap_dispute_07.jpg', description: '群众给出 2 星评价，反映材料一次性告知不完整导致二次往返。', severity: 'HIGH', rectification_status: 'RECTIFYING', rectification_remark: '站长已约谈经办人，补充一次性告知清单并回访群众。', created_at: '2026-08-15 16:22:00' },
  { id: 'alert-008', station_id: 'st-05', station_name: '皇华镇便民服务中心（分中心）', window_no: '01号窗口', alert_type: 'QUEUE_CONGESTION', snapshot_url: 'https://26-gl-eff-bid-assets.softwarelink.net/snapshots/snap_queue_08.jpg', description: '分中心仅 3 个窗口同时受理医保与补贴，出现短时聚集。', severity: 'LOW', rectification_status: 'VERIFIED_CLOSED', rectification_remark: '已引导群众错峰办理并启用预约号。', created_at: '2026-08-16 11:05:00' },
]

export const FALLBACK_CONFIGS = [
  { config_key: 'FEATURE_AI_VIDEO_INSPECTION', config_value: 'true', category: 'FEATURE_FLAG', description: '是否启用基于边缘视频流的 AI 作风智能巡检' },
  { config_key: 'FEATURE_SM4_MASKING', config_value: 'true', category: 'SECURITY', description: '是否启用群众手机号及身份证国密 SM4 动态脱敏' },
  { config_key: 'SLA_YELLOW_ALERT_PERCENT', config_value: '80', category: 'THRESHOLD', description: '工单耗时达承诺时限百分之多少时触发黄牌预警' },
  { config_key: 'AUTO_DISPATCH_LOW_RATING', config_value: 'true', category: 'WORKFLOW', description: '群众好差评 1-2 星差评是否自动生成督办整改单' },
]
