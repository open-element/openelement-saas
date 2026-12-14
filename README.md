# openElement Workspace

[Visit Workspace](https://saas.openelement.org/) · [Open workspace](https://saas.openelement.org/demo/) · [Try local notes](https://saas.openelement.org/demo/notes.html)

A full-stack SaaS reference app built with openElement. The source includes
Supabase accounts, team permissions, private file storage, real-time notes
and Stripe payments. Cloudflare Workers handle background processing.

## Explore the framework

| Feature | Source | What to look for |
| --- | --- | --- |
| Server rendering (SSR) | [Notes route](./app/routes/notes.tsx) | A dynamic page loads the signed-in user’s notes for each request. |
| Interactive islands | [Live notes](./app/islands/notes-live.tsx) | The island reuses server-rendered rows and manages the live connection as it mounts and unmounts. |
| Server actions | [Workspaces route](./app/routes/workspaces.tsx) | HTML forms submit to named actions for creating and joining a workspace. |

## Open the local workspace

Open the [studio workspace](https://saas.openelement.org/demo/) and start
on **Overview**. Track project progress, assign team members and manage
files for client delivery. Add an image or PDF, leave feedback, upload a
revision, approve the final version and export the delivery checklist.

The workspace runs in your browser, separately from the full-stack app.
Files and review history stay in IndexedDB. Assignments send no invitations.
The demo has no cloud sync or checkout, and the backend has no review service.

The [notes editor](./public/demo/notes.html) lets you create, search and
delete notes. It saves them in local storage.

Both demos require JavaScript and run without accounts or API keys. Clearing
site data removes your work. Neither demo syncs across devices or transfers
data into the account-backed app.

## Run the app locally

Use Node.js 24.2+ and pnpm 12.8.1. The lockfile pins the published
openElement 1.0.0-alpha.19 packages.

```sh
pnpm install --frozen-lockfile
pnpm run build
OPEN_ELEMENT_HOST=localhost OPEN_ELEMENT_PORT=4173 pnpm run start
```

Open `http://localhost:4173/demo/` to open the workspace overview. Stop the server before
starting the account-backed app on the same port.

## Connect Supabase

Sign in to access personal notes with Realtime updates, create a workspace or
join one by invitation. PostgreSQL row-level security limits access to records.
Joining a workspace does not make your personal notes public.

Install the Supabase CLI and start Docker. From the repository root, run

```sh
supabase start
supabase migration up
supabase status
```

Create `.env` with the local Project URL and Publishable key from
`supabase status`. Older CLI versions label the public key `anon key`.
`SUPABASE_URL` and `SUPABASE_ANON_KEY` are enough for sign-in, Notes, and
Workspaces. See [`.env.example`](.env.example) for the other integrations.

The home page shows sign-in and account creation when both `SUPABASE_URL`
and `SUPABASE_ANON_KEY` are present **at build time**. Otherwise it links to
the local demo. Export both values in your shell before rebuilding, and keep
the same values in `.env` for the server.

```sh
pnpm run build
OPEN_ELEMENT_HOST=localhost OPEN_ELEMENT_PORT=4173 \
  pnpm run start:local
```

`start:local` loads `.env` and serves the built app. Open
`http://localhost:4173/login` and choose **Create account**. The default local
configuration takes you directly to Notes. If the app asks you to check your
email, open the local Mailpit inbox listed by `supabase status` and follow the
confirmation link in the same browser. Keep the app URL on `localhost` for
its configured Auth callback. Open **Workspaces** from Notes after signing in.

A workspace admin can generate a code in **Workspace invitations** and share
it with the intended recipient. Generation requires JavaScript because the
issuing response delivers the code once. The recipient pastes the code into
**Join a workspace** while signed in.

## Verify the app

Install Chromium with `pnpm exec playwright install chromium` before running
the browser checks. For a Node server bundle, run `pnpm run nitro:build` after
`pnpm run build`.

```sh
pnpm run saas:verify   # local typecheck, migration-manifest integrity gate and stubbed unit tests
pnpm run saas:workers  # local application and Workers builds + boundary check
pnpm run test:workspace-rls
pnpm run test:attachment-storage
pnpm run test:workspace-onboarding:browser
pnpm run test:notes-live:browser
```

Run these tasks from the app root after installation. The RLS proof
requires `initdb`, `pg_ctl`, and `psql` on PATH and verifies the workspace
migrations, including concurrent invitation redemption, in a disposable
Postgres cluster. The attachment Storage proof applies the full migration
chain in a disposable PostgreSQL catalog and verifies broker privileges,
reconciliation and rescanning of inherited attachments. Build the SaaS app
before running the Chromium proof. The proof starts its own loopback Auth
and Data API fixture and can run without Supabase CLI or Docker. It exercises
creation and joining with JavaScript disabled and checks code issuance and
its no-store responses. Use the
[staging checklist](STAGING-CHECKLIST.md) to record hosted provider evidence.

## Migrations

See [Connect Supabase](#connect-supabase) for the emulator migration
commands. The hosted migration procedure, credential boundary, and rollback
policy are in [the migration runbook](./docs/runbooks/supabase-migrations.md).

## Files and payments

Private uploads require a server-side service role key. The app reserves quota
before writing an object. Only the owner can download a file after a clean
scan. Scheduled cleanup reconciles interrupted uploads and deletes.

Stripe Checkout uses a server-managed price. Verified webhook events determine
payment status. A redirect from Checkout alone cannot mark an order paid.
See the [payment runbook](./docs/runbooks/payment-events.md) for delivery,
dead-letter queues and replay.

Use [`.env.example`](./.env.example) for the application settings. Keep the
service role key, Stripe secrets and scanner credentials in server-side
bindings. Never prefix them with `VITE_`. The public Supabase key appears on
the Notes page for Realtime subscriptions.

For attachment scanning, deploy the scanner Worker with a configured
provider. Without one, files remain unavailable. The MetaDefender Core
adapter reads `METADEFENDER_CORE_URL` and `METADEFENDER_API_KEY`.

For social sign-in, configure the provider in Supabase and set
`SUPABASE_OAUTH_GOOGLE_ENABLED` or `SUPABASE_OAUTH_GITHUB_ENABLED` to
`true`. Both options default to off.

## Static preview

Build without Supabase credentials, then prepare the static site and serve
it locally with Wrangler.

```sh
pnpm run build && node scripts/preview.ts
npx wrangler dev --config wrangler.preview.jsonc
```

This preview covers the landing page and both browser demos. Use the full app for
accounts, private cloud storage and payments.

## Workers deployment config

Set `APP_ORIGIN` to your public HTTPS origin before building for Workers.
Without it, the CORS allowlist only includes the local development server.

[`wrangler.jsonc`](wrangler.jsonc) stays provider-safe: it carries no Queue,
Cron or service binding, so a base deployment never depends on async resources
that have not been provisioned. The deployment binding list is generated from
that one base plus the scanner Worker's own config
([`scanner-wrangler.jsonc`](scanner-wrangler.jsonc), the service-binding
target) and from the queue names the application code exports in
[`lib/cloudflare-queues.ts`](lib/cloudflare-queues.ts):

```sh
pnpm run render:workers-config
```

The task writes the bounded Queue/DLQ/Cron overlay to
`.wrangler-async.generated.json`. That path is Git-ignored: it is
deployment input, never a tracked second configuration. The task prints the
provider queues the overlay references, and the guard test binds the list below
to the render task's provisioning list as an unordered set (adding, renaming or
dropping a queue here without the generator fails the test). From the app root,
create the queues and deploy the overlay after `pnpm run nitro:build-workers`
emits the entry it imports.

```sh
npx wrangler queues create openelement-attachment-scan
npx wrangler queues create openelement-attachment-scan-dlq
npx wrangler queues create openelement-attachment-scan-persistence-failures
npx wrangler queues create openelement-payment-events
npx wrangler queues create openelement-payment-events-dlq
npx wrangler queues create openelement-payment-events-persistence-failures
npx wrangler deploy --config .wrangler-async.generated.json
```

The render task and its guard test fail closed when either tracked config
grows its own Queue/Cron/service binding: the generated overlay is the single
async provisioning surface.

## Before production

Use the [staging checklist](./STAGING-CHECKLIST.md) to verify hosted Auth,
email confirmation, access controls, Realtime, Worker bindings, rate limits
and a real scan engine on your deployment. Local tests use fixtures and
disposable databases. Hosted verification remains open.
