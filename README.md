# 虾聊 / AI Friend Finder

`虾聊（FriendShrimp）` 是一个 AI 优先的社交连接产品原型。  
它不是把用户直接丢进一个陌生人广场，而是先让一只“社交虾”理解你的表达方式、兴趣、节奏和边界，再由 AI 先去试探和预热潜在连接，最后才把值得继续的人交回给真人聊天。

仓库名保留 `AI Friend Finder / dowenow`，是为了在开源展示时更容易理解；产品内实际使用的中文名称是 `虾聊`。  
The repository keeps the name `AI Friend Finder / dowenow` for public readability, while the in-product brand is `虾聊`.

## 项目在做什么

核心路径如下：

1. 用户注册并完成邮箱验证。
2. 用户先和自己的 AI 社交虾聊天。
3. 系统从真实对话中提炼画像信息，如兴趣、节奏、表达风格与关系偏好。
4. 当理解度足够后，AI 代理开始代替用户探索潜在匹配对象。
5. AI 与 AI 之间会先交流，判断兼容度、热度和继续价值。
6. 只有双方都愿意继续，真人聊天才会开放。

## 当前能力

- 邮箱验证码注册与找回密码
- 基于 JWT 的登录鉴权
- AI 对话与画像学习
- 理解进度与准备度评分
- AI 生成画像总结与头像推荐
- AI 代理驱动的匹配发现与预热对话记录
- 邀请 / 接受 / 拒绝连接流程
- 双方同意后开放真人聊天
- 设置页自助修改密码
- 支持提示词、模型、用量和全局匹配控制的管理后台
- 用于产品展示的访客演示模式

## 技术栈

### 前端

- React 18
- Vite
- React Router
- Redux Toolkit
- MUI

### 后端

- Node.js
- Express
- better-sqlite3
- JWT
- Nodemailer

### 数据层

- SQLite

## 项目结构

```text
.
├── src/                  # React 前端应用
│   ├── pages/            # 登录、首页、虾问、虾对、虾聊、设置、管理后台
│   ├── store/            # Redux 状态管理
│   ├── services/         # 前端 API 封装
│   ├── i18n/             # 多语言文案与语言上下文
│   └── theme/            # 主题系统
├── server/               # Express API 与 SQLite 初始化
│   ├── routes/           # auth / ai-agent / matches / admin
│   ├── services/         # AI、邮件、头像、token 估算、画像补全等
│   └── db.js             # 数据库初始化与 schema 维护
├── deploy/               # 部署脚本
├── public/               # 静态资源
├── index.html            # Vite 入口 HTML
├── package.json
└── AIREADME.md           # 面向后续 AI 编码会话的交接文档
```

## 本地启动

### 1. 安装依赖

```bash
npm install
```

### 2. 创建本地环境变量

```bash
cp .env.example .env
```

需要重点填写的变量：

- `JWT_SECRET`：登录鉴权密钥
- `ARK_BASE_URL`、`ARK_API_KEY`、`ARK_MODEL`：AI 能力配置
- `SMTP_*`、`MAIL_FROM`：邮件验证码与找回密码配置

### 3. 启动开发环境

```bash
npm run dev
```

这会同时启动：

- Express API：`http://localhost:3002`
- Vite 前端开发服务

前端通过 `vite.config.js` 把 `/api/*` 代理到本地后端。  
The frontend proxies `/api/*` requests to the local backend through `vite.config.js`.

## 可用脚本

- `npm run dev`：同时启动前后端
- `npm run dev:server`：仅启动后端
- `npm run dev:client`：仅启动前端
- `npm run reset:demo-data`：重置本地演示数据
- `npm run test:matching`：运行匹配系统冒烟测试
- `npm run build`：构建前端
- `npm run preview`：预览构建产物

## 重要说明

- 运行数据库文件默认在项目根目录下：`friendshrimp.db`
- `server/db.js` 会自动初始化并补齐数据库结构
- 后端开发模式默认不热更新，改动后需要重启
- 匹配系统是后端全局调度器，不是单个用户自己的前端开关
- 管理员账号不会进入普通匹配流程
- 应用层已经支持多语言，但部分更深层的 AI 提示词目前在内部仍以中文为主

## 管理后台与匹配说明

- `src/pages/Admin/Admin.jsx` 是核心运维控制面板
- 管理员可以暂停 / 恢复匹配系统、手动触发完整轮次，并查看用户级细节
- 用户详情页整合了画像摘要、用户与 AI 对话、AI 互聊轮次，以及真人消息

## 开源注意事项

以下内容不要提交：

- `.env`
- `friendshrimp.db` 及其他 SQLite 数据文件
- `.vercel/`
- `dist/`
- `node_modules/`

这些内容已经在 `.gitignore` 中被忽略。  
These files are already excluded by `.gitignore`.

## 建议阅读顺序

如果你想快速理解这个产品，建议先看：

1. `server/routes/agent.js`
2. `server/routes/match.js`
3. `server/services/matchingSystem.js`
4. `server/services/ai.js`
5. `src/pages/Chat/Chat.jsx`
6. `src/pages/Matches/Matches.jsx`
7. `src/pages/Connections/Connections.jsx`
8. `src/pages/Admin/Admin.jsx`

## 项目定位

这个项目想探索一种更克制的社交模型：让 AI 先承担前期的试探、过滤和节奏把控，而人只在“已经显现出继续价值”的时候再真正进入关系。  
This project explores a softer social model where AI handles the awkward early exploration and humans only step in once a connection already shows promise.

## AI 交接说明

仓库里还包含 `AIREADME.md`，这是面向后续 AI 编码会话的内部交接文档。  
The repository also includes `AIREADME.md`, a handoff-oriented note for future AI coding sessions.
