# SHENERIO customer experience and authentication handover

29 November 2026. Existing application and approved visual direction retained. Work remains local on `codex/admin-phase9`; no commit, push or deployment.

## Current review and required configuration

- Storefront / common login: http://localhost:3000/#/account
- Admin: http://localhost:3000/#/admin — redirects unauthenticated visitors to the common login.
- API / health: http://localhost:4000/api/v1/health
- API documentation: http://localhost:4000/api/docs

**Both Atlas products have zero stock.** Their real inventory was not fabricated or increased. Purchase controls now state that they are unavailable. Successful add-to-bag and checkout journeys were verified using explicit inventory fixtures in a separate local database. Enter genuine quantities through Inventory when supplied.

**Current authentication policy:** administrator roles `ADMIN` and `SUPER_ADMIN` use email/password without OTP, per the latest instruction. Customers and other staff retain OTP. Gmail settings are configured and SMTP authentication was verified without sending an email; real inbox delivery remains unobserved. Existing passwords and roles are unchanged. Earlier OTP-only evidence below is historical.

## Bag diagnosis and implementation

The browser reproduced a 400 response, “Requested quantity is unavailable,” for the zero-stock serum. The old handler opened the drawer immediately without awaiting the request, showing an empty bag as though adding had succeeded. The context caught errors without returning success/failure to the caller. Initialisation also exposed static product identifiers before the live catalogue and cart were ready.

The shared purchase control now waits for backend acknowledgement, uses live availability, disables duplicate pending submissions, retains the selected quantity on failure and presents a friendly error. The drawer opens only after persistence succeeds. Homepage, Shop and both PDPs use this same control. Names, packaging and GBP26/GBP36 prices were preserved.

Guest bags use random 256-bit capabilities, hashed in MongoDB, with a 30-day lifetime for new capabilities. Quantity mutations use transactions and server-side stock checks. Add operations increment server quantities rather than relying on stale client quantities. Unknown/archived items can still be removed.

Account bags share one canonical record per customer. Verified sign-in reconciles device/legacy guest bags transactionally and idempotently, without repeatedly adding the same lines. Owned bags require the matching authenticated account, including after logout. Signing out clears the browser capability while retaining the saved account bag. Over-limit merges preserve both bags, explain the issue and retry reconciliation after quantity correction; no quantities are silently truncated.

## Session restoration and unified login

The flash came from the account component initially setting its user to null, rendering the login branch, then loading profile and orders asynchronously. Authentication is now restored by one shared provider with checking, authenticated, unauthenticated and error states. Account navigation uses the cached validated profile. A fresh load displays a minimal branded session state until the decision is complete. A network error offers retry; an expired session explains why sign-in is required.

The header account icon links directly to the account route. `/login` is an alias to that common route. The separate staff login form was removed. Backend roles determine the destination:

| Existing role | Destination |
| --- | --- |
| CUSTOMER | Customer account, or an allowlisted requested checkout/share page |
| ADMIN / SUPER_ADMIN | Existing admin dashboard |
| STORE_MANAGER / ORDER_MANAGER | Permitted store-management views |
| CUSTOMER_SUPPORT / CONTENT_MANAGER | Relevant restricted team workspace |

No stored role names were migrated. Public registration cannot set roles. Server guards verify the session and current database role; knowing the admin URL grants no access. Saved admin pages are scoped by user and checked against the current role.

Authenticated API requests are tracked and cancelled before logout. Old responses cannot expire a newer session. Profile updates cannot restore a signed-out or different account. Customer order results are scoped to their owner, including during loading and user changes.

## OTP architecture and email

Credential validation now returns a random verification challenge, not a privileged session. Six numeric digits come from a cryptographic generator. MongoDB retains a keyed HMAC of the challenge/code combination, not plaintext codes. Challenge identifiers are also hashed. Defaults: ten-minute expiry, five verification attempts, sixty-second resend cooldown and five sends per email channel per hour. Existing authentication request throttling remains active.

Verification, attempt updates, one-time consumption and verified-session creation are transactional. Resends replace the prior code without resetting attempts. Concurrent verification issues only one session. Password reset invalidates pending OTP challenges. Registration responses do not disclose existing accounts, replace an existing password or grant a session without the required password/code proof.

Only successful verification creates an opaque, database-backed session marked OTP-verified and records email verification. Old non-OTP sessions are rejected. Authentication auditing records event/actor metadata with thirty-day TTL retention, never codes, passwords or challenge capabilities.

The SMTP adapter uses configured provider values, certificate validation and TLS/required STARTTLS; it does not assume Gmail. Failed or missing delivery blocks authentication safely. SMTP transport behaviour follows the [official Nodemailer documentation](https://nodemailer.com/smtp).

An isolated stream transport writes test emails only when both a local database and explicit QA mode are present outside production. It cannot authenticate against Atlas. Test emails are private temporary QA artifacts, not production delivery claims.

### Environment names

Placeholders are in `backend/.env.example`. Put real values only in the ignored backend `.env`:

```dotenv
SMTP_HOST=
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=
SMTP_APP_PASSWORD=
SMTP_FROM_NAME=SHENERIO London
SMTP_FROM_EMAIL=
OTP_LENGTH=6
OTP_EXPIRY_MINUTES=10
OTP_MAX_ATTEMPTS=5
OTP_RESEND_COOLDOWN_SECONDS=60
OTP_MAIL_TRANSPORT=smtp
OTP_SECRET=
```

`OTP_SECRET` is optional; a separate key must have at least 32 characters. Otherwise the existing required strong server secret signs OTP representations. Port/security values must match the provider; credentials are never logged.

The actual email subject is “Your SHENERIO verification code.” Both plain-text and ivory HTML templates contain the code, expiry, non-sharing guidance and official brand signature. See `SHENERIO_OTP_EMAIL_TEMPLATE.html` and `backend/src/auth/verification-mail.service.ts`. Actual mailbox delivery and email-client rendering remain unverified until SMTP is configured.

For trusted-host administrator recovery, configure/fix SMTP, set `RECOVERY_ADMIN_EMAIL` privately and run `npm run auth:recover` from the backend. This checks SMTP connectivity, clears stale challenges/rate state and revokes sessions for the selected administrator. It does not change roles or bypass OTP; the owner still completes a fresh email code. Do not publish the private review credential file.

## Preserved UI and necessary corrections

The account photograph, typography, ivory/blush surfaces, welcome, navigation, profile, addresses, orders and customer-care link remain. The shared OTP screen adds a masked email, accessible numeric input, normal/formatted paste support, one-time-code autocomplete, verification, resend countdown, back action and feedback.

The admin horizontal scrollbar was caused by a height-limited flex column wrapping into additional columns. Navigation now stays in one vertical column, with controls and labels fitting the available width. Vertical access remains available. Dashboard layout, metrics and existing management functionality were preserved; sandbox orders remain excluded from confirmed revenue.

## Build and static checks

- Frontend TypeScript, ESLint and production build passed.
- Backend TypeScript build and ESLint passed.
- All 21 source/content checks and four pricing tests passed.
- Existing non-blocking ambiguous Tailwind utility warnings remain; no new compile errors were left.
- Nodemailer and its development type definitions were added for standard SMTP. Installation audit reported zero vulnerabilities.

## API and security checks

Existing auth/profile/role/logout, product/stock, support/newsletter/reset, cancellation restoration, concurrent checkout and private media suites passed against the isolated replica set. Their setup now completes real OTP verification through the isolated transport; legacy fixture timing is controlled separately from dedicated throttle tests.

Dedicated OTP tests passed for correct, incorrect, expired, reused, attempt-locked and resent codes; resend cooldown; concurrent single consumption; hash-only challenge storage; email verification; registration role rejection; enumeration-resistant responses; customer role denial; logout and legacy-session rejection; password-reset challenge invalidation; isolated transport restrictions; and SMTP connection failure. No privileged session is returned at the credential step.

New auth routes: `POST /api/v1/auth/otp/verify` and `POST /api/v1/auth/otp/resend`. Registration/login now return `challengeId`, `maskedEmail`, expiry and resend timing; only verification returns the authenticated session. Current OpenAPI routes are exported beside this report.

## Browser and customer-data checks

- Both products: homepage, Shop and PDP add actions; guest quantity changes, removal and refresh persistence passed.
- Account-bag merge, repeat-claim idempotency, owned-bag denial, stock limits, merge-limit recovery and sandbox checkout passed.
- Guest selection → registration → OTP → verification refresh → account → saved address → GBP88 sandbox order → correct history → logout passed.
- Shared owner login/OTP, all management view navigation, product creation/editing, inventory adjustment, matching order visibility and logout passed.
- Support and store-manager role redirects/visibility passed; customers cannot open the admin UI or protected APIs.
- No login form appeared during delayed session restoration or authenticated account navigation. Navigation reused the session; a full reload made one validation request.
- Network-error recovery, expired-session explanation and separation of two customers’ order data passed.
- Positive end-to-end journeys completed without unexpected browser console/runtime errors. Negative API/network tests intentionally exercised error responses.
- Final Atlas checks confirmed database health, the new OTP routes, common-login/admin protection and both real zero-stock states. With missing SMTP settings, a correct administrator password returned a safe 503 response with no privileged session and no email sent.

## Responsive and accessibility checks

Login/OTP, account/bag flows and admin layouts were exercised at 1440, 1024, 768, 390 and 375px. Sidebar content width equals its visible width in every tested state. No horizontal page overflow was found. Numeric entry, formatted-code paste, keyboard controls, masked email and reduced-motion behaviour were checked. Automated OTP accessibility found no serious/critical axe issues. These checks do not constitute full screen-reader or physical-device certification.

## Captures and remaining limits

[Desktop OTP](customer-auth-qa/otp-1440.png) · [Mobile OTP](customer-auth-qa/otp-390.png) · [Customer account](customer-auth-qa/account-mobile.png) · [Desktop admin](customer-auth-qa/admin-1440.png) · [Mobile admin](customer-auth-qa/admin-390.png)

Captures use isolated synthetic accounts and masked email; no real customer credentials or OTP values are displayed.

Real SMTP delivery and real inventory remain configuration dependencies. Checkout remains an explicitly labelled sandbox and requires a verified account. No live payment or fulfilment was activated. Password recovery now uses the same SMTP service as verification emails. Its complete email-link journey was tested with isolated mail delivery; real inbox delivery still requires the missing SMTP settings.

Run both applications with Node 24 LTS: backend `npm run build` then `npm start`; frontend `npm run dev -- --port 3000`. Synthetic tests require the separate local QA database/API and isolated mail transport; they must not target merchant records. Canonical browser checks are `npm run test:platform` and `npm run test:cart`; OTP checks are `npm run test:otp` in the backend with the QA environment configured.

## Exact files changed

The source list below is relative to the preserved authentication-refinement checkpoint; earlier uncommitted platform work was retained.

- `app/src/App.tsx`
- `app/src/main.tsx`
- `app/src/components/AddToBagButton.tsx`
- `app/src/components/CartDrawer.tsx`
- `app/src/components/EmailVerification.tsx`
- `app/src/components/Header.tsx`
- `app/src/context/AuthContext.tsx`
- `app/src/context/CartContext.tsx`
- `app/src/lib/adminAccess.ts`
- `app/src/lib/api.ts`
- `app/src/pages/Account.tsx`
- `app/src/pages/Admin.css`
- `app/src/pages/Admin.tsx`
- `app/src/pages/AdminDashboard.tsx`
- `app/src/pages/Checkout.tsx`
- `app/src/pages/CustomerAccount.css`
- `app/src/pages/Home.tsx`
- `app/src/pages/Product.tsx`
- `app/src/pages/ShareExperience.tsx`
- `app/src/pages/Shop.tsx`
- `backend/src/auth/auth.controller.ts`
- `backend/src/auth/auth.module.ts`
- `backend/src/auth/auth.service.ts`
- `backend/src/auth/otp.service.ts`
- `backend/src/auth/recovery.controller.ts`
- `backend/src/auth/sessions.service.ts`
- `backend/src/auth/verification-mail.service.ts`
- `backend/src/commerce/bag.service.ts`
- `backend/src/commerce/checkout.controller.ts`
- `backend/src/commerce/commerce.module.ts`
- `backend/src/commerce/management.controller.ts`
- `backend/src/users/schemas/user.schema.ts`

Additional files: `app/package.json`, `app/eslint.config.js`; `backend/package.json`, `backend/package-lock.json`, `backend/.env.example`, `backend/scripts/auth-recovery.cjs`; backend tests `auth.cjs`, `products.cjs`, `support.cjs`, `concurrency.cjs`, `media.cjs`, `otp-security.cjs`, `verified-auth-helper.cjs`; browser scripts `authenticated-journey-qa.mjs`, `cart-refinement-qa.mjs`, `cart-merge-limit-qa.mjs`, `session-state-qa.mjs`; this report, `PLATFORM_STATUS.md`, email template, current OpenAPI JSON and `customer-auth-qa/*.png`.

## Password recovery follow-up — 29 November 2026

- Added `/forgot-password`, an email request form, new-password confirmation, invalid/expired-link recovery and accessible feedback, retaining the account visual system.
- Reset email uses a trusted storefront URL and a single-use 30-minute token. Stored reset records contain hashes; queued capabilities are encrypted and removed after delivery. Delivery retries are bounded and interrupted jobs can resume.
- Requests use generic responses, an email cooldown and the existing authentication rate limiter. Confirmation atomically consumes the token, invalidates other links, revokes sessions and cancels pending OTP challenges. The browser clears its local identity and reset URL after success.
- Passed: backend build/lint; pricing and five API suites; OTP security suite; dedicated recovery security suite; frontend type checking, lint, production build and 21 content checks.
- Browser recovery journey passed at 1440, 768 and 390px: delivered email link, mismatch handling, success, local session cleanup, new-password login with OTP, reused-link feedback and navigation. Scoped automated WCAG A/AA checks found no violations; no unexpected browser errors occurred.
- Main Atlas-backed API restarted and health passed. The recovery endpoint correctly returned 503 because SMTP host, port, TLS mode, user, app password and sender are absent. Real inbox delivery remains unverified until those values are configured privately in `backend/.env`. Configure `STOREFRONT_URL` for the review/production host; production requires HTTPS. No credentials were printed, no real customer passwords were changed, and nothing was pushed or deployed.
- Repeatable checks: backend `npm run test:recovery`; frontend `npm run test:recovery`, both requiring the isolated QA database/API and test mail transport. Tests refuse the Atlas review API.

Files in this follow-up: `backend/src/auth/password-recovery.service.ts`, `recovery.controller.ts`, `verification-mail.service.ts`, `auth.module.ts`; `backend/.env.example`, `backend/package.json`; backend tests `password-recovery.cjs`, `reset-mail-helper.cjs`, `support.cjs`, `otp-security.cjs`; `app/src/pages/AccountAction.tsx`, `Account.tsx`, `CustomerAccount.css`, `app/src/context/AuthContext.tsx`, `app/src/App.tsx`, `app/package.json`, `app/scripts/password-recovery-qa.mjs`; this report.

## Account UI and feedback follow-up — 29 November 2026

Refined the existing ivory account composition, readable form controls, password visibility, local field guidance and server-error wording. Added shared customer feedback cards and restrained sign-in/sign-out notifications; applied the same feedback language to recovery, bag errors/retry, checkout errors, newsletter confirmation, contributions, contact errors and support connection notices. Admin authentication and all OTP requirements remain unchanged. No stock, price or public campaign layout was modified.

Validation: frontend type check, lint and production build; 25 content/validation tests; backend OTP security tests; complete customer/staff browser journeys; password recovery browser journey; dedicated account-feedback checks at 1440/1024/768/390/320px, scoped WCAG A/AA checks and reduced motion. Newsletter confirmation and shopping-service failure/retry were tested against the isolated API. No unexpected browser errors were recorded in successful final runs. Screens were visually inspected using temporary private QA captures.

Operational clarification: Gmail server/login configuration was completed privately and SMTP authentication passed without sending an email. Real inbox delivery remains unobserved. Both Atlas product records are published with stock 0 and reserved 0; availability is stock less reservations, so both remain unavailable until genuine stock is entered.

Files in this UI pass: `app/src/components/Feedback.tsx`, `Feedback.css`, `AccountAccessForm.tsx`, `PasswordField.tsx`, `EmailVerification.tsx`, `NewsletterSignup.tsx`, `SupportConversation.tsx`; `app/src/lib/notifications.ts`, `accountValidation.ts`; `app/src/context/AuthContext.tsx`, `CartContext.tsx`; `app/src/main.tsx`; pages `Account.tsx`, `AccountAction.tsx`, `CustomerAccount.css`, `Checkout.tsx`, `ShareExperience.tsx`, `Contact.tsx`; `app/scripts/account-feedback-qa.mjs`, `account-validation.test.mjs`; `app/package.json`; this report and `PLATFORM_STATUS.md`. Re-run the isolated browser checks with `npm run test:account-feedback`.

## Administrator sign-in policy update — 29 November 2026

Administrator sign-in now issues a password-authenticated session after checking the supplied password and the database role. It does not create an OTP challenge, send an OTP email, mark OTP as verified or falsely verify the email. Customer and other staff sign-in remain unchanged. Password-only sessions are rejected if the account is deleted or loses administrator privileges; logout revokes them normally. The common sign-in UI handles either a session or an OTP challenge and uses the existing role redirect and notifications.

Checks passed: backend build/lint, dedicated administrator-login API checks, customer OTP security checks, pricing/API regression suites, frontend type/lint/build/content checks and the full customer/admin browser journey. The browser checked direct administrator entry with no OTP screen, customer OTP, other staff OTP, permissions, logout and responsive layouts. No push or deployment.

Files: `backend/src/auth/auth.service.ts`, `sessions.service.ts`, `backend/test/administrator-login.cjs`, `backend/package.json`, `app/src/context/AuthContext.tsx`, `app/src/components/AccountAccessForm.tsx`, `app/scripts/authenticated-journey-qa.mjs` and current status documentation. Repeat the isolated API policy test with backend `npm run test:admin-login`.

The main Atlas-backed API was restarted, health passed and the existing private review administrator signed in successfully without an OTP challenge. Its protected profile and logout passed; that review session was revoked and no email was sent.
