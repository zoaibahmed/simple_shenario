# SHENERIO Phase 10 â€” Admin and checkout handover

29 November 2026. Private development branch: `codex/phase10-admin-checkout`. No commit, push or deployment. Earlier uncommitted platform work was preserved. A source checkpoint without environment files or credentials is saved in `tmp/phase10-checkpoint`.

## Review locally

- Admin: http://localhost:3000/#/admin
- Checkout: http://localhost:3000/#/checkout
- Backend health: http://localhost:4000/api/v1/health
- API documentation: http://localhost:4000/api/docs

The main review uses the existing Atlas database `shenario`. The updated backend is running with the saved configuration. Health, administrator sign-in, Orders, Analytics, checkout settings and product reads were verified. Existing merchant inventory, pricing and commercial configuration were not changed. Both approved products still have zero stock; genuine inventory must be entered before they become available. Administrator and super-administrator sign-in remains password-only. Customers and other staff retain email verification.

Synthetic mutation tests ran against an isolated local replica set and API on port 4001. Test orders and photographs were not inserted into Atlas. Captures show clearly labelled development fixtures, including product-image moderation examples that are not customer evidence.

## What changed

| Workspace | Delivered changes |
| --- | --- |
| Orders | Dedicated management workspace, four actual count cards, status tabs, global search, date/payment/fulfilment/method/environment filters, sorting and server pagination. Distinct loading, error/retry, empty and filtered-empty states; no zero-record pager. |
| Order details | Responsive drawer with purchased-item snapshots, GBP totals including COD fees, customer/address, recorded timeline, private staff notes, tracking, permitted fulfilment actions, cancellation confirmation and sandbox COD reconciliation. |
| Dashboard | Six defined KPIs, sales/order-volume views, product performance and order distribution, operational priorities, quick actions and genuine recorded activity. Missing paid data produces a useful empty state. |
| Products | Server search by name/SKU, sorting, thumbnails, publication badges, real pagination and grouped information/media/pricing/publication editing sections. Existing creation, editing and upload workflows retained. |
| Inventory | Readable stock table, adjustment reason, accessible confirmation, busy feedback and recorded history. Existing stock/audit transaction and concurrency protection retained. |
| Customers | Customer-specific table and readable details/addresses, server search and appropriate record states. |
| Promotions / Shipping | Purpose-specific columns, GBP form inputs, draft editing and publishing confirmation. Commercial validation retained. |
| Enquiries | Clear inbox, structured details/message, resolution/reopening and persistence feedback. |
| Live chat | Conversation rail, selected message history, staff reply composer, unread context and live persistence. Search remains consistent during polling; presence and sign-out cleanup retained. |
| Newsletter | Consent/subscription columns, server filtering, useful empty states and permitted CSV export. No implied campaign delivery. |
| Reviews / Media / Before & After | Visual moderation cards, secure private asset previews, side-by-side comparisons, consent/evidence context and editable approval/rejection states. Publication safeguards remain enforced by the backend. |
| Announcements / Preferences | Consistent management forms, status labels, loading/empty feedback and explicit publication confirmation. |
| Staff / Audit | Readable role controls and account creation, confirmed permission changes, genuine audit records and role-based navigation. |
| Checkout settings | Dedicated payment capabilities and configurable sandbox COD countries, minimum/maximum net merchandise value and fee. COD is disabled by default. |

The shared shell now has a consistent hierarchy, grouped navigation, desktop collapse, mobile disclosure, breadcrumbs, staff context, coherent tables/forms and restrained status colours. Navigation preserves the active workspace on refresh and focuses its heading. Wide tables scroll within their own region without overflowing the page.

Reusable components: `StatusBadge`, `AdminEmptyState`, `AdminSkeleton`, `AdminNotice`, `AdminPagination`, `AdminMedia`, `useAdminConfirm`, GBP/date formatters, existing `AdminMetric`/`AdminEmpty`, dashboard panels, charts and date controls. Dialogs restore focus and support Escape. Reduced-motion rules remain in place. No dependencies were added for this phase.

## Checkout and payment behaviour

The checkout uses the approved ivory/editorial design with structured contact and delivery information, saved addresses, delivery selection, payment choice and an authoritative order summary. It adapts to mobile with a readable summary and full-width critical inputs. Inline Customer Care replaces the floating launcher only on checkout so it cannot obscure totals or the order button.

- Card mode explains the unavailable provider and contains **no card-number, expiry or security-code fields**. Explicit development tests use non-sensitive success/decline tokens only.
- COD mode removes card test controls and their validation. Eligibility, country, minimum/maximum values and fees are checked again by the server.
- All shipping, discounts, fees and totals are calculated by the backend. Changed totals are rejected before acceptance. Invalid raw card-related fields are rejected.
- Order creation and inventory deduction share a MongoDB transaction. Duplicate simultaneous submissions resolve to one order; cancellation restores stock once.
- Sandbox COD orders are persisted as pending/unpaid. Test collection is labelled `sandbox_collected`, never `paid` or confirmed revenue. Fulfilment and reconciliation have separate controls.
- Order confirmation appears only after backend acceptance. Customer history excludes internal staff notes, idempotency metadata and internal collection records.
- Live card, live COD collection and processor refunds remain unavailable. The hosted-provider interface is an integration boundary, not a connected payment gateway.

## Metrics and analytics

- Confirmed net sales: non-sandbox paid merchandise subtotal, less discounts and verified refunds, excluding delivery. The report follows order-created cohorts, not a settlement ledger.
- Orders: actual production orders in the selected period. Sandbox order count is separate. Order-volume charts now include production orders independently of paid-sales charts.
- AOV: confirmed net merchandise sales divided by paid orders; unavailable when no paid orders exist.
- Purchasing customers: customers with confirmed paid orders. Repeat purchasers require at least two such orders in the period.
- Fulfilment and low-stock KPIs: current production backlog and published products below the configured threshold. Operational priorities are current store-wide values, independent of the chart period.
- Product performance: paid line-item merchandise before order-level adjustments; its definition is displayed separately from net sales.
- Preset periods are 7/30/90 days; custom boundaries and daily grouping use Europe/London. Invalid ranges and the spring DST boundary were tested.
- Existing support/moderation timing uses recorded events; missing observations remain unavailable. Existing restricted technical telemetry retains request counts, errors, mean/maximum latency, database state, access denials and stored outbox states. Retention remains 30 days for request/security aggregates.

Visitor funnel/conversion/abandonment measurement remains unavailable because consent-controlled visitor tracking is not configured. Telemetry does not claim full infrastructure coverage, percentile latency or an active background mail worker.

## Executed validation

| Check | Final result |
| --- | --- |
| Frontend TypeScript, ESLint and production build | Passed |
| Backend TypeScript build and ESLint | Passed |
| Frontend content/access/checkout validation | 28 tests passed |
| Backend pricing | 4 tests passed |
| Backend API suites | Authentication/revocation, product/stock, support/newsletter/recovery, cancellation, concurrent checkout and private GridFS media passed |
| OTP / administrator login / password recovery | All three dedicated security suites passed; administrator OTP exemption and customer/staff OTP preservation verified |
| Phase 10 checkout API | COD disabled/eligible/ineligible countries, below-minimum/above-maximum values, fees, discounts, delivery, stale-total/raw-field rejection, duplicate submission, unpaid persistence, collection, fulfilment, private notes, decline rollback and concurrent cancellation passed |
| Analytics | Net/refund calculations, AOV, sandbox exclusion, roles, invalid dates, London DST, telemetry privacy and actual positive-chart rendering passed using temporary isolated fixtures |
| Canonical browser shopping journey | Guest bag, customer registration/OTP/refresh, saved address, sandbox checkout, MongoDB persistence, history, administrator product/inventory workflow, matching order, role restrictions and logout passed |
| Phase 10 browser workflows | Orders empty/filter/error recovery; admin COD configuration; quantity changes; disabled card collection; decline rollback; repeated Card/COD switching; server totals; unpaid COD order/stock/history; order notes/fulfilment; promotion create/edit/search; enquiry resolution; staff creation/role change; support reply; moderation rejection; period filters passed |
| Responsive admin | Every one of 18 screens checked at 1440, 1280, 1024, 768, 390 and 375px: 108 layout checks, no horizontal page overflow or unexpected alerts |
| Responsive checkout | All six widths passed; mobile help drawer and keyboard focus restoration passed |
| Accessibility | Zero reported WCAG A/AA axe violations in 22 page/checkout states plus order drawer and inventory confirmation. Keyboard trap/Escape/return-focus, mobile navigation heading focus and reduced-motion drawer checks passed |
| Main Atlas review | Connected health, password-only admin login, new Orders/Analytics/settings routes and approved product reads passed |
| Storefront regression | Homepage, Shop, serum PDP, account and checkout mobile navigation/scroll smoke passed with no unexpected console/runtime errors |

There are no remaining test failures. Existing non-blocking Tailwind ambiguous-utility warnings remain in the storefront build. These are automated development checks, not a manual WCAG certification, physical iOS/Android test, penetration test or sustained-load assessment.

QA found and corrected double filtering, chat polling losing search, stale success feedback, same-country checkout selection clearing its quote, native URL validation rejecting allowed local media paths, contrast issues, checkout width/launcher overlap and dialog focus handling. The affected checks were rerun. The temporary test database was moved to the project drive after the system temporary drive ran out of space; the final suites completed successfully.

Performance observations: isolated five-request samples are recorded in `phase10/after/final-interactions.json`. A separate single Atlas-backed read measured Orders at 532ms, Analytics at 729ms, checkout settings at 222ms and products at 111ms. These small development samples are not production capacity or frame-rate benchmarks. Admin remains lazy loaded; the final admin bundle is approximately 473kB / 132kB gzip.

## Genuine browser captures and machine-readable results

All after captures use isolated development data, not merchant results.

- [Dashboard desktop](phase10/after/dashboard-1440.png) Â· [Dashboard mobile](phase10/after/dashboard-390.png)
- [Orders empty](phase10/after/orders-empty-1440.png) Â· [Orders with sandbox order](phase10/after/orders-development-1440.png) Â· [Order details](phase10/after/order-details-1440.png) Â· [Mobile orders](phase10/after/orders-390.png)
- [Products](phase10/after/products-1440.png) Â· [Inventory](phase10/after/inventory-1440.png) Â· [Customers](phase10/after/customers-1440.png)
- [Enquiries](phase10/after/contact-enquiries-1440.png) Â· [Support inbox](phase10/after/support-inbox-1440.png)
- [Customer media](phase10/after/customer-media-1440.png) Â· [Before & After moderation](phase10/after/before-after-1440.png)
- [Analytics](phase10/after/analytics-1440.png) Â· [Shipping](phase10/after/shipping-1440.png) Â· [Checkout settings](phase10/after/system-settings-1440.png)
- [Checkout Card](phase10/after/checkout-card-1440.png) Â· [Checkout COD](phase10/after/checkout-cod-1440.png) Â· [Mobile checkout](phase10/after/checkout-cod-390.png) Â· [Confirmation](phase10/after/checkout-confirmation.png)
- [Workflow/accessibility results](phase10/after/qa-results.json) Â· [Keyboard/responsive/performance results](phase10/after/final-interactions.json) Â· [Exact source delta](phase10/changed-files.json)

## Production dependencies and limits

| Subsystem | Status |
| --- | --- |
| Admin UI, management APIs, sandbox orders and COD controls | Implemented and tested in development |
| Atlas review site | Working locally with existing configuration and merchant records |
| Live card, signed payment callbacks, verified refunds and settlement | Awaiting provider selection, credentials, merchant approval and integration testing |
| Live COD dispatch/collection/reconciliation | Awaiting commercial approval and operational activation; development controls do not enable it |
| Delivery, country eligibility and tax | Production terms/tax configuration need approval. Sandbox fallback delivery and zero unconfigured tax do not establish live terms |
| Customer evidence and media publication | Genuine consent/evidence/claims approval still required. Synthetic moderation examples were never published |
| Email campaigns / visitor analytics / infrastructure monitoring | External delivery, consent and infrastructure configuration remain dependencies. Existing account email configuration was preserved; this phase used isolated test email delivery |

The public homepage, product, brand, Ritual, Journal, account compositions, global typography and styles match the source checkpoint. The intended public changes are confined to checkout and its launcher visibility. No approved marketing photography, product names or Â£26/Â£36 prices were changed.

## Run after stopping existing local processes

The applications are already running. After a reboot, use two PowerShell terminals with the existing private backend `.env`:

```powershell
cd D:\new-client\backend
npm run build
& 'D:\new-client\tmp\runtime\node_modules\node\bin\node.exe' dist/main.js
```

```powershell
cd D:\new-client\app
npm run dev -- --host 127.0.0.1 --port 3000
```

Backend uses Node 24. Keep the saved Atlas configuration private. The isolated QA service and replica set are stopped after testing; the main services stay on ports 3000 and 4000.

## Exact phase source changes

See the generated file list below and `phase10/changed-files.json`. It records this phase against the source checkpoint, rather than attributing earlier uncommitted platform work to this task.

Modified source/test files:

- `app/src/components/LiveChat.tsx`
- `app/src/pages/Admin.css`
- `app/src/pages/Admin.tsx`
- `app/src/pages/AdminDashboard.tsx`
- `app/src/pages/Checkout.tsx`
- `app/src/pages/ManagementPanel.tsx`
- `app/src/pages/StaffPanel.tsx`
- `app/scripts/authenticated-journey-qa.mjs`
- `backend/src/commerce/analytics.controller.ts`
- `backend/src/commerce/checkout.controller.ts`
- `backend/src/commerce/commerce.controller.ts`
- `backend/src/commerce/commerce.module.ts`
- `backend/src/commerce/commerce.service.ts`
- `backend/src/commerce/management.controller.ts`
- `backend/src/commerce/payments.service.ts`
- `backend/test/analytics.cjs`

New source/test files:

- `app/src/lib/checkout.ts`
- `app/src/pages/AdminCheckoutSettings.tsx`
- `app/src/pages/AdminOrders.tsx`
- `app/src/pages/Checkout.css`
- `app/src/components/admin/admin-format.ts`
- `app/src/components/admin/AdminMedia.tsx`
- `app/src/components/admin/AdminUI.tsx`
- `app/src/components/admin/useAdminConfirm.tsx`
- `app/scripts/checkout-validation.test.mjs`
- `app/scripts/phase10-final-qa.mjs`
- `app/scripts/phase10-qa.mjs`
- `backend/src/commerce/checkout-policy.service.ts`
- `backend/src/commerce/checkout-settings.controller.ts`
- `backend/src/commerce/order-management.controller.ts`
- `backend/src/commerce/order-management.service.ts`
- `backend/test/phase10-checkout.cjs`

Documentation: this handover, `PLATFORM_STATUS.md`, and the explicitly enumerated evidence files in `phase10/changed-files.json`.

Final isolated request timings (5 sequential samples per endpoint):

- `admin/order-management`: median 31ms; maximum 46ms.
- `admin/analytics?days=30`: median 58ms; maximum 63ms.
