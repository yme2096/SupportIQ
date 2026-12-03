# Zero-cost demonstration deployment

This setup is intended for a small public demo. The root `render.yaml` defines only a Render Free static frontend and a Render Free Docker web service. It deliberately defines no Render database, background worker, persistent disk, paid instance, or paid trial. The backend uses Neon PostgreSQL and runs the document queue worker inside the web process.

## Provider limits checked for this configuration

- Render Free web services have 512 MB RAM, sleep after 15 minutes without inbound traffic, and can take about a minute to wake. Their local files are ephemeral. Free services and static sites use monthly included bandwidth and build minutes; if an account has a payment method, excess bandwidth can be billed. Without a payment method, Render suspends Free services after bandwidth is exhausted and pauses new builds after included build minutes are exhausted. Confirm the workspace billing state before deployment; do not add a payment method for this zero-cost deployment.
- Render grants 750 Free instance hours per workspace each month. Multiple free web services share the workspace allowance.
- Neon Free is listed at $0 and does not require a card. The current published limits are 100 CU-hours and 1 GB PostgreSQL storage per project (plus 5 GB network transfer). At the Free usage limits compute is suspended; storage growth beyond the included limit fails rather than automatically moving the project to a paid plan. Account-specific eligibility and current usage still need to be checked in the Neon console.
- Neon documents pgvector as a supported PostgreSQL extension. Flyway migration `V3__semantic_knowledge.sql` enables it in the database.

Provider references: [Render Free services and limits](https://render.com/docs/free), [Render billing FAQ](https://render.com/docs/faq), [Neon pricing and Free-plan limits](https://neon.com/pricing), [Neon pgvector](https://neon.com/docs/extensions/pgvector).

## Deployment prerequisites

1. Use a Render Hobby workspace with no payment method on file. The Render Free tier can bill for bandwidth overages when a payment method is present. Do not continue if the account cannot guarantee that Free-tier overages cannot be charged.
2. In Neon, create a project on the Free plan and select its pooled PostgreSQL connection string. Confirm it is still on Free and has remaining storage, compute, and transfer quota. The free plan does not require a card; do not attach billing or select a usage-based paid plan.
3. Set up `render.yaml` as a Blueprint. Check that the only two resources are the static frontend and backend web service, and that the backend plan is `free`. Do not add a Render database, worker, disk, paid workspace plan, or paid service.
4. Set `DATABASE_URL` for the backend to the Neon pooled PostgreSQL URL with TLS (`sslmode=require`). This is a secret entered in the Render Dashboard and must not be committed. The backend startup script translates Neon’s PostgreSQL URL to the pgJDBC URL.
5. Let the backend start once; Flyway applies migrations V1–V6 to the new Neon database. Verify migration status and `vector` extension before using the public app. This must be a new Neon project and must never point to the developer's local database.
6. Render supplies the frontend origin to the backend and the backend URL to the frontend through Blueprint references. Do not put database credentials or AI keys in Vite variables.
7. If Gemini is not configured, the app uses its existing local hash embeddings and extractive/fallback response path. No Gemini account or paid AI gateway is part of this configuration.

## Free-instance tuning and persistence

The Blueprint caps Java heap at 288 MB, metaspace at 112 MB, direct memory at 16 MB, and active processors at one. Tomcat is limited to 20 request threads. HikariCP is limited to three connections with zero idle minimum and no keepalive traffic. Document processing runs in-process with one processing thread, a queue of four, and one durable database queue item per worker poll. This avoids a separately billed worker and avoids synthetic requests to keep the service awake.

Uploads are stored as PostgreSQL `BYTEA` values together with extracted text and vector chunks, so they do not rely on Render's ephemeral filesystem. This is durable only within the Neon project and its Free quota; it is not a backup or high-availability guarantee. Neon Free currently includes 1 GB PostgreSQL storage, so uploaded files and application records must stay within that cap. A sleeping Render service can make the first chat/API request take about a minute. Realtime messaging is unavailable while the backend is asleep and resumes after wake-up.

## Verified live deployment (2026-12-03)

The existing Blueprint is deployed; no duplicate Blueprint, paid resource, Render database, separate worker, persistent disk, or paid AI service was created.

| Component | Live result |
|---|---|
| Frontend | [https://supportiq-frontend-uu7f.onrender.com](https://supportiq-frontend-uu7f.onrender.com) — HTTP 200 |
| Hosted chat route | /chat/demo returns the React application shell with HTTP 200 |
| Widget asset | /supportiq-widget.js — HTTP 200 (21,720 bytes observed) |
| Backend | [https://supportiq-backend-uu7f.onrender.com](https://supportiq-backend-uu7f.onrender.com) — Render Free Docker web service, Singapore |
| Health | [https://supportiq-backend-uu7f.onrender.com/api/v1/health](https://supportiq-backend-uu7f.onrender.com/api/v1/health) — status UP, database UP |
| Source | [GitHub main](https://github.com/yme2096/SupportIQ), live commit 5acd51d520322229280f29c512bb926a0f67c066 |
| Database | Existing Neon project supportiq-demo, organization plan verified free, PostgreSQL 16, 0.25 CU fixed compute, 1 GB project storage limit |
| Migrations | Flyway V1–V6 all recorded successful; vector extension is installed |
| AI | Live status reports LOCAL_FALLBACK, Gemini answer key absent, local hash embeddings available |

The Java process was configured with a 288 MB heap cap, 112 MB metaspace, 16 MB direct-memory cap, one active processor, and a three-connection JDBC pool. Render's latest metric samples observed about 306.7 MB process memory and roughly 0.01 CPU units, below the Free service's 512 MB memory limit at the time of sampling. The document processor is in-process and bounded to one processing thread; it does not use a separate paid worker or keep-alive traffic.

### Live checks that passed

- Public frontend, hosted chat application route, widget JavaScript, HTTPS backend health, database connectivity, and frontend-origin CORS preflight.
- Isolated company registration and login, JWT identity, company profile, public widget configuration, plans, subscription/usage, and analytics API reads.
- Anonymous widget conversation, human handoff, customer capability-token message retrieval, and tenant isolation: Company B could not access Company A's customer messages or agent conversation messages.
- A live STOMP/WebSocket customer connection and authenticated staff connection; a staff reply was received on the customer's subscribed conversation topic.
- Agent workspace queue API, an internal note, and ticket resolution using an isolated test tenant. These staff APIs also permit company administrators.
- Synthetic order creation and secure customer order verification/tracking; a demo-provider refund request reached UNDER_REVIEW. No payment or refund was sent.
- A demo billing checkout with a simulated failed result; no paid checkout or real charge was made.
- Live AI status confirmed Gemini is absent and the safe local fallback is active.
- Earlier live knowledge-base run: isolated document upload was accepted, reached READY with one chunk, and a matching customer question returned a cited grounded answer. An unsupported question used fallback/handoff without a citation.
- Company admin access to /api/platform/dashboard was denied with HTTP 403.

### Blocked or untested live checks

- **Signed-in visual browser and mobile walkthrough — blocked:** the computer-use browser helper failed to start because its working directory was invalid. API checks and HTTP route checks were used instead; they do not verify rendered screens, browser-console output, or mobile appearance.
- **A real AGENT-role login and invitation acceptance — blocked by email setup:** the invitation API created an isolated test invite but returned no shareable token/link because email delivery and local link exposure are disabled. Company-admin access to the agent workspace endpoints and real staff WebSocket auth passed; that does not prove an AGENT-role account can sign in.
- **Super Admin dashboard — untested:** no live Super Admin test account is configured. The company-admin denial check passed; an authorized platform-admin view was not attempted or provisioned.
- **Live Gemini generation and embeddings — unavailable:** no Gemini key is configured, so only the local hash embedding and safe fallback path were tested.
- **External payment, email/SMS delivery, Render production plan, and paid add-ons — not configured or tested.**

### Cost and free-tier verification

The applied Render resources are both configured Free: one static site and one backend web service. Neon organization org-silent-truth-11911509 was independently verified on the Free plan. No paid resource, trial, or AI provider was provisioned, and no card information was entered during this task. The account snapshot supplied by the user reports no card on file. No automatic keep-alive was used.

The Render account billing snapshot supplied in the deployment request stated no card on file and $0.00 current charges, with 0/750 instance hours, 0/5 GB bandwidth, 0/500 build pipeline minutes, and 5/25 services before this deployment. The Render connector does not expose billing-method or invoice details, so those account-specific values and current charges could not be independently re-read here. The verified service plans are Free; the base monthly hosting cost for these resources is **₹0 / $0** while remaining within included allocations.

Keep a payment method off the Render account to preserve the strict no-charge constraint: Render documents that Free web services share workspace hours and included bandwidth/build quotas, and excess bandwidth can become billable if billing is enabled. Neon Free currently includes 100 CU-hours and 1 GB storage per project. The SupportIQ compute is fixed at 0.25 CU and auto-suspends while idle; requests wake the backend/database and may be slow after idle. Free tiers may suspend or limit service when included quotas are exhausted.

Provider limits can change. Recheck the account billing state and official limits before future deployments or connecting any payment method:
[Render Free service limits](https://render.com/docs/free), [Render billing FAQ](https://render.com/docs/faq), [Neon pricing](https://neon.com/pricing), [Neon pgvector](https://neon.com/docs/extensions/pgvector).

### Test data and preservation

Live verification created synthetic QA companies, conversations, a knowledge document, orders, a demo refund request, and a pending agent invitation in isolated tenants. These test records were retained. No pre-existing local PostgreSQL volume or pre-existing Neon customer record was reset or deleted.

### Data persistence

Uploaded source files are stored by the application as PostgreSQL BYTEA, with extracted text and chunks in the same Neon database. They do not depend on the Render web service's ephemeral filesystem. This persists only as long as the Neon project remains active and within its 1 GB Free storage allowance; it is not an independent backup. No local PostgreSQL volume or data was touched by deployment.
