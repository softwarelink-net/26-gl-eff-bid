-- 1. 用户与督查员表 (Users)
CREATE TABLE IF NOT EXISTS gleff_users (
    id TEXT PRIMARY KEY,
    username TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    full_name TEXT NOT NULL,
    org_name TEXT NOT NULL,
    township_code TEXT, -- 乡镇代码，如 510525001 (彰德街道), 510525101 (太平镇)
    role TEXT NOT NULL CHECK(role IN ('ROLE_SUPER_ADMIN', 'ROLE_EFFICIENCY_SUPERVISOR', 'ROLE_STATION_DIRECTOR', 'ROLE_DECISION_MAKER')),
    phone TEXT,
    status INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 2. 系统全局配置与 Feature Flags (System Configs)
CREATE TABLE IF NOT EXISTS gleff_system_configs (
    config_key TEXT PRIMARY KEY,
    config_value TEXT NOT NULL,
    category TEXT NOT NULL,
    description TEXT,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 3. 乡镇（街道）便民服务中心网点表 (Township Stations)
CREATE TABLE IF NOT EXISTS gleff_stations (
    id TEXT PRIMARY KEY,
    station_code TEXT NOT NULL UNIQUE,
    station_name TEXT NOT NULL,
    station_type TEXT NOT NULL CHECK(station_type IN ('TOWNSHIP_CENTER', 'VILLAGE_BRANCH')), -- 乡镇中心 / 村级分中心
    address TEXT NOT NULL,
    director_name TEXT NOT NULL,
    contact_phone TEXT NOT NULL,
    active_windows INTEGER DEFAULT 0,
    camera_count INTEGER DEFAULT 0,
    health_score REAL DEFAULT 98.5,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 4. 审批办件时效台账表 (Approval Work Orders & SLA)
CREATE TABLE IF NOT EXISTS gleff_work_orders (
    id TEXT PRIMARY KEY,
    order_no TEXT NOT NULL UNIQUE,
    station_id TEXT NOT NULL,
    station_name TEXT NOT NULL,
    window_no TEXT NOT NULL,
    applicant_name TEXT NOT NULL,
    applicant_phone TEXT NOT NULL,
    applicant_id_card TEXT NOT NULL,
    service_item TEXT NOT NULL,      -- 事项名称：如 城乡居民医疗保险参保登记, 农村宅基地审批
    service_category TEXT NOT NULL,  -- 社保民政, 农业农村, 规划建设, 市场准入
    sla_standard_minutes INTEGER NOT NULL, -- 承诺办结时限（分钟）
    current_duration_minutes INTEGER DEFAULT 0,
    sla_status TEXT DEFAULT 'GREEN' CHECK(sla_status IN ('GREEN', 'YELLOW', 'RED')), -- 绿灯(正常), 黄灯(预警), 红灯(超时)
    satisfaction_level INTEGER,      -- 1-5 星评价
    status TEXT DEFAULT 'PROCESSING' CHECK(status IN ('WAITING', 'PROCESSING', 'COMPLETED', 'DISPUTED')),
    accept_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    complete_time DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(station_id) REFERENCES gleff_stations(id)
);

-- 5. AI 智能巡检与违规抓拍督办表 (AI Inspection & Alerts)
CREATE TABLE IF NOT EXISTS gleff_inspection_alerts (
    id TEXT PRIMARY KEY,
    station_id TEXT NOT NULL,
    station_name TEXT NOT NULL,
    window_no TEXT,
    alert_type TEXT NOT NULL CHECK(alert_type IN ('ABSENCE_TIMEOUT', 'PLAYING_PHONE', 'QUEUE_CONGESTION', 'LOW_RATING_DISPUTE')),
    snapshot_url TEXT,
    description TEXT NOT NULL,
    severity TEXT NOT NULL CHECK(severity IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')),
    rectification_status TEXT DEFAULT 'PENDING' CHECK(rectification_status IN ('PENDING', 'RECTIFYING', 'VERIFIED_CLOSED')),
    rectification_remark TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(station_id) REFERENCES gleff_stations(id)
);

-- 6. 信创安全审计日志表 (Security Audit Logs)
CREATE TABLE IF NOT EXISTS gleff_audit_logs (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    username TEXT,
    action_name TEXT NOT NULL,
    ip_address TEXT,
    request_uri TEXT,
    request_method TEXT,
    status_code INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- ==============================================================================
-- 种子数据初始化 (Seed Data)
-- ==============================================================================

-- 注入演示用户
INSERT OR REPLACE INTO gleff_users (id, username, password_hash, full_name, org_name, township_code, role, phone) VALUES
('u-01', 'admin', 'e10adc3949ba59abbe56e057f20f883e', '系统管理员', '古蔺县行政审批局信息技术股', '510525000', 'ROLE_SUPER_ADMIN', '15892948211'),
('u-02', 'supervisor', 'e10adc3949ba59abbe56e057f20f883e', '李巡查', '古蔺县行政效能督查大队', '510525000', 'ROLE_EFFICIENCY_SUPERVISOR', '15892948002'),
('u-03', 'station_mgr', 'e10adc3949ba59abbe56e057f20f883e', '王站长', '彰德街道便民服务中心', '510525001', 'ROLE_STATION_DIRECTOR', '15892948003'),
('u-04', 'leader', 'e10adc3949ba59abbe56e057f20f883e', '陈局长', '古蔺县行政审批局领导班子', '510525000', 'ROLE_DECISION_MAKER', '15892948004');

-- 注入系统 Feature Flags 与阈值配置
INSERT OR REPLACE INTO gleff_system_configs (config_key, config_value, category, description) VALUES
('FEATURE_AI_VIDEO_INSPECTION', 'true', 'FEATURE_FLAG', '是否启用基于边缘视频流的 AI 作风智能巡检'),
('FEATURE_SM4_MASKING', 'true', 'SECURITY', '是否启用群众手机号及身份证国密 SM4 动态脱敏'),
('SLA_YELLOW_ALERT_PERCENT', '80', 'THRESHOLD', '工单耗时达承诺时限百分之多少时触发黄牌预警'),
('AUTO_DISPATCH_LOW_RATING', 'true', 'WORKFLOW', '群众好差评 1-2 星差评是否自动生成督办整改单');

-- 注入古蔺县乡镇便民服务中心网点
INSERT OR REPLACE INTO gleff_stations (id, station_code, station_name, station_type, address, director_name, contact_phone, active_windows, camera_count, health_score) VALUES
('st-01', '510525001', '彰德街道便民服务中心', 'TOWNSHIP_CENTER', '古蔺县彰德街道迎宾大道865号', '王站长', '0830-7100001', 8, 12, 99.2),
('st-02', '510525101', '太平镇便民服务中心', 'TOWNSHIP_CENTER', '古蔺县太平镇红军街12号', '周站长', '0830-7100002', 6, 8, 97.8),
('st-03', '510525102', '二郎镇便民服务中心', 'TOWNSHIP_CENTER', '古蔺县二郎镇郎酒大道58号', '张站长', '0830-7100003', 7, 10, 98.4),
('st-04', '510525103', '永乐街道便民服务中心', 'TOWNSHIP_CENTER', '古蔺县永乐街道永乐中路1号', '刘站长', '0830-7100004', 5, 6, 96.5),
('st-05', '510525104', '皇华镇便民服务中心（分中心）', 'VILLAGE_BRANCH', '古蔺县皇华镇金星村便民服务点', '赵主任', '0830-7100005', 3, 4, 95.0);

-- 注入典型办件数据（含绿/黄/红三色预警样本）
INSERT OR REPLACE INTO gleff_work_orders (id, order_no, station_id, station_name, window_no, applicant_name, applicant_phone, applicant_id_card, service_item, service_category, sla_standard_minutes, current_duration_minutes, sla_status, satisfaction_level, status) VALUES
('ord-001', 'GL20260814-001', 'st-01', '彰德街道便民服务中心', '01号综窗', '罗世荣', '13982711234', '510525198004152319', '城乡居民基本医疗保险参保登记', '社保民政', 20, 12, 'GREEN', 5, 'COMPLETED'),
('ord-002', 'GL20260814-002', 'st-01', '彰德街道便民服务中心', '03号农建', '陈国富', '13882776655', '510525197509124412', '农村宅基地建房规划许可初审', '规划建设', 45, 38, 'YELLOW', NULL, 'PROCESSING'),
('ord-003', 'GL20260814-003', 'st-02', '太平镇便民服务中心', '02号市监', '何秀英', '13682798899', '510525199202283321', '个体工商户设立登记及营业执照申领', '市场准入', 30, 42, 'RED', 1, 'DISPUTED');

-- 注入 AI 巡检抓拍预警
INSERT OR REPLACE INTO gleff_inspection_alerts (id, station_id, station_name, window_no, alert_type, snapshot_url, description, severity, rectification_status, rectification_remark) VALUES
('alert-001', 'st-02', '太平镇便民服务中心', '02号市监', 'LOW_RATING_DISPUTE', 'https://26-gl-eff-bid-assets.softwarelink.net/snapshots/snap_dispute_01.jpg', '群众评价 1 星差评：反映窗口办事拖延且指导填写表单态度欠佳，触发效能红色督办。', 'CRITICAL', 'RECTIFYING', '太平镇站长已介入核实，并调取窗口音视频记录，组织当事经办人向群众致歉并补齐手续。'),
('alert-002', 'st-04', '永乐街道便民服务中心', '04号窗口', 'ABSENCE_TIMEOUT', 'https://26-gl-eff-bid-assets.softwarelink.net/snapshots/snap_absence_02.jpg', 'AI 视觉巡检监测到窗口无故脱岗超过 18 分钟，无“暂停服务”标牌提示。', 'HIGH', 'PENDING', NULL);

-- 扩展演示网点（古蔺县更多乡镇）
INSERT OR REPLACE INTO gleff_stations (id, station_code, station_name, station_type, address, director_name, contact_phone, active_windows, camera_count, health_score) VALUES
('st-06', '510525105', '古蔺镇便民服务中心', 'TOWNSHIP_CENTER', '古蔺县古蔺镇酒城大道26号', '黄站长', '0830-7100006', 6, 8, 97.1),
('st-07', '510525106', '龙山镇便民服务中心', 'TOWNSHIP_CENTER', '古蔺县龙山镇龙山街8号', '杨站长', '0830-7100007', 4, 5, 96.8),
('st-08', '510525107', '石宝镇便民服务中心', 'TOWNSHIP_CENTER', '古蔺县石宝镇石宝中路3号', '吴站长', '0830-7100008', 4, 5, 94.6),
('st-09', '510525108', '观文镇便民服务中心', 'TOWNSHIP_CENTER', '古蔺县观文镇观文大道11号', '马站长', '0830-7100009', 5, 6, 98.0),
('st-10', '510525109', '德耀镇便民服务中心（分中心）', 'VILLAGE_BRANCH', '古蔺县德耀镇德耀村便民服务点', '蒋主任', '0830-7100010', 3, 3, 93.8);

-- 扩展办件时效台账
INSERT OR REPLACE INTO gleff_work_orders (id, order_no, station_id, station_name, window_no, applicant_name, applicant_phone, applicant_id_card, service_item, service_category, sla_standard_minutes, current_duration_minutes, sla_status, satisfaction_level, status, accept_time, complete_time) VALUES
('ord-004', 'GL20260815-004', 'st-03', '二郎镇便民服务中心', '01号综窗', '万德明', '13982720011', '510525196812063318', '城乡居民养老保险待遇申领', '社保民政', 25, 16, 'GREEN', 5, 'COMPLETED', '2026-08-15 09:12:00', '2026-08-15 09:28:00'),
('ord-005', 'GL20260815-005', 'st-03', '二郎镇便民服务中心', '04号农建', '李春花', '13782731122', '510525198803214426', '农村宅基地使用权登记申请', '规划建设', 40, 33, 'YELLOW', NULL, 'PROCESSING', '2026-08-15 10:05:00', NULL),
('ord-006', 'GL20260815-006', 'st-04', '永乐街道便民服务中心', '02号民政', '周明远', '13582742233', '510525197211159915', '最低生活保障复核认定', '社保民政', 30, 18, 'GREEN', 4, 'COMPLETED', '2026-08-15 11:20:00', '2026-08-15 11:38:00'),
('ord-007', 'GL20260816-007', 'st-05', '皇华镇便民服务中心（分中心）', '01号窗口', '赵桂兰', '13682753344', '510525196503281107', '城乡居民医疗保险参保登记', '社保民政', 20, 9, 'GREEN', 5, 'COMPLETED', '2026-08-16 08:46:00', '2026-08-16 08:55:00'),
('ord-008', 'GL20260816-008', 'st-06', '古蔺镇便民服务中心', '03号市监', '许成刚', '13882764455', '510525199106172218', '食品经营许可证新办', '市场准入', 35, 41, 'RED', 2, 'DISPUTED', '2026-08-16 09:30:00', NULL),
('ord-009', 'GL20260816-009', 'st-07', '龙山镇便民服务中心', '02号农服', '冯建军', '13982775566', '510525197808094431', '耕地地力保护补贴申报', '农业农村', 25, 21, 'YELLOW', NULL, 'PROCESSING', '2026-08-16 14:08:00', NULL),
('ord-010', 'GL20260817-010', 'st-01', '彰德街道便民服务中心', '05号社保', '邓小梅', '15882786677', '510525199412253306', '灵活就业人员社保参保登记', '社保民政', 20, 11, 'GREEN', 5, 'COMPLETED', '2026-08-17 09:02:00', '2026-08-17 09:13:00'),
('ord-011', 'GL20260817-011', 'st-08', '石宝镇便民服务中心', '01号综窗', '谭永强', '13682797788', '510525198509186619', '乡村建设规划许可证初审', '规划建设', 45, 52, 'RED', NULL, 'PROCESSING', '2026-08-17 08:40:00', NULL),
('ord-012', 'GL20260817-012', 'st-09', '观文镇便民服务中心', '02号市监', '何丽娟', '13782808899', '510525199308072215', '个体工商户变更登记', '市场准入', 20, 8, 'GREEN', 5, 'COMPLETED', '2026-08-17 10:16:00', '2026-08-17 10:24:00'),
('ord-013', 'GL20260817-013', 'st-10', '德耀镇便民服务中心（分中心）', '01号窗口', '罗昌林', '13982819900', '510525196910214408', '农村危房改造申请受理', '规划建设', 40, 34, 'YELLOW', NULL, 'WAITING', '2026-08-17 13:22:00', NULL),
('ord-014', 'GL20260818-014', 'st-02', '太平镇便民服务中心', '01号综窗', '杨秀珍', '13582821011', '510525197706153319', '高龄津贴申领', '社保民政', 20, 13, 'GREEN', 4, 'COMPLETED', '2026-08-18 09:11:00', '2026-08-18 09:24:00'),
('ord-015', 'GL20260818-015', 'st-03', '二郎镇便民服务中心', '02号市监', '郎金龙', '13882832122', '510525198211289917', '小作坊食品生产备案', '市场准入', 30, 17, 'GREEN', 5, 'COMPLETED', '2026-08-18 10:05:00', '2026-08-18 10:22:00'),
('ord-016', 'GL20260818-016', 'st-04', '永乐街道便民服务中心', '03号农建', '刘春燕', '13682843233', '510525199001154426', '不动产登记资料查询', '规划建设', 15, 14, 'YELLOW', NULL, 'PROCESSING', '2026-08-18 11:08:00', NULL),
('ord-017', 'GL20260818-017', 'st-01', '彰德街道便民服务中心', '02号民政', '王德全', '13982854344', '510525195812063108', '残疾人两项补贴资格认定', '社保民政', 25, 10, 'GREEN', 5, 'COMPLETED', '2026-08-18 14:16:00', '2026-08-18 14:26:00'),
('ord-018', 'GL20260818-018', 'st-06', '古蔺镇便民服务中心', '01号综窗', '陈雪梅', '15882865455', '510525199605218812', '出生医学证明补发申请转办', '社保民政', 20, 7, 'GREEN', NULL, 'PROCESSING', '2026-08-18 15:02:00', NULL);

-- 扩展 AI 巡检预警
INSERT OR REPLACE INTO gleff_inspection_alerts (id, station_id, station_name, window_no, alert_type, snapshot_url, description, severity, rectification_status, rectification_remark) VALUES
('alert-003', 'st-08', '石宝镇便民服务中心', '01号综窗', 'QUEUE_CONGESTION', 'https://26-gl-eff-bid-assets.softwarelink.net/snapshots/snap_queue_03.jpg', '午高峰排队人数持续超过 18 人，等候时长突破 25 分钟，触发拥堵黄色预警。', 'HIGH', 'RECTIFYING', '已增开临时综窗，引导群众分流至自助一体机。'),
('alert-004', 'st-06', '古蔺镇便民服务中心', '03号市监', 'PLAYING_PHONE', 'https://26-gl-eff-bid-assets.softwarelink.net/snapshots/snap_phone_04.jpg', 'AI 行为分析抓拍到窗口工作人员连续玩手机超过 6 分钟，群众在岗等候未予接待。', 'MEDIUM', 'PENDING', NULL),
('alert-005', 'st-01', '彰德街道便民服务中心', '03号农建', 'QUEUE_CONGESTION', 'https://26-gl-eff-bid-assets.softwarelink.net/snapshots/snap_queue_05.jpg', '宅基地规划许可窗口排队积压，系统建议启动 AB 岗互助与预约号优先叫号。', 'MEDIUM', 'VERIFIED_CLOSED', '已完成分流并恢复正常等候时长，督查专员复核通过。'),
('alert-006', 'st-10', '德耀镇便民服务中心（分中心）', '01号窗口', 'ABSENCE_TIMEOUT', 'https://26-gl-eff-bid-assets.softwarelink.net/snapshots/snap_absence_06.jpg', '村级分中心窗口离岗超时 12 分钟，现场未放置暂停服务提示牌。', 'HIGH', 'PENDING', NULL),
('alert-007', 'st-03', '二郎镇便民服务中心', '04号农建', 'LOW_RATING_DISPUTE', 'https://26-gl-eff-bid-assets.softwarelink.net/snapshots/snap_dispute_07.jpg', '群众给出 2 星评价，反映材料一次性告知不完整导致二次往返。', 'HIGH', 'RECTIFYING', '站长已约谈经办人，补充一次性告知清单并回访群众。'),
('alert-008', 'st-05', '皇华镇便民服务中心（分中心）', '01号窗口', 'QUEUE_CONGESTION', 'https://26-gl-eff-bid-assets.softwarelink.net/snapshots/snap_queue_08.jpg', '分中心仅 3 个窗口同时受理医保与补贴，出现短时聚集。', 'LOW', 'VERIFIED_CLOSED', '已引导群众错峰办理并启用预约号。');
