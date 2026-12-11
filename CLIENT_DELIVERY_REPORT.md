# SupportIQ Client Delivery Report

**Updated:** 11 December 2026

**Repository:** [yme2096/SupportIQ](https://github.com/yme2096/SupportIQ)
**Latest GitHub `main`:** `0521872` — report formatting

**Latest deployed frontend:** `d534497`

**Latest deployed backend:** `d051636` — *Expose secure expiring agent invitation links*

## Delivery status

The simplified frontend is deployed, the client guide is ready, and the hosted company admin, invited agent, customer chat, embedded widget, document retrieval, and handoff workflows were exercised with synthetic accounts. The delivery is **partially verified**: the full database integration suite could not start in the local environment, and a Super Admin account was not available for a signed-in walkthrough.

## Live services and cost

| Service | Verified status | URL / plan |
|---|---|---|
| Frontend | Live Render Static Site | [supportiq-frontend-uu7f.onrender.com](https://supportiq-frontend-uu7f.onrender.com) |
| Backend | Live Render Free Web Service; health reports database `UP` | [supportiq-backend-uu7f.onrender.com](https://supportiq-backend-uu7f.onrender.com) |
| Database | Existing Neon project on `free_v3`; no database or branch was created or reset | Existing SupportIQ project |

**Confirmed hosting plan cost: ₹0/month** for the existing Render Free service and Neon Free project at the time checked. The application has free-tier sleep and quota limits; this is not an availability or backup guarantee. No paid resource, plan upgrade, or new cloud resource was provisioned.

## UI and client handover changes

- Reduced company navigation to **Overview, Inbox, Knowledge, Team, Settings**. Existing chat preview, commerce/refunds, analytics, subscription/usage, and account features remain under **More**.
- Replaced the crowded dashboard with real activity values, three primary actions, and a compact recent-conversation list. Missing values are shown as unavailable rather than fabricated.
- Simplified document statuses and metadata, styled the Knowledge page, and retained upload progress, search, preview, retry, and authorized removal.
- Added clearer server-waking and retry states and bounded requests for the frontend and website widget.
- Kept advanced AI configuration behind progressive disclosure. Settings still contains the company widget preview, company-specific installation snippet, support preferences, and advanced options.
- Added a secure hosted invitation-link path for company administrators when email delivery is unavailable. The link is single-use, expires after seven days, and is returned only by the authenticated company-admin invitation endpoint. Its token is stored hashed.
- Prepared [CLIENT_USER_GUIDE.md](CLIENT_USER_GUIDE.md) for non-technical workspace administrators.

### Conversation and knowledge fallback correction

The live browser check found that a paraphrased shipping question could retrieve the uploaded source but fail the deterministic sentence matcher. It compared “dispatch/shipping” literally against “ship” and required too much overlap, so the answer fell back to human escalation even though the source was relevant. Natural shipping-time questions now route to policy retrieval, and the offline matcher normalizes the tested shipping/dispatch phrasing before selecting a source sentence. The answer stays extractive and cited; this does not represent live Gemini generation.

## Verification results

| Check | Result | Evidence |
|---|---|---|
| Frontend automated tests | **Passed: 6/6** | `npm test -- --reporter=dot` |
| Production frontend build | **Passed** | `npm run build` completed with Vite |
| Widget JavaScript syntax | **Passed** | `node --check public/supportiq-widget.js` |
| Focused backend unit tests | **Passed: 22/22** | Customer intent (6), document ingestion (5), Gemini client (7), grounded answer (4) |
| Full backend database integration suite | **Blocked** | Earlier full run reported 35 cases, 0 assertion failures, and 9 errors while the integration Spring context attempted to set PostgreSQL timezone `Asia/Calcutta`. The database rejected that timezone during context startup, before those integration test methods ran. This was not counted as a passing full suite. The suite was not rerun against the customer database. |
| Live health | **Passed** | Backend health returned `database: UP`, `status: UP` |
| Company admin registration and login | **Passed** | New synthetic workspace registered, then signed in successfully |
| Company dashboard and navigation | **Passed** | Overview, Inbox, Knowledge, Team, Settings and secondary routes for preview, orders/refunds, analytics, subscription/usage and account rendered |
| Responsive dashboard and agent inbox | **Passed for checked viewports** | 1440 px desktop, 768 px tablet, and 390 px mobile; measured horizontal overflow was 0 px. Agent inbox reported live updates. |
| Knowledge upload and processing | **Passed** | A synthetic text policy uploaded in the QA workspace and reached `Ready`; stored content and its tenant-scoped chunk were confirmed with read-only database queries. |
| Hosted customer chat greeting | **Passed** | Guest sent “hi”; the response was conversational. Read-only database check found `BOT_ACTIVE` and **0 support tickets** for the tested greeting conversation. |
| Grounded knowledge answer | **Passed after fix** | “How long do orders take to ship?” returned “Orders ship within two business days” with `Sample-Shipping-Policy.txt` citation and no handoff. |
| Separate local website widget | **Passed** | The hosted widget loaded on a separate local test site, fetched company widget configuration (`200`), accepted a guest greeting (`200`), and displayed the company identity and welcome message. |
| Tenant-scoped retrieval check | **Passed for the tested pair** | A second synthetic company with no documents asked the same shipping question; it received the safe fallback with no citation and no content from the first company’s policy. |
| Human handoff and ticket creation | **Passed** | Explicit human request created exactly one ticket with reason `Customer requested a human agent` and status `WAITING_FOR_AGENT`. The separate greeting checks created none. |
| Agent invitation and sign-in | **Passed** | A synthetic company registered; its administrator created a seven-day invitation link; the intended synthetic agent accepted it and opened the Agent workspace. |
| Assignment, private note, agent reply, resolution | **Passed** | Agent inbox assigned the ticket, stored a private note and a customer-visible reply, and resolved the ticket. Database check showed one ticket, one private note, one agent reply, and resolved status. |
| Real-time customer-agent reply | **Passed** | Agent workspace showed `Live updates`; the customer page received the agent reply over the live connection. |
| Browser errors | **Passed for walkthroughs** | No uncaught page or console errors during the successful admin, agent, chat, and widget walkthroughs. New unauthenticated browser sessions made expected `401` refresh checks before sign-in. |
| Company-role access to Super Admin route | **Passed** | A company admin was redirected away from `/platform`. Actual Super Admin sign-in and dashboard remain untested without an authorized Super Admin test account. |
| Live order/refund transaction | **Untested** | Orders/refunds screens rendered. No refund was submitted or payment action attempted. The live refund integration remains demo-only. |

Synthetic QA workspaces, one synthetic document, conversations, one resolved handoff ticket, and test invitation records were added for this walkthrough and retained. No existing customer records, uploaded customer documents, local PostgreSQL volume, or existing tenant data were modified or deleted.

## Screenshots

Before screenshots show the prior deployed UI. After screenshots show the simplified deployed UI and tested workflows.

| Before | After |
|---|---|
| [Company dashboard](docs/client-delivery/screenshots/before-company-dashboard-desktop-20261211.png) | [Company dashboard, desktop](docs/client-delivery/screenshots/after-company-dashboard-desktop-20261211.png) |
| [Public landing page](docs/client-delivery/screenshots/before-deployed-desktop-20261211.png) | [Public landing page](docs/client-delivery/screenshots/after-landing-desktop-20261211.png) |
| [Company onboarding](docs/client-delivery/screenshots/before-onboarding-desktop-20261211.png) | [Knowledge workspace](docs/client-delivery/screenshots/after-knowledge-desktop-20261211.png) |

Additional after screenshots: [tablet dashboard](docs/client-delivery/screenshots/after-company-dashboard-tablet-20261211.png), [mobile dashboard](docs/client-delivery/screenshots/after-company-dashboard-mobile-20261211.png), [ready document](docs/client-delivery/screenshots/after-knowledge-ready-desktop-20261211.png), [customer chat](docs/client-delivery/screenshots/after-customer-chat-grounded-check-20261211.png), [embedded widget on a separate test website](docs/client-delivery/screenshots/after-widget-test-site-open-20261211.png), [invited agent overview](docs/client-delivery/screenshots/after-agent-dashboard-desktop-20261211.png), and [agent inbox](docs/client-delivery/screenshots/after-agent-workspace-desktop-20261211.png).

## Current limitations

- Gemini is not configured on the live service. The verified path used local deterministic embeddings, extractive grounded answers, safe fallback, and human handoff.
- Email delivery is not configured. Company admins can issue and privately share expiring invitation links instead.
- Render Free can sleep between requests. First access can be delayed while the backend wakes.
- External payment, refund settlement, and billing workflows are demonstrations; this walkthrough did not move money.
- Full backend integration tests remain blocked by the local PostgreSQL timezone incompatibility above. Super Admin access and real order/refund processing were not tested.

## Exact checks and commit references

- Backend focused tests: `mvn -q "-Dtest=CustomerIntentClassifierTest,DocumentIngestionTest,GeminiApiClientTest,GroundedAnswerServiceTest" test`
- Frontend checks: `npm test -- --reporter=dot`, `npm run build`, `node --check public/supportiq-widget.js`
- Source commits: `200a269` UI/loading simplification, `d534497` Knowledge styling, `7b39f95` natural grounded fallback, `d051636` secure agent invitation links.
- Frontend and backend deploys were manually triggered because the existing Render services have auto-deploy disabled. Both latest deploys reached `live`.
