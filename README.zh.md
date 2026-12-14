# openElement Workspace

[打开工作台](https://saas.openelement.org/demo/) · [本地笔记](https://saas.openelement.org/demo/notes.html) · [English](./README.md)

openElement Workspace 是用 [openElement](https://openelement.org/) 构建的全栈 SaaS 参考应用。
先在浏览器沙盒里体验封面审稿，再阅读源码，了解身份验证、实时笔记、工作区权限和私有附件的实现。

[![工作台总览，展示项目预览、交付进度和最近的审阅记录](./docs/workspace.png)](https://saas.openelement.org/demo/)

## 无需账号，体验一次审稿

1. 在 **Overview** 打开 **Field studies**，选择 **Dunes cover**。阅读示例客户的意见，写下反馈，点击 **Request changes** 要求修订。
2. 点击 **Upload version**，选择不超过 25 MB 的图片或 PDF，提交审阅并批准。切换版本即可对照不同稿件的反馈。
3. 到 [Team](https://saas.openelement.org/demo/#team) 添加设计师并分配封面任务，再从 [Files](https://saas.openelement.org/demo/#files) 打开这份稿件。
4. 点击 **Export manifest** 导出 JSON 清单，查看每一版的审阅记录和当前分工。原稿需单独下载。

**公开演示的数据仅保存在当前浏览器中。** [工作台](./public/demo/) 使用原生 JavaScript 和 IndexedDB。你可以同时扮演设计师和审稿人。成员角色仅作标记，不发送邀请。[笔记](./public/demo/notes.js) 使用本地存储。清除站点数据会删除这些内容。

## 沿着请求阅读 openElement 源码

全栈应用有独立的数据模型。接入 Supabase 后可使用账号和工作区功能。沙盒数据不会同步到后端，源码也未提供云端设计审稿服务。

| 从哪里读起 | 关注什么 |
| --- | --- |
| [笔记页](./app/routes/notes.tsx) → [实时更新岛](./app/islands/notes-live.tsx) | 服务端逐次验证请求并渲染个人笔记。客户端交互岛订阅 Supabase Realtime，将新记录合入列表。 |
| [工作区](./app/routes/workspaces.tsx) → [邀请组件](./app/islands/workspace-invitation.tsx) | 创建和加入工作区的 HTML 表单调用具名服务端操作，邀请组件显示一次性邀请码。 |
| [工作区记录](./app/routes/workspace-records.tsx) → [数据库迁移](./supabase/migrations/) | 从工作区查询追踪到 PostgreSQL 行级安全策略。 |
| [上传页](./app/routes/upload.tsx) → [Worker 入口](./cloudflare-entry.ts) | 跟踪私有附件从预留额度、进入扫描队列到定时清理的流程。 |

## 本地运行

在仓库根目录使用 Node.js 24.2+ 和 pnpm 12.8.1。应用依赖已发布的 openElement 1.0.0-alpha.19 包。运行沙盒无需凭据。

```sh
pnpm install --frozen-lockfile
pnpm run build
OPEN_ELEMENT_HOST=localhost OPEN_ELEMENT_PORT=4173 pnpm run start
```

打开[本地工作台](http://localhost:4173/demo/)。再次使用 4173 端口前，请先停止服务。

### 用本地 Supabase 登录

启动 Docker 并安装 Supabase CLI。在应用根目录执行以下命令。

```sh
supabase start
supabase migration up
supabase status
```

新建本地 `.env`，填入 `supabase status` 显示的项目地址和可公开密钥。旧版 CLI 将该密钥称为 anon key。登录、个人笔记和工作区只需这两项配置。

```dotenv
SUPABASE_URL=<project URL>
SUPABASE_ANON_KEY=<publishable key>
```

[首页](./app/routes/index.tsx) 在构建时检测到这两个变量才会显示登录入口。构建和启动服务都需要加载它们。

```sh
node --env-file=.env --run build
OPEN_ELEMENT_HOST=localhost OPEN_ELEMENT_PORT=4173 pnpm run start:local
```

打开[登录页](http://localhost:4173/login)，点击 **Create account**。使用 `localhost` 以匹配登录回调地址。若需要邮箱确认，请在同一浏览器中打开 `supabase status` 列出的 Mailpit 并点击确认链接。

在 **Workspaces** 创建工作区。启用 JavaScript 后生成邀请码，用另一个浏览器配置文件登录第二个账号并兑换。检查成员能否访问工作区记录，同时确认个人笔记仍为私有。

## 验证改动

先运行类型检查、迁移清单校验和单元测试。

```sh
pnpm run saas:verify
```

浏览器测试使用本地模拟服务和构建后的应用。运行 PostgreSQL 检查前，确保 PATH 中有 `initdb`、`pg_ctl` 和 `psql`。测试自行创建临时数据库集群。

```sh
pnpm run build
pnpm exec playwright install chromium
pnpm run test:workspace-onboarding:browser
pnpm run test:notes-live:browser

pnpm run test:workspace-rls
pnpm run test:attachment-storage
```

## 部署

按照[预发布检查清单](./STAGING-CHECKLIST.md) 验证托管环境的登录、邮件、访问策略、实时更新、扫描结果和 Worker 绑定。本地模拟服务无法验证线上提供商的实际行为。

<details>
<summary>静态预览与 Node 服务</summary>

准备公开预览时，请在未配置 Supabase 的环境中构建。[预览脚本](./scripts/preview.ts) 将首页和浏览器演示复制到 `dist-preview`。
先用 [Chromium 验收脚本](./scripts/workspace-preview.ts) 检查生成的文件，再启动 Wrangler。

```sh
pnpm run build && node scripts/preview.ts
pnpm exec playwright install chromium
node scripts/workspace-preview.ts
npx wrangler dev --config wrangler.preview.jsonc
```

若需完整的 Node 服务包，依次运行 `pnpm run build` 和 `pnpm run nitro:build`。队列消费者和定时任务运行在 Workers 上。

</details>

<details>
<summary>Supabase、私有附件和 Stripe</summary>

- 参考[迁移手册](./docs/runbooks/supabase-migrations.md)和[环境变量模板](./.env.example)。如需第三方登录，请在 Supabase 配置提供商并打开对应的 Google 或 GitHub 开关。
- 服务角色、Stripe 和扫描服务的密钥只放在服务端绑定中。切勿给这些密钥加上 `VITE_` 前缀。
- 上传私有文件需要 `SUPABASE_SERVICE_ROLE_KEY`。扫描通过后仅所有者可以下载。扫描 Worker 未配置提供商时，下载会一直被阻止。MetaDefender 适配器读取 `METADEFENDER_CORE_URL` 和 `METADEFENDER_API_KEY`。
- [结账页](./app/routes/checkout.tsx) 使用服务端管理的价格。支付状态由通过验签的 Webhook 事件决定。失败处理和重放步骤见[支付手册](./docs/runbooks/payment-events.md)。

</details>

<details>
<summary>Cloudflare Workers、队列和定时任务</summary>

构建前将 `APP_ORIGIN` 设为你的 HTTPS 站点地址。按[扫描服务配置](./scanner-wrangler.jsonc) 部署扫描 Worker。使用[基础配置](./wrangler.jsonc)和[队列名称](./lib/cloudflare-queues.ts) 生成队列、服务和定时任务绑定。

```sh
pnpm run saas:workers
pnpm run render:workers-config
```

在目标账号中创建缺少的队列。部署前检查 `.wrangler-async.generated.json` 并配置密钥。绑定发生变化时重新生成此文件。

```sh
npx wrangler queues create openelement-attachment-scan
npx wrangler queues create openelement-attachment-scan-dlq
npx wrangler queues create openelement-attachment-scan-persistence-failures
npx wrangler queues create openelement-payment-events
npx wrangler queues create openelement-payment-events-dlq
npx wrangler queues create openelement-payment-events-persistence-failures
npx wrangler deploy --config .wrangler-async.generated.json
```

</details>
