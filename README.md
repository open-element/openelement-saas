# openElement Workspace

[Open the workspace](https://saas.openelement.org/demo/) · [Local notes](https://saas.openelement.org/demo/notes.html) · [中文](./README.zh.md)

openElement Workspace is a full-stack SaaS reference app built with [openElement](https://openelement.org/).
Try a cover review in the browser sandbox, then explore the server code for
authentication, live notes, workspace permissions and private uploads.

[![Workspace overview with project previews, delivery progress and recent reviews](./docs/workspace.png)](https://saas.openelement.org/demo/)

## Review a cover without an account

1. In **Overview**, open **Field studies** and select **Dunes cover**. Read the sample client’s comment, post feedback and choose **Request changes**.
2. Choose **Upload version** and select an image or PDF up to 25 MB. Submit it for review, then approve it. Switch versions to compare the feedback.
3. In [Team](https://saas.openelement.org/demo/#team), add a designer and assign the cover. Open it again from [Files](https://saas.openelement.org/demo/#files).
4. Choose **Export manifest** for a JSON record of versions, decisions and assignments. Download the artwork separately.

**The public preview is local to your browser.** The [studio](./public/demo/) uses plain JavaScript and IndexedDB. You play both reviewer and designer. Roles are labels and no invitations are sent. [Notes](./public/demo/notes.js) uses local storage. Clearing site data removes your work.

## Follow a request through openElement

The full-stack app has its own data model. Connecting Supabase enables accounts and workspaces. It does not sync the sandbox or provide a hosted design review service.

| Start here | What to follow |
| --- | --- |
| [Notes page](./app/routes/notes.tsx) → [live island](./app/islands/notes-live.tsx) | The server authenticates each request and renders personal notes. The island subscribes to Supabase Realtime and reconciles incoming rows. |
| [Workspaces](./app/routes/workspaces.tsx) → [invitation island](./app/islands/workspace-invitation.tsx) | HTML forms create and join workspaces through named actions. The island displays a single-use invitation code. |
| [Workspace records](./app/routes/workspace-records.tsx) → [migrations](./supabase/migrations/) | Follow the workspace query to PostgreSQL row-level security policies. |
| [Uploads](./app/routes/upload.tsx) → [Worker entry](./cloudflare-entry.ts) | Follow a private file from quota reservation to the scan queue and scheduled cleanup. |

## Run locally

Use Node.js 24.2+ and pnpm 12.8.1 from the repository root. The app uses published openElement 1.0.0-alpha.19 packages. No credentials are needed for the sandbox.

```sh
pnpm install --frozen-lockfile
pnpm run build
OPEN_ELEMENT_HOST=localhost OPEN_ELEMENT_PORT=4173 pnpm run start
```

Open [the local workspace](http://localhost:4173/demo/). Stop the server before reusing port 4173.

### Sign in with local Supabase

Start Docker and install the Supabase CLI. Run the following from the app root.

```sh
supabase start
supabase migration up
supabase status
```

Create a local `.env` with the project URL and publishable key from `supabase status`. Older CLI versions call this the anon key. These two settings enable sign-in, personal notes and workspaces.

```dotenv
SUPABASE_URL=<project URL>
SUPABASE_ANON_KEY=<publishable key>
```

The [home page](./app/routes/index.tsx) shows sign-in links when both settings are present at build time. Load them for the build and the server.

```sh
node --env-file=.env --run build
OPEN_ELEMENT_HOST=localhost OPEN_ELEMENT_PORT=4173 pnpm run start:local
```

Open [Sign in](http://localhost:4173/login) and choose **Create account**. Keep `localhost` for the Auth callback. If prompted, open Mailpit from `supabase status` and confirm in the same browser.

Create a workspace under **Workspaces**. Generate an invitation code with JavaScript enabled, then redeem it in another browser profile with a second account. Check that the member can access workspace records while personal notes stay private.

## Verify changes

Run the type check, migration manifest check and unit tests first.

```sh
pnpm run saas:verify
```

Browser tests use local fixtures and the built app. Run the PostgreSQL checks with `initdb`, `pg_ctl` and `psql` on your PATH. They create disposable clusters.

```sh
pnpm run build
pnpm exec playwright install chromium
pnpm run test:workspace-onboarding:browser
pnpm run test:notes-live:browser

pnpm run test:workspace-rls
pnpm run test:attachment-storage
```

## Deployment

Use the [staging checklist](./STAGING-CHECKLIST.md) to verify hosted Auth, email, access policies, real-time updates, scan results and Worker bindings. Local fixtures cannot verify live providers.

<details>
<summary>Static preview and Node server</summary>

For the public preview, build without Supabase settings. The [preview script](./scripts/preview.ts) copies the landing page and browser demos into `dist-preview`.
Run the [Chromium check](./scripts/workspace-preview.ts) against those files before serving them with Wrangler.

```sh
pnpm run build && node scripts/preview.ts
pnpm exec playwright install chromium
node scripts/workspace-preview.ts
npx wrangler dev --config wrangler.preview.jsonc
```

For the full Node server bundle, run `pnpm run build` followed by `pnpm run nitro:build`. Queue consumers and scheduled jobs use Workers.

</details>

<details>
<summary>Supabase, private attachments and Stripe</summary>

- Follow the [migration runbook](./docs/runbooks/supabase-migrations.md) and [environment template](./.env.example). Configure OAuth in Supabase and enable the corresponding Google or GitHub flag only if needed.
- Keep service role, Stripe and scanner secrets in server bindings. Never prefix these secrets with `VITE_`.
- Private uploads require `SUPABASE_SERVICE_ROLE_KEY`. Only the owner can download a file after a clean scan. Configure the scanner Worker with a provider or downloads remain blocked. The MetaDefender adapter uses `METADEFENDER_CORE_URL` and `METADEFENDER_API_KEY`.
- [Checkout](./app/routes/checkout.tsx) uses a server-managed price. Verified webhook events determine payment status. See the [payment runbook](./docs/runbooks/payment-events.md) for delivery failures and replay.

</details>

<details>
<summary>Cloudflare Workers, queues and scheduled jobs</summary>

Set `APP_ORIGIN` to your HTTPS origin before building. Provision the scanner Worker using [its configuration](./scanner-wrangler.jsonc). Generate the queue, service and Cron bindings from the [base config](./wrangler.jsonc) and [queue names](./lib/cloudflare-queues.ts).

```sh
pnpm run saas:workers
pnpm run render:workers-config
```

Create missing queues in the target account. Review `.wrangler-async.generated.json` and configure secrets before deploying. Regenerate this file when bindings change.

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
