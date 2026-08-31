import type { AuthUser } from '@/types'

export const PROJECT_SLUG = '26-gl-eff-bid'
export const SQLITE_FILE = '/26-gl-eff-bid.sqlite'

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
    '信创国密合规与极简无服务器架构：市民隐私数据动态脱敏，基于 Cloudflare Serverless + 浏览器 sql.js + R2 SQLite 实现低成本三年稳定运行。',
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
