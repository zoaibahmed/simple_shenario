# SHENERIO admin and account refinement

28 November 2026 · private branch `codex/admin-phase9`. No commit, push or deployment.

## Review and database

- Admin: http://localhost:3000/#/admin
- Customer account: http://localhost:3000/#/account
- Health: http://localhost:4000/api/v1/health
- API documentation: http://localhost:4000/api/docs

Atlas was initially unreachable, then recovered after the network-access change. The current review uses the existing Atlas database `shenario`; its saved configuration and merchant records were preserved. Existing review credentials remain in the ignored private backend review file and are not reproduced here.

Synthetic mutation tests used a disposable local replica set. Paid fixtures were clearly labelled QA and removed afterwards. Final admin captures use Atlas; account/checkout captures use synthetic QA accounts. No synthetic paid fixture was inserted into Atlas.

A source archive and prior genuine captures were preserved in `tmp/admin-phase9-checkpoint`. A fresh live baseline was unavailable during the initial outage; prior captures are not described as a new baseline audit.

## Interface delivered

The admin shell has grouped icon navigation, search, desktop collapse, mobile disclosure, breadcrumbs, staff identity, operational priorities, consistent controls and keyboard focus. Content/support roles receive a relevant workspace instead of a forbidden analytics screen.

| Area | Improvements |
| --- | --- |
| Dashboard | Defined KPIs, actual sales/order charts, useful empty states, operational links, quick actions and recorded activity |
| Analytics | 7/30/90-day and applied custom ranges, product sales, order status, customer/support/moderation summaries, CSV and restricted health |
| Products | Shared search, thumbnails, pricing/stock/publication columns and editing forms |
| Inventory | On-hand/reserved/available stock, reason and confirmation, recorded history; adjustment and audit share a transaction |
| Orders | Customer/date/payment/fulfilment columns, readable amounts, line items, notes/tracking and cancellation confirmation |
| Customers | Customer-specific columns, structured facts and saved addresses |
| Promotions / Shipping | GBP inputs converted to integer pence; existing commercial validation retained |
| Enquiries | Readable message details, resolve/reopen feedback and genuine resolution timestamps |
| Live chat | Conversation metadata, customer/staff bubbles, reply composer and clean sign-out/presence lifecycle |
| Newsletter | Consent/status presentation and permitted export; no implied email delivery |
| Reviews / Media / Before & After | Shared moderation layout with existing private previews and consent/evidence publication gates |
| Announcements / Settings | Consistent forms, publication controls and feedback |
| Staff / Audit logs | Shared operational styling, permission confirmation and meaningful audit columns |

Reusable elements include `AdminMetric`, `AdminEmpty`, chart/date controls, panels, priorities, activity, management tables/forms, record facts, chat bubbles and responsive table regions. Existing protected management/staff components remain in use.

The additional customer-page request is implemented: editorial sign-in/create-account composition; signed-in overview, orders, profile and saved addresses; considered checkout summary/contact layout; matching reset, unsubscribe and private-contribution forms. Existing photography/fonts are reused. Approved marketing-page source compositions were unchanged against the phase checkpoint.

## KPI definitions

- **Confirmed net sales:** non-sandbox, `paymentStatus=paid`; merchandise subtotal less discounts and verified refunds, excluding shipping. This is an order-created cohort, not a cash/refund-posting ledger.
- **Orders / AOV:** production orders; sandbox count separate. AOV is net merchandise divided by paid orders, unavailable when none exist.
- **Purchasing / repeat customers:** customers with paid orders / at least two paid orders in the period. Development-only registrations are excluded.
- **Product sales:** gross paid line-item values before order-level discounts/refunds, explicitly distinguished from net sales.
- **Newsletter growth:** currently subscribed records created within the period, not net acquisition or delivered campaigns.
- **Priorities:** current store-wide backlog, low stock, open enquiries, unread conversations and pending content; independent of the chart date filter.
- **Support / moderation timing:** actual staff replies, recorded resolutions and recorded review decisions. Missing timestamps are unavailable rather than zero. Moderation uses submission-created cohorts and the recorded latest decision.
- **Dates:** rolling 7/30/90-day windows; London daily grouping. Custom dates use inclusive London calendar boundaries. Invalid dates and ranges over 366 days are rejected; the 23-hour spring DST day was tested.

New protected routes: `GET /api/v1/admin/analytics`, `GET /api/v1/admin/telemetry`, `GET /api/v1/admin/inventory-history/:id`. Current route documentation is in the OpenAPI file beside this report.

## Telemetry and privacy

Commerce analytics is limited to owner/admin/store/order roles; technical health to owner/admin. Per-minute request aggregates retain method, route template, count, server errors and mean/maximum latency. Separate aggregates count 401/403 denials. Both use 30-day TTL indexes. They contain no bodies, query strings, customer messages, credentials, tokens or IP addresses. Structured 500-error logs contain operational metadata only.

Metrics are best effort and do not cover every proxy, pre-handler rate-limit, crash or infrastructure failure. Outbox counts describe stored states, not an active mail worker. Operational audit actor identifiers remain permission-controlled; dashboard activity omits actor personal data.

## Actual validation

| Check | Result |
| --- | --- |
| Backend TypeScript build / lint | Passed |
| Frontend TypeScript / lint / production build | Passed; existing ambiguous Tailwind utility warnings remain non-blocking |
| Source/content / pricing tests | 21 / 4 passed |
| Existing isolated API suites | Auth/revocation, product/stock, support/newsletter/reset, cancellation restoration, concurrent checkout and private GridFS media passed |
| Analytics | Net/refund calculation, sandbox exclusion, AOV, roles, invalid dates, London DST and privacy passed |
| Positive chart | Temporary isolated paid fixture produced expected GBP80 KPI/chart, then was removed |
| Admin browser mutations | Stock reason/history, draft promotion GBP conversion, enquiry resolution, real staff reply and restricted navigation passed |
| Shopping browser journey | Admin product → Shop/PDP → bag quantity → sign-in → sandbox order → MongoDB/stock → customer history/admin listing passed |
| Customer browser | Registration, login, profile/address save/removal, private contribution, logout and refresh passed |
| Atlas browser | All 18 admin views passed without runtime/console errors |
| Responsive | Admin: 1440/1280/1024/768/390/375px; isolated products also 320px. Account: 1440/768/390/320px. Checkout: 1440/390px. No page overflow in tested states |
| Accessibility | No serious/critical axe findings across all 18 admin views and tested account view; keyboard/reduced-motion checks passed. Not a manual WCAG certification |
| Date/export | Preset/custom dates and CSV download passed |
| Extra integrity | Concurrent stock/audit consistency and readable CORS-enabled authentication 429 passed |
| Final Atlas smoke | Homepage, Shop, serum PDP, account and checkout opened and scrolled at 390px without overflow or runtime/console errors; Atlas health confirmed connected with isolated-test mode disabled |

Testing found and corrected a chat sign-out race, mismatched accessible navigation names, monetary encoding and rate-limit CORS. A test interrupted by the database switch was not counted as passed; the account journey was subsequently rerun successfully against the isolated endpoint.

Seven sequential Atlas samples per endpoint: analytics median **614ms**, maximum **1121ms**; telemetry median **348ms**, maximum **685ms**. See `admin-qa/performance.json`. These small development samples are not load/P95/production claims. Admin remains lazy loaded, approximately 443kB / 123kB gzip. Physical-device, sustained-load and screen-reader certification were not performed.

## Captures

[Desktop](admin-qa/overview.png) · [Mobile](admin-qa/dashboard-mobile.png) · [Products](admin-qa/products.png) · [Inventory](admin-qa/inventory.png) · [Orders](admin-qa/orders.png) · [Customers](admin-qa/customers.png) · [Enquiries](admin-qa/contact-enquiries.png) · [Chat](admin-qa/live-chat.png) · [Media](admin-qa/customer-media.png) · [Analytics](admin-qa/reports.png)

[Sign-in](admin-qa/account-sign-in-desktop.png) · [Mobile account](admin-qa/account-overview-mobile.png) · [Addresses](admin-qa/account-addresses-desktop.png) · [Mobile checkout](admin-qa/checkout-390.png)

## Remaining limits

- Live payment/refund workflows and production email delivery await external configuration.
- Consent-based visitor tracking is disabled. Funnels, conversion/abandonment rates and acquisition channels are unavailable, not inferred from orders.
- Dedicated historical stockout reporting and migration of missing review/resolution timestamps are not implemented.
- Advanced promotion usage/per-product rules, unified customer commerce/support history, enquiry assignment and internal enquiry notes remain follow-up capabilities.
- Durable crash monitoring, alerting, percentiles and load-scale aggregation need an external observability stack.
- Authentic customer evidence/media and final shipping/promotion terms still require business approval. No unapproved result or live service was activated.
- Staff permission changes and content publication were tested on disposable records, not existing Atlas business records.

## Local startup

Use Node 24 LTS. In `D:/new-client/backend`, run `npm run build` then `npm start` with the existing private environment. In `D:/new-client/app`, run `npm run dev -- --port 3000`. Current review: frontend 3000, Atlas API 4000.

Synthetic browser scripts require a disposable local MongoDB URI and an API marked `QA_DATASET=true`; they refuse the Atlas review API. Account/shopping suites support an isolated `QA_API_URL` through browser request routing. Do not run mutation tests against merchant records.

## Exact phase files

Source changes relative to the preserved checkpoint:

- `app/src/lib/api.ts`
- `app/src/pages/Account.tsx`
- `app/src/pages/AccountAction.tsx`
- `app/src/pages/Admin.css`
- `app/src/pages/Admin.tsx`
- `app/src/pages/AdminDashboard.css`
- `app/src/pages/AdminDashboard.tsx`
- `app/src/pages/Checkout.tsx`
- `app/src/pages/CustomerAccount.css`
- `app/src/pages/ManagementPanel.tsx`
- `app/src/pages/ShareExperience.tsx`
- `backend/src/api-errors.filter.ts`
- `backend/src/app.module.ts`
- `backend/src/health.controller.ts`
- `backend/src/main.ts`
- `backend/src/auth/sessions.service.ts`
- `backend/src/commerce/analytics.controller.ts`
- `backend/src/commerce/commerce.controller.ts`
- `backend/src/commerce/commerce.module.ts`
- `backend/src/commerce/commerce.service.ts`
- `backend/src/commerce/management.controller.ts`
- `backend/src/commerce/telemetry.interceptor.ts`

Additional files: root `.gitignore`; `app/scripts/admin-qa.mjs`, `admin-workflow-qa.mjs`, `admin-accessibility-qa.mjs`, `atlas-admin-review.mjs`, `customer-account-qa.mjs`, `platform-e2e.mjs`, `qa-environment.mjs`, `public-smoke-qa.mjs`; `backend/test/analytics.cjs`, `stock-audit.cjs`; this report, current OpenAPI JSON, captures and performance JSON.

Earlier platform work was already uncommitted. It was preserved; this list does not attribute every existing repository change to this refinement phase.
