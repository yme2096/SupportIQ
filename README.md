# SupportIQ

SupportIQ is a multi-tenant customer support SaaS portfolio project. It brings company knowledge, customer conversations, agent operations, order support, and subscription usage into one workspace. Businesses can add a support widget to their website, while customers can chat without creating a SupportIQ account.

## Live demo

- **Web app:** https://supportiq-frontend-uu7f.onrender.com
- **Backend health:** https://supportiq-backend-uu7f.onrender.com/api/v1/health
- **Website widget script:** https://supportiq-frontend-uu7f.onrender.com/supportiq-widget.js

The live configuration uses Render Free static hosting and one Render Free backend web service, with PostgreSQL on the existing Neon Free project. See [deployment verification](docs/DEPLOYMENT_FREE_TIER.md) for verified checks and free-tier limits.

## Features

- Company registration, onboarding, role-based access, agent invitations, and tenant-scoped data.
- Company-customized website widget and standalone support pages, with anonymous customer conversations and capability-scoped history.
- Knowledge uploads for PDF, DOCX, TXT, and Markdown; document processing, chunking, vector retrieval, citations, and safe handoff.
- Optional server-side Gemini generation and embeddings; local deterministic embeddings and extractive/fallback answers work without a Gemini key.
- Real-time customer and agent messaging, assignment, ticket status, internal notes, presence, notifications, and SLA settings.
- Company orders, tracking, refund review, subscription plans, usage limits, analytics, and a protected platform operator workspace.
- Docker Compose setup, PostgreSQL persistence, Flyway migrations, and an optional background worker.

## Technology

| Area | Technology |
|---|---|
| Frontend | React, Vite, JavaScript |
| Backend | Java 21, Spring Boot, Spring Security, REST, STOMP/WebSocket |
| Data | PostgreSQL 16, pgvector, Flyway, JDBC |
| AI | Google Gemini API (optional), tenant-scoped retrieval, deterministic local embeddings and fallback |
| Runtime | Docker, Docker Compose, Nginx |

## Architecture

```mermaid
flowchart LR
    Customer[Customer browser or website widget] -->|HTTPS / WebSocket| Web[React app and widget]
    Agent[Company Admin or Agent] -->|HTTPS / STOMP| Web
    Web --> API[Spring Boot API]
    API --> DB[(PostgreSQL and pgvector)]
    API --> AI[Optional Gemini API]
    Worker[Optional document worker] --> DB
    Worker --> AI
```

Staff requests are authorized using their account role and company scope. Public customer conversations use a company public identifier and a per-conversation capability token. Document chunks and conversations are stored with company ownership. Gemini credentials are read by the backend or worker and are never intended for the frontend.

## Local setup

### Requirements

- Docker Desktop with Docker Compose v2.
- Network access for the first image build and dependency downloads.
- Optional: Node.js 20+ to run frontend checks outside Docker.

### Start the application

Clone the repository, open a terminal in its root, and run:

```powershell
docker compose up -d --build postgres backend frontend
```

Check service health:

```powershell
docker compose ps
Invoke-RestMethod http://localhost:8080/api/v1/health
```

Open the frontend at [http://localhost:5173](http://localhost:5173). The API health endpoint is [http://localhost:8080/api/v1/health](http://localhost:8080/api/v1/health), and the OpenAPI interface is [http://localhost:8080/swagger-ui/index.html](http://localhost:8080/swagger-ui/index.html).

The database is stored in the named `supportiq_pgdata` Docker volume. Stop local services while preserving data with:

```powershell
docker compose stop backend frontend postgres worker
```

Do not use `docker compose down -v` if you want to keep the database volume.

### Environment configuration

Compose has development-only defaults and can start without a `.env` file. To customize settings, copy `.env.example` to `.env` and replace each `replace-with-*` value with a unique local value. For an already initialized database volume, keep `POSTGRES_PASSWORD` consistent with the password used when that volume was created; changing the environment value alone does not rotate the database password.

Gemini is optional. Set `GEMINI_API_KEY` in the ignored `.env` file to enable server-side Gemini answer generation and the default Gemini embedding key. You may set `GEMINI_EMBEDDING_API_KEY` separately. Never use a `VITE_` variable for these keys or add them to browser code. Without a key, the app uses deterministic local embeddings, extractive matching, safe fallback, and handoff behavior.

For local demo accounts, review `SEED_DEMO_ADMIN`, `DEMO_ADMIN_EMAIL`, and `DEMO_ADMIN_PASSWORD` in `.env.example` and set a private local password before sharing access. Local fallback values are for development only and must not be used for a hosted deployment.

### Optional document worker

By default, the backend processes document jobs. For the separate worker profile, set `AI_PROCESSING_DISPATCH_LOCALLY=false` in `.env`, then start it with:

```powershell
docker compose --profile dedicated-worker up -d --build worker
```

Do not enable both processors when a single worker is desired.

## Tests

Backend integration tests use the isolated `phase7_test` PostgreSQL schema:

```powershell
docker compose --profile test run --rm backend-tests
```

Frontend checks (Node.js 20+):

```powershell
Push-Location frontend
npm ci
npm test -- --run
npm run build
npm audit --audit-level=high
Pop-Location
```

The latest client-delivery checks passed 22 focused backend unit tests, 6 frontend tests, and the production frontend build. The hosted walkthrough verified the company admin and invited agent flows, public chat, knowledge retrieval, and live agent handoff. The full database integration suite is not currently green in this environment; see [CLIENT_DELIVERY_REPORT.md](CLIENT_DELIVERY_REPORT.md) for the exact failure and verification boundaries. Mocked Gemini tests do not prove live Gemini access. See [TEST_RESULTS.md](TEST_RESULTS.md) and [SECURITY_REVIEW.md](SECURITY_REVIEW.md) for broader verification scope.

## Project documentation

- [Architecture](ARCHITECTURE.md)
- [Local setup](LOCAL_SETUP_GUIDE.md) and [troubleshooting](LOCAL_TROUBLESHOOTING.md)
- [Environment variables](ENVIRONMENT_VARIABLES_REFERENCE.md)
- [Demo walkthrough](DEMO_GUIDE.md) and [interview guide](INTERVIEW_GUIDE.md)
- [Known limitations](KNOWN_LIMITATIONS.md)
- [Deployment preparation](DEPLOYMENT_GUIDE.md)
- [Zero-cost Render + Neon demonstration deployment](docs/DEPLOYMENT_FREE_TIER.md)
- [Client user guide](CLIENT_USER_GUIDE.md)
- [Client delivery report and screenshots](CLIENT_DELIVERY_REPORT.md)

## Current Limitations

- The Render backend sleeps after 15 minutes without traffic, so the first request after idle time can take about a minute. This is a portfolio demonstration on free tiers, not a production availability commitment.
- The existing Neon Free project stores uploaded source files, extracted text, embeddings, conversations, and application records in PostgreSQL. Storage and compute are limited by the Neon Free quota; this is not a backup or high-availability guarantee.
- Gemini credentials are not configured on the live deployment. It uses local deterministic embeddings and the safe extractive/fallback response path.
- Live billing and refunds are demo-only; no payment or refund money is transferred. Email delivery is not configured; company administrators can issue a single-use invitation link that expires after seven days.
- Gemini credentials are not configured, so company answers use local deterministic embeddings and extractive matching with safe fallback and handoff behavior.
- Super Admin dashboard access was not verified because no Super Admin test account was available. The backend integration suite also remains blocked in this environment by PostgreSQL rejecting the `Asia/Calcutta` timezone during test context startup.
- The service has not had an external penetration test or production operations review.
