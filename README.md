# 古蔺县行政审批局乡镇（街道）便民服务中心（分中心）行政效能监控系统集成服务 (N5105252026000225)

> 部署域名 (Host): [https://26-gl-eff-bid.softwarelink.net/](https://26-gl-eff-bid.softwarelink.net/)  
> 项目仓库 (Repo): [https://github.com/softwarelink-net/26-gl-eff-bid](https://github.com/softwarelink-net/26-gl-eff-bid)

![控制台预览](docs/assets/dashboard-preview.png)

---

## 部署与运行说明

### 环境要求
- Node.js >= 18.0.0
- npm >= 9.0.0 或 pnpm >= 8.0.0
- Cloudflare Wrangler CLI >= 3.0.0

### 安装依赖
```bash
npm install
```

### 本地运行
```bash
# 生成 SQLite 种子库与 sql.js WASM（首次或 schema 变更后）
npm run build:sqlite

# 启动本地前端开发服务（浏览器 sql.js 直连 public/26-gl-eff-bid.sqlite）
npm run dev

# 启动 Cloudflare Worker 本地模拟（静态 + R2 SQLite PUT 回写）
npm run preview:worker
```

### 架构说明
- **Worker（allworld）**：仅负责静态资源托管与 `26-gl-eff-bid.sqlite` 的 GET/PUT 回写 R2，不再提供 `/api/*` 业务接口。
- **浏览器 sql.js**：登录、办件监控、巡检督办、排行榜、系统配置等业务均在客户端用 SQLite 查询完成。
- **R2 SQLite**：`public/26-gl-eff-bid.sqlite` 构建时打入 `dist/`，线上由 Worker 代理读写 `26-gl-eff-bid-assets` 桶内同名对象。

### 生产构建与部署到 Cloudflare
```bash
# 1. 构建（含 SQLite + 前端打包）
npm run build

# 2. 部署共享 Cloudflare Worker (allworld)
npm run deploy:worker

# 3. 同步 dist/ 至 R2（含 .sqlite 与 sql-wasm）
npm run upload:r2
```

### 常用脚本一览
- `npm run dev`: 本地启动 Vite 开发服务
- `npm run build:sqlite`: 从 schema.sql 生成 SQLite 并复制 WASM
- `npm run build`: 生成 SQLite + 前端生产构建
- `npm run lint`: 检查与修复 TypeScript / Vue 代码格式

### 演示账号一览
| 账号名称 | 登录账号 | 默认密码 | 角色权限 |
| :--- | :--- | :--- | :--- |
| 局端超管 | `admin` | `Admin@2026` | `ROLE_SUPER_ADMIN` (系统超级管理员) |
| 效能督查员 | `supervisor` | `Super@2026` | `ROLE_EFFICIENCY_SUPERVISOR` (效能督查专员) |
| 彰德站长 | `station_mgr` | `Station@2026` | `ROLE_STATION_DIRECTOR` (乡镇服务中心站长) |
| 决策领导 | `leader` | `Leader@2026` | `ROLE_DECISION_MAKER` (决策研判领导) |

### 目录结构
```text
26-gl-eff-bid/
├── docs/
│   └── assets/
│       └── dashboard-preview.png
├── public/
│   ├── 26-gl-eff-bid.sqlite      # 构建时由 schema.sql 生成
│   └── sql-wasm/sql-wasm.wasm
├── src/
│   ├── db/                       # 浏览器 sql.js 数据层
│   │   ├── client.ts
│   │   ├── queries.ts
│   │   └── ...
│   ├── assets/
│   ├── components/
│   ├── layouts/
│   ├── router/
│   ├── stores/
│   ├── views/
│   ├── App.vue
│   └── main.ts
├── worker/
│   └── index.ts                  # 静态托管 + SQLite PUT
├── schema.sql
├── scripts/
│   └── build-sqlite.mjs
├── wrangler.toml
├── package.json
└── README.md
```

---

## 招标公告全文

### 1. 标题
古蔺县行政审批局乡镇（街道）便民服务中心（分中心）行政效能监控系统集成服务竞争性磋商公告

### 2. 项目发包方
古蔺县行政审批局

### 3. 项目编号
N5105252026000225

### 4. 项目发布时间
2026-08-14 16:29

### 5. 关键词
古蔺县行政审批局, 行政效能监控系统, 系统集成服务, 便民服务中心, N5105252026000225, 竞争性磋商, 四川政府采购

### 6. 摘要
古蔺县行政审批局发布乡镇（街道）便民服务中心行政效能监控系统集成服务竞争性磋商公告，预算52.2万元，合同履行期限为签订后1095日（3年），通过四川省政府采购一体化平台项目电子化交易系统实行电子化采购，响应文件提交截止时间为2026年8月25日09:30。

### 7. 技术要点
- **多级多网点异构设备统一集成**：打通全县乡镇（街道）及村级分中心视频监控、排号机、好差评器及政务一体机数据。
- **办件流转时序精准监测**：建立窗口从叫号受理到办结评价的全流程 SLA 动态跟踪与红黄牌三色预警。
- **AI 视觉分析与作风巡检集成**：窗口脱岗、离岗超时、异常聚集等违规行为自动抓拍并生成督办整改单。
- **信创国密合规与极简无服务器架构**：市民隐私数据动态脱敏，基于 Cloudflare Serverless + 浏览器 sql.js + R2 SQLite 实现低成本三年稳定运行。

### 8. 技术创新性
- **基层政务效能综合画像模型**：基于多维服务指标（办件量、时效履约率、差评整改率、巡检合规率）建立乡镇效能雷达算法。
- **红黄牌超时自动穿透式督办**：工单超时即时触发短信/钉钉式全链路督办闭环，杜绝政务审批“体外循环”。

---

## 免责声明

1. **数据来源与合规性**：本系统展示的所有招标信息、项目背景及采购需求均来源于公开招投标平台（如中国招标投标公共服务平台、中国建设银行龙集采平台等）。系统仅用于技术方案演示、架构原型验证与演示搭建，不涉及任何商业非法抓取或数据篡改。
2. **技术实现路径**：本系统前端基于 Vue 3 + Tailwind CSS 构建，业务数据在浏览器通过 sql.js 读写 R2 托管的 SQLite 文件，Worker 仅提供静态资源与数据库回写，完整符合分布式高可用与银企对接安全标准。
3. **保密承诺**：开发团队严格遵守保密义务，系统内示例数据均经过伪化脱敏处理（Anonymized），不包含真实患者医疗健康信息（PHI）或建行敏感金融交易数据。
4. **知识产权与巧合声明**：本系统中涉及的商标、机构名称（中国建设银行、川北医学院附属医院等）归各自合法持有人所有。演示代码与系统架构若与实际投产系统存在相似之处，纯属技术通用设计之巧合。
5. **免责条款**：本演示系统不具备实际金融扣款功能，不承担因非授权使用、不可抗力或第三方平台接口变更所导致的任何法律责任与经济损失。
