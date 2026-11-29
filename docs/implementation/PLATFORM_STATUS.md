# Platform status

Product-editor follow-up (29 November): simplified Add/Edit form, explicit Upload photograph / Use image link modes with preview, opening and edited on-hand stock with audit reasons and concurrency protection, and confirmed deletion that preserves past order records. Product editor API tests, browser add/edit/delete/upload/link flows, six responsive widths and automated accessibility checks passed. Main Atlas product quantities were not altered.

Current admin/checkout handover: [SHENERIO_PHASE10_REPORT.md](SHENERIO_PHASE10_REPORT.md). Phase 10 is implemented and tested on `codex/phase10-admin-checkout`; main local services use Atlas on ports 3000/4000. Live card and live COD remain inactive. No push or deployment.

Current authentication and cart handover: [SHENERIO_CUSTOMER_AUTH_REFINEMENT_REPORT.md](SHENERIO_CUSTOMER_AUTH_REFINEMENT_REPORT.md). Administrator accounts (`ADMIN`, `SUPER_ADMIN`) now sign in with email/password without OTP, as requested. Customers and other staff roles retain email OTP. Password-only sessions are accepted only while the account retains an administrator role. Gmail SMTP settings are now configured and SMTP authentication was verified; actual inbox delivery has not been observed. Both approved products retain zero stock until genuine inventory is entered. Login/signup layouts, inline validation and shared customer feedback have been refined and browser-tested.

Earlier platform and admin implementation details remain in [SHENERIO_PLATFORM_HANDOVER.md](SHENERIO_PLATFORM_HANDOVER.md) and [SHENERIO_ADMIN_PHASE9_REPORT.md](SHENERIO_ADMIN_PHASE9_REPORT.md). Their earlier password-only login evidence is historical and has been superseded.
