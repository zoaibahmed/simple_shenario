# SHENERIO platform handover

Review date: 28 November 2026. Local development/sandbox implementation; public storefront compositions preserved. No Git push or deployment performed.

## Running applications

- Storefront: http://localhost:3000/
- Protected administration: http://localhost:3000/#/admin
- Customer account: http://localhost:3000/#/account
- Private customer contributions: http://localhost:3000/#/account/share
- API: http://localhost:4000/api/v1
- API health: http://localhost:4000/api/v1/health
- OpenAPI UI: http://localhost:4000/api/docs
- Machine-readable route documentation: `SHENERIO_API_OPENAPI.json` beside this report.

MongoDB Atlas database: **shenario**. The API runs on the locally installed Node 24 LTS runtime. The backend uses NestJS 12, TypeScript and Mongoose; it has no external commerce-platform integration.

## Private review access

A clearly identified local development owner was created for review. Its randomly generated credentials are in `D:/new-client/backend/.admin-review.env`, excluded from Git and restricted to the current Windows user. Credentials are intentionally absent from this report and terminal output. This is a development staff identity, not a customer or business statistic. Remove the review identity before public launch after establishing a permanent merchant owner.

For a separate clean installation, `backend/scripts/create-admin.cjs` accepts INITIAL_ADMIN_EMAIL and INITIAL_ADMIN_PASSWORD through the private environment, refuses public-role escalation and refuses replacement of an existing owner. Staff & permissions then manages authorised staff accounts. No default password exists.

## Subsystem status

| Subsystem | Classification | Implemented behaviour and evidence |
| --- | --- | --- |
| API foundation / MongoDB | Implemented and tested | Startup, health ping, OpenAPI paths and protected endpoints. |
| Registration, login, logout | Implemented and tested | Bcrypt passwords, opaque server-side sessions stored as hashes, expiry indexes, logout revocation, public role-injection rejection. |
| Profile, addresses and recovery | Working in development | Profile/address storage and password-reset token use/session invalidation passed API tests; account/recovery screens implemented. Reset emails await a provider. |
| Staff and permissions | Working in development | Owner-only staff creation/role changes, protected management APIs, role-filtered admin navigation, local bootstrap. Broader role-matrix hardening remains part of launch review. |
| Products and inventory | Implemented and tested | Mongoose product schema; names/SKUs/slugs/prices; draft/published/archived states; photo uploads; stock adjustments with history; server stock validation. Official prices remain 2600/3600 pence. No inventory quantities invented. |
| Bag and sandbox orders | Implemented and tested | Persistent guest capability cart, account linking, quantity changes, server totals, sandbox adapter, MongoDB order storage, atomic stock decrement, customer history and admin order listing. |
| Admin dashboard | Working in development | 18 main management views; responsive grouped navigation; product forms/tables; stock actions; order details and state controls; inboxes, moderation, campaigns, shipping, staff and audit views. Read/view checks passed on every main view; not every possible form combination received an end-to-end test. |
| Contact | Implemented and tested | Genuine form receipts and stored enquiries; admin inbox and resolution action. No delivered-email claim. |
| Newsletter | Implemented and tested | Consent records, unique subscribers, unsubscribe capability, staff list and CSV export implementation. Email distribution is not connected. |
| Customer Care | Working in development | Stored conversations and private conversation tokens, customer polling UI, staff replies, availability heartbeats. No simulated human replies in the connected service. |
| Customer media / comparisons | Working in development | Authenticated photo/MP4 upload to private GridFS, ownership checks and staff previews; draft submissions; consent/evidence/claims approval gates; approved-only homepage retrieval and public asset access. Unapproved-access safeguards tested. Genuine approved customer evidence still required. |
| Promotions / announcements | Working in development | Staff editing, campaign dates, approved/active publication, offer popup feed and announcement feed; server discount calculations. No fictional active campaign seeded. |
| Shipping | Working in development | Editable regions, integer-pence rates and free-delivery thresholds; server quote and checkout calculations. Standard rates, country policy and commercial terms require approval. Unconfigured shipping uses an explicitly labelled sandbox calculation. |
| Reports | Working in development | Actual database counts, low-stock/pending-content indicators and paid-revenue aggregation that excludes sandbox orders. No fictitious sales or charts. Advanced accounting reports are not implemented. |
| Payments / refunds / email delivery | Awaiting external configuration | Live payment processing, refunds and outbound email are disabled. Sandbox confirmation is never recorded as a real paid order. |
| Real content and commercial terms | Awaiting client approval | Stock, final product claims/INCI, delivery promises, offers, customer permissions and evidence. |
| Public deployment / production readiness | Not completed | No public deployment authorised. See limitations below. |

## Architecture and data

Authentication, users, commerce, support and management are separated into NestJS controllers/services. The frontend has a shared typed API helper and an API-backed cart context. The existing hash router adds account, password recovery, unsubscribe, contribution and protected admin views; editorial layouts remain intact.

Product and user schemas use Mongoose. Transactional cart/order/inventory and operational collections use MongoDB collection operations through the Mongoose connection, with service-level validation. The operational domains do not yet all have exhaustive DTO/schema coverage; this is a production-hardening limitation, not a claim of complete generated contracts.

Collections include users, sessions, password_resets, mail_outbox, products, carts, orders, inventory_events, enquiries, subscribers, conversations, staff_presence, promotions, announcements, shipping, reviews, media, comparisons, settings and audit_logs. Private customer files use the customer_uploads GridFS bucket. Indexes cover unique product identities/emails/cart capabilities, sessions and reset expiry, order idempotency and customer history. Product uploads are bounded and file-signature checked; customer submissions remain private until approved.

Money is represented in integer GBP pence. Pricing and delivery functions have boundary tests. Order placement and inventory changes use MongoDB transactions. Sandbox cancellation restores stock once; live cancellation/refund workflows remain disabled pending payment-provider integration.

## Test evidence

- Backend TypeScript build and configured ESLint passed.
- Frontend TypeScript, ESLint and production build passed. Existing Tailwind arbitrary-utility warnings remain; they do not fail the build.
- 21 existing storefront content/source tests passed.
- Four monetary-policy unit tests passed: rounding, discount bounds, invalid values and free-shipping threshold.
- API suites passed registration/login/profile/privacy, role denial, logout, product creation/publication, stock adjustments, contact persistence, newsletter/unsubscribe, private chat/staff replies, moderation safeguards, saved addresses, reset-token consumption and session invalidation.
- Concurrent checkout test: two attempts for the last item yielded one order and one rejection, without negative stock.
- Private GridFS test: owner preview worked; anonymous access and unapproved public access were denied.
- Browser journey: administrator creates a product; Shop/PDP discovers it; bag quantity is changed; customer signs in; sandbox order is placed; MongoDB stores the order and correct stock; customer history and admin order views show its reference. Synthetic test records are removed afterward.
- All 18 main admin views rendered without runtime errors. Responsive admin checks covered 1440, 1024, 768, 390 and 320px. Mobile tables deliberately scroll inside their panel.
- Keyboard-focus check passed. Automated axe check on the tested admin product view found no serious/critical findings; this is not a full WCAG certification.
- Dependency audits reported zero known vulnerabilities for frontend and backend at this review.
- Sample local product-list API timing: 10 requests, mean 114ms, p95 181ms. This is a local development observation, not a production load or frame-rate guarantee.

Admin captures are in `docs/implementation/admin-qa/`: all main views, plus product views at compact widths. The captures are genuine browser renders, including empty states where the database has no operational records.

## Limits and launch dependencies

- No live payments, refunds, courier API or outbound-email provider is configured. Password resets use a private expiring outbox until delivery is connected; no emails were claimed delivered.
- Permanent merchant ownership and approval of the admin experience are required. The review owner must not remain as a public-production account.
- The two official products are imported with zero stock. Merchant-entered genuine stock is required before ordering them.
- Sandbox orders consume stock atomically. Long-lived asynchronous payment holds/reservation expiry, universal multi-device cart merging and payment reconciliation are not completed.
- Shipping-country restrictions and tax/commercial rules need final merchant configuration/review before live checkout. Sandbox delivery defaults do not represent a free live delivery promise.
- Production media scanning, EXIF/privacy stripping, automatic video transcoding, backup/restore procedures, retention/abuse quotas and infrastructure hardening are not completed. GridFS access control is implemented; these operational controls are additional requirements.
- Reports provide real summaries; advanced financial/tax reporting and bulk business workflows are not completed.
- Some management screens share a generic records/forms pattern; more workflow-specific refinement, exhaustive staff-role tests and broader admin action-level audit coverage remain before production approval.
- No production load test, Lighthouse production profile, third-party penetration test, physical-mobile test or exhaustive manual accessibility audit was performed.
- Reviewed legal documents, authentic customer media/claims and approved shipping/promotion terms remain necessary. No fabricated testimonials or results were published.

## Run and verify later

The applications are running locally. For a later restart, use Node 24 LTS. From `D:/new-client/backend`, install dependencies, preserve the private `.env`, then run `npm run build` and `npm start`. The locally installed LTS executable is `D:/new-client/tmp/runtime/node_modules/node/bin/node.exe` and can run `dist/main.js` from the backend directory without replacing the system Node version.

From `D:/new-client/app`, run `npm run dev -- --port 3000`. API URLs are configured in the private frontend environment; only public API addresses belong there. Database secrets remain solely in the backend.

Repeatable checks: backend `npm run build`, `npm run lint`, `npm test`; frontend `npm run typecheck`, `npm run lint`, `npm run build`, `npm run test:content`, `npm run test:platform`. Browser tests require local Chrome and the API/storefront already running. `node app/scripts/admin-qa.mjs` captures admin views and runs responsive/accessibility checks.

## Exact source/configuration files created or modified

- `app/.env.example`
- `app/package-lock.json`
- `app/package.json`
- `app/scripts/admin-qa.mjs`
- `app/scripts/platform-e2e.mjs`
- `app/src/App.tsx`
- `app/src/components/AccountModal.tsx`
- `app/src/components/CartDrawer.tsx`
- `app/src/components/Header.tsx`
- `app/src/components/HomeBeforeAfter.tsx`
- `app/src/components/HomeCustomerExperiences.tsx`
- `app/src/components/LiveChatDialog.tsx`
- `app/src/components/Popups.tsx`
- `app/src/components/SearchOverlay.tsx`
- `app/src/components/SupportConversation.tsx`
- `app/src/context/CartContext.tsx`
- `app/src/lib/api.ts`
- `app/src/pages/Account.tsx`
- `app/src/pages/AccountAction.tsx`
- `app/src/pages/Admin.css`
- `app/src/pages/Admin.tsx`
- `app/src/pages/Checkout.tsx`
- `app/src/pages/ManagementPanel.tsx`
- `app/src/pages/Product.tsx`
- `app/src/pages/ShareExperience.tsx`
- `app/src/pages/Shop.tsx`
- `app/src/pages/StaffPanel.tsx`
- `backend/.env.example`
- `backend/.gitignore`
- `backend/.nvmrc`
- `backend/eslint.config.cjs`
- `backend/package-lock.json`
- `backend/package.json`
- `backend/scripts/create-admin.cjs`
- `backend/scripts/import-products.cjs`
- `backend/src/api-errors.filter.ts`
- `backend/src/app.module.ts`
- `backend/src/auth/auth.controller.ts`
- `backend/src/auth/auth.module.ts`
- `backend/src/auth/auth.service.ts`
- `backend/src/auth/dto/auth-login.dto.ts`
- `backend/src/auth/dto/auth-register.dto.ts`
- `backend/src/auth/jwt-auth.guard.ts`
- `backend/src/auth/jwt.strategy.ts`
- `backend/src/auth/recovery.controller.ts`
- `backend/src/auth/sessions.service.ts`
- `backend/src/auth/staff.controller.ts`
- `backend/src/commerce/checkout.controller.ts`
- `backend/src/commerce/commerce.controller.ts`
- `backend/src/commerce/commerce.module.ts`
- `backend/src/commerce/commerce.service.ts`
- `backend/src/commerce/customer-assets.controller.ts`
- `backend/src/commerce/management.controller.ts`
- `backend/src/commerce/payments.service.ts`
- `backend/src/commerce/pricing.ts`
- `backend/src/commerce/product.schema.ts`
- `backend/src/commerce/uploads.controller.ts`
- `backend/src/health.controller.ts`
- `backend/src/main.ts`
- `backend/src/support/support.controller.ts`
- `backend/src/users/schemas/user.schema.ts`
- `backend/src/users/users.controller.ts`
- `backend/src/users/users.module.ts`
- `backend/src/users/users.service.ts`
- `backend/test/auth.cjs`
- `backend/test/concurrency.cjs`
- `backend/test/media.cjs`
- `backend/test/pricing.test.cjs`
- `backend/test/products.cjs`
- `backend/test/support.cjs`

Private local configuration was also updated in backend/.env and app/.env.local. backend/.admin-review.env contains local review access. These files are intentionally excluded from Git and their values are not included here.
