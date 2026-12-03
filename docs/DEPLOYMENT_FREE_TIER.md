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

## Verification status

The Neon Free project for SupportIQ has been created, and a read-only catalog check confirms the `vector` extension is available. Flyway migrations have not yet been run against it. Render services have not been created because Render account access and billing protections are not available in this session. A public deployment must not be claimed until the provider console confirms the backend is Free, no billable overage path is enabled, Flyway completes, the deployed health endpoint is healthy, and live signup/chat/handoff checks pass. The local `render.yaml` is not proof that a cloud service exists.
