# AI Friend Finder 项目接力说明

## 1. 这个项目当前在做什么

这是一个“AI 先帮用户理解自己，再帮用户筛选和推进关系”的社交产品原型，前端品牌文案当前叫“虾聊 / FriendShrimp”。

核心产品路径不是传统的“用户直接刷人”，而是：

1. 用户注册并登录。
2. 用户先和自己的 AI 虾聊天，逐步暴露兴趣、节奏、偏好、边界。
3. 系统根据聊天内容持续生成画像、人格摘要、匹配准备度、头像推荐。
4. 当理解进度达到阈值后，系统自动触发“AI 代理之间先聊”的匹配流程。
5. AI 代理之间先试聊、评估热度与继续价值。
6. AI 觉得值得继续时，给双方发出邀请。
7. 双方都接受后，才开放真人聊天。

这个项目的核心卖点可以概括为一句话：

“不是先让人硬碰硬社交，而是先让 AI 帮你探路、过滤和维护边界。”

## 2. 技术栈与运行方式

### 前端

- Vite
- React 18
- React Router
- Redux Toolkit
- MUI
- react-toastify
- recharts（管理台图表）

### 后端

- Node.js
- Express
- better-sqlite3
- JWT 鉴权
- bcryptjs
- Nodemailer（邮箱验证码）

### 数据库

- SQLite
- 主数据库文件在项目根目录：`friendshrimp.db`
- 后端运行和种子脚本都指向根目录数据库，不使用 `server/database.sqlite`

### 启动方式

- 同时启动前后端：`npm run dev`
- 仅启动后端：`npm run dev:server`
- 仅启动前端：`npm run dev:client`
- 前端打包：`npm run build`

### 端口与接口

- Express 默认端口：`3002`
- 前端 API 基址写死为：`/api`
- `vite.config.js` 已配置本地开发代理，把 `/api` 转发到本地后端

## 3. 当前项目结构速览

### 前端主要目录

- `src/App.jsx`
  路由总入口。未登录用户进入登录/注册/找回密码；登录后进入主布局。
- `src/pages/Auth/*`
  登录、注册、验证码、忘记密码流程。
- `src/pages/Dashboard/Dashboard.jsx`
  首页总览，展示画像摘要、学习进度、连接统计。
- `src/pages/Chat/Chat.jsx`
  用户与 AI 虾聊天的核心页面，也是画像采集主入口。
- `src/pages/Matches/Matches.jsx`
  “虾对”页面，展示 AI 代理推进中的连接、邀请、互聊记录。
- `src/pages/Connections/Connections.jsx`
  双方接受后的人类聊天页，包含真人消息与 AI 互聊记录。
- `src/pages/Settings/Settings.jsx`
  资料设置、虾号、标签偏好、头像来源、清空画像等。
- `src/pages/Admin/Admin.jsx`
  管理后台，查看用户、AI 使用量、提示词和审计信息。
- `src/store/*`
  Redux 状态管理，按 `auth / aiAgent / match` 切片拆分。
- `src/services/*`
  前端 API 请求封装层。
- `src/i18n/*`
  中英文案与语言上下文。
- `src/theme/*`
  主题系统，含明暗模式。

### 后端主要目录

- `server/index.js`
  Express 入口，挂载 auth / ai-agent / matches / admin 四组接口。
- `server/db.js`
  SQLite 初始化和自动补字段逻辑，属于当前最关键的底层文件之一。
- `server/routes/auth.js`
  注册、登录、验证码、资料读写、清空档案、虾号规则等。
- `server/routes/agent.js`
  AI 聊天、会话历史、画像提炼、匹配准备度、学习进度、头像推荐。
- `server/routes/match.js`
  匹配发现、代理互聊、邀请接受/拒绝、连接建立、消息流转。
- `server/routes/admin.js`
  管理台统计、用户明细、AI 模型预设、审计查看。
- `server/services/matchingSystem.js`
  全站虾对调度器、候选筛选、AI 互聊推进、全局配置、清空匹配等都在这里。
- `server/services/ai.js`
  当前产品智能行为的核心服务，应该是后续最值得重点阅读的文件。
- `server/services/learningProgress.js`
  学习进度计算逻辑。
- `server/services/profileAutoFill.js`
  自动填充 bio/city/occupation 等字段。
- `server/services/aiModelPresets.js`
  管理后台可切换的 AI 模型预设。
- `server/services/tokenEstimator.js`
  AI token 用量估算与日志相关逻辑。
- `server/services/email.js`
  验证码邮件发送。
- `server/services/animalAvatar.js`
  动物头像推荐和校验。

## 4. 目前已经实现的核心业务闭环

### A. 账号体系

- 邮箱验证码注册
- 登录 / JWT 鉴权
- 忘记密码验证码
- 用户 profile 拉取与更新
- 管理员权限校验

### B. AI 学习用户

- 用户与 AI 虾对话，消息落库到 `conversations`
- 达到一定轮次后，系统自动提炼：
  - personality traits
  - communication style
  - persona card
  - matching readiness
  - interests
  - learning progress
- 支持 AI 推荐头像
- 支持资料字段 auto/manual 模式切换

### C. 匹配推进

- 当用户允许匹配且学习进度/准备度满足阈值后，触发匹配
- 候选人先做规则评分，再进入 AI 评估
- AI 代理之间会先进行多轮“试聊”
- 系统记录热度、继续价值、开放话题、边界冲突等状态
- `agent_match_turns` 会按轮存策略结果，管理台可以直接按轮查看互聊
- 达到条件后转为邀请态 `invited`
- 双方同意后转为 `connected`

### D. 连接后聊天

- 连接建立后可以发送真人消息
- 页面中同时可以查看之前的 AI 互聊记录
- 支持备注、删除连接、轮询拉消息

### E. 管理后台

- 平台统计概览
- 近 7 天消息走势
- 用户列表和详情
- 全站虾对总开关、手动跑一轮、刷新、清空全部匹配（暂停后才允许清空）
- AI 调用估算
- 模型预设切换
- 提示词与审计信息查看
- 用户详情里可以同时看到：
  - 该用户的虾对列表
  - 每对虾的 AI 互聊轮次
  - 真人聊天记录
  - 用户和社交虾的聊天，即使当前没有活跃虾对也能看

### F. 设置与账号细节

- 设置页支持用户自助修改密码
- 修改密码流程为：输入当前密码 -> 新密码 -> 确认新密码
- 普通用户的“虾对”页面不会展示后台调度信息（如虾跳秒数），这些信息只保留在管理台

## 5. 数据层关键表

这些表都在 `server/db.js` 中创建和补字段：

- `users`
  用户基础资料、虾号、公开 ID、城市、职业、性别、标签偏好、是否允许匹配、头像来源、字段模式等。
- `ai_agents`
  每个用户对应一个 AI 代理，存人格特征、沟通风格、进度、persona card、matching readiness 等。
- `conversations`
  用户与 AI 的聊天消息。
- `matches`
  匹配对的主状态表，包含匹配分、热度、状态、双方是否接受、策略状态、决策状态、轮次等。
- `agent_match_turns`
  每一轮 AI 互聊的结构化结果，包含 round index、strategy payload、evaluation payload。
- `agent_conversations`
  两只 AI 代理之间的互聊记录。
- `direct_messages`
  双方用户连接后的真人聊天记录。
- `email_verification_codes`
  注册/重置密码验证码。
- `ai_usage_logs`
  AI token 用量估算日志。
- `ai_audit_logs`
  AI 请求/响应审计日志。
- `app_settings`
  模型预设等全局设置。

## 6. 关键阈值和产品规则

从当前代码预览看，几个重要阈值如下：

- 聊天页中，学习进度达到 `30%` 才允许开启“让你的虾出动”
- 匹配模块内，readiness 阈值大致在 `58`
- 管理台里的系统扫描间隔当前允许 `1s - 30s`
- 最短虾跳当前允许 `1s - 30s`
- 单次手动跑一轮现在会强制推进当前活跃虾对，并按全量可匹配用户补配
- 后端启动 bootstrap 与“恢复虾跳”也会跑一次全量补配，不再只照顾少数用户
- 清空全部匹配只能在系统暂停时执行
- 管理员账号不参与普通用户匹配
- 匹配流程存在触发冷却、处理冷却、拒绝后重试冷却

这类数字目前是直接写在后端逻辑里的，后续如果要做产品实验，建议逐步收敛为统一配置层。

## 7. 当前项目的几个重要认知

### 1) 这是“产品原型 + 规则驱动 + AI 驱动”的混合系统

它不是纯聊天机器人，也不是纯社交列表，而是一个把 AI 用在“关系筛选和推进”上的实验型产品。

### 2) 业务主线已经相当完整

当前并不是从零开始，而是已经具备：

- 注册登录
- AI 学习画像
- 匹配触发
- AI 互聊
- 人类接管聊天
- 管理后台

而且最近已经从“只有概览”的后台，进化到了“可以直接检查具体某一对虾到底聊了什么”的运维界面。

因此后续线程更适合做“打磨、修正、增强、稳定性治理”，不一定是推倒重来。

### 3) 数据库采用“启动时补字段”

`server/db.js` 会用 `ensureColumn` 给旧库补列，所以这套项目对本地数据库演进比较宽容，但也意味着：

- schema 变更容易分散
- 长期维护时更需要一份清楚的字段说明
- 后续如果继续迭代，最好逐步引入更正式的 migration 机制

### 4) AI 能力高度集中在服务层

后续凡是涉及：

- 提示词
- 匹配策略
- 画像提炼
- 审计
- token 估算

优先阅读 `server/services/ai.js` 及其相邻服务，而不是先改页面。

### 5) 匹配系统已经是“全站后台系统”，不是普通用户功能开关

- 虾跳/匹配推进由 `server/services/matchingSystem.js` 统一调度
- 管理台上的暂停/启动影响所有普通用户
- “手动跑一轮”是运维动作，不是给某个用户单独跑
- 普通用户前端应保持尽量干净，不暴露后台调度术语

## 8. 新线程接手时建议优先看的文件顺序

如果后续 Codex 新开线程，需要最快恢复上下文，建议按这个顺序看：

1. `package.json`
2. `server/index.js`
3. `server/db.js`
4. `server/routes/agent.js`
5. `server/routes/match.js`
6. `server/services/ai.js`
7. `src/App.jsx`
8. `src/pages/Chat/Chat.jsx`
9. `src/pages/Matches/Matches.jsx`
10. `src/pages/Connections/Connections.jsx`
11. `src/pages/Settings/Settings.jsx`
12. `src/pages/Admin/Admin.jsx`

如果只是改文案/UI，前 7 步可以压缩；如果是改匹配策略或 AI 行为，前 6 步基本都要看。

## 9. 下一阶段最可能要做的事情

基于当前项目状态，后续开发大概率会落在这些方向：

- 梳理并稳定 `server/services/ai.js` 的 prompt 与输出结构
- 继续把 AI 互聊从“关系总结腔”压回更像真人微信的具体试聊
- 给匹配与画像增加更明确的状态可视化
- 清理前后端命名不一致问题（如 FriendShrimp / 虾聊 / AI Friend Finder）
- 明确 dev/prod 的 API 代理配置
- 给数据库演进补 migration
- 给关键链路补错误处理与日志
- 给匹配、聊天、资料保存补端到端验证
- 清理仓库中不应长期提交的文件（如 `dist`、数据库文件、`node_modules`）

## 10. 当前仓库里值得注意的工程问题

- 项目在本地开发时会生成 `node_modules`、构建产物和 SQLite 数据文件；开源仓库应仅保留源码与文档，把这些文件排除在版本控制之外。
- 历史上曾同时存在多个 SQLite 文件；当前应以根目录 `friendshrimp.db` 作为唯一业务库。
- API base 在前端写死为 `/api`，本地开发通过 `vite.config.js` 代理到后端；部署时需要显式确认同域或反向代理策略。
- 项目里中英文命名并存，品牌词也有多个版本，后续容易让 prompt、文案、管理台描述产生漂移。
- `npm run dev` 里的后端就是纯 `node server/index.js`，没有热重载；凡是修改了 `server/*` 都需要手动重启后端。
- AI 互聊历史是写库的，旧轮次不会自动变成新 prompt 风格；如果要刷新历史观感，通常需要清理后重跑。

## 11. 建议后续维护这个文件的方式

每次进入新阶段时，优先更新以下几项：

- “这个项目当前在做什么”
- “核心业务闭环”
- “关键阈值和产品规则”
- “下一阶段最可能要做的事情”
- “当前仓库里值得注意的工程问题”

目标不是把它写成面向外部的 README，而是把它维护成“项目接力记忆体”。

## 12. 本次预览结论

这是一个完成度已经不低的 AI 社交代理产品原型，真正的系统主轴是：

“通过用户与 AI 的长期对话建立画像，再由 AI 代理先行社交，最后只把更有价值的关系交还给用户。”

当前再加一句更贴近实现层的补充：

“匹配已经不是零散接口，而是一个由后台全局调度、管理员可观测、AI 多轮推进的运营系统。”

后续任何新线程，只要先理解这条主轴，再沿着 `Chat -> Agent Intelligence -> Match -> MatchingSystem -> Admin -> Connection` 这条链路看代码，基本就能很快进入有效状态。
