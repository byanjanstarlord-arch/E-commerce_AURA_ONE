# Initial implementation validation

**Historical baseline:** these measurements preceded the cinematic refinement. See [current refinement results](CINEMATIC_REFINEMENT_RESULTS.md) for the seven-chapter experience, 20 browser tests and new performance measurements.

Verified locally on 19 October 2026. The original project directory was empty. Environment: Windows, Node 22.19.0, Next 16.4.2, Python 3.12.10 and Django 5.2.18. All commands below were actually run; external integrations are explicitly separated.

## Build and code checks

- Next production build: passed, including all application routes, social image, icon, robots and sitemap.
- Strict TypeScript check: passed.
- ESLint: passed without errors or warnings.
- Django system check: passed.
- Migration consistency (`makemigrations --check --dry-run`): passed, no missing migrations.
- npm production dependency advisory audit: zero reported vulnerabilities at verification time. This is a point-in-time package advisory check, not a security certification.

## Backend: 40 passed, 1 skipped

`manage.py test shop` discovered 41 tests. Forty passed on the isolated SQLite test database. The PostgreSQL concurrency test is explicitly skipped because SQLite does not implement `select_for_update` row locks. Run the same suite with a PostgreSQL DATABASE_URL to exercise it.

Coverage includes active catalog filtering, unknown variants, unsupported customization, quantity constraints, exact decimal totals, ignored client prices/totals, cart merging and persistence, guest/account data isolation, stock validation at both cart and checkout, empty-cart/address errors, demo order integrity, idempotent checkout, historical snapshots, login/logout, registration merge, password validation/recovery, single-use reset tokens and CSRF enforcement for anonymous mutations.

Gateway tests mock provider network calls while exercising the actual Razorpay signature utility and local transaction logic. They cover stock reservations, rollback, expiry and idempotent release, gateway order reuse, invalid and valid callback signatures, capture confirmation, pending capture, signed webhook rejection, duplicate delivery, amount mismatch, late capture after stock release, failure after capture, refund processing and cross-session payment denial. No real payment was made.

## Browser: 16 passed

Playwright used installed Chrome against the production frontend and running Django service. Tests submit sample contact/address information and intentionally labelled development orders to the local development database.

Verified journeys:

- Live WebGL scene, initial content, six continuous 3D scenes plus purchase and closing.
- Finish selection, changed price, add to bag, increased quantity, persisted cart after reload, checkout, recorded demo order, correct payment status and order recovery after reload.
- Remove item, empty bag, Escape dismissal and focus restored to the original action.
- No horizontal overflow at 360, 390, 768, 1366 and 1440px.
- Mobile menu bypasses the story and reaches purchase.
- Reduced motion, keyboard finish selection and explicit lightweight mode.
- Visible API failure without pretending the cart succeeded.
- Real account registration, sign-out and sign-in sessions.
- Support, shipping, privacy, terms and missing-page routes.
- Axe WCAG 2 A/AA and 2.1 AA checks: no reported violations on the storefront and modal bag.
- An actually disabled WebGL context shows the error boundary fallback and retains purchase controls.
- Mobile defers 3D, loads it on request and supports the illumination control.

This is not a claim of complete WCAG conformance. A human screen-reader audit and physical-device testing remain deployment QA tasks.

## Performance measurements

Lighthouse was run against the local production server using Chrome's native Intel renderer, default mobile simulation and the official desktop config. These are lab samples, not field guarantees.

| Measure | Desktop | Mobile |
| --- | ---: | ---: |
| Performance | 100 / 100 | 95 / 100 |
| Accessibility | 100 / 100 | 100 / 100 |
| Best practices | 100 / 100 | 100 / 100 |
| Largest contentful paint | 0.6 s | 2.9 s |
| First contentful paint | 0.2 s | 0.8 s |
| Cumulative layout shift | 0 | 0 |
| Total blocking time | 60 ms | 60 ms |

The mobile LCP sample remains above the 2.5-second target and should be rechecked on the deployment host and physical devices. Deferring mobile Three.js improved the earlier mobile score from 62 to 95. Local font preload/adjusted fallbacks avoid remote font dependencies.

SEO scored 63 because indexing is intentionally blocked on an unlaunched concept without a real deployment domain. The only failed scored SEO audit is crawlability. Configure an actual `NEXT_PUBLIC_SITE_URL` before publishing, then verify canonical URLs, robots and sitemap. Do not enable misleading product offers or invented organizational identity to inflate the score.

A separate four-second scroll sample at 1366 × 900 used native Intel UHD / Direct3D11. The first scene frame arrived at about 700ms; 548 scene frames rendered in 4005ms (136.8 fps over that sample), with a browser frame interval p95 of 7.1ms. Desktop script transfers totaled 462,475 bytes (1,585,052 decoded bytes across nine scripts), including the dynamically loaded 3D engine. These numbers are specific to this machine and workload.

Forced SwiftShader software rendering was much slower (about 5.4 scene fps in an earlier scroll sample). Automated functional WebGL tests use that software renderer for portability; it is not representative of the measured native GPU performance. Mobile 3D is consequently opt-in and the non-WebGL view remains usable. INP has not been measured from real user traffic; lab TBT is reported rather than falsely presented as INP.

The Lighthouse parser emits non-fatal column-bound warnings for several bundled dependency source maps. These are audit-tool diagnostics; normal application journeys had no uncaught page errors. Source maps are generated for production debugging.

## Reproduce

From the project root:

```powershell
npm run lint
npm run typecheck
npm run build
.\.runtime\python\python.exe backend\manage.py test shop
```

Start the backend on port 8000. Browser tests start a production frontend automatically if port 3000 is unused:

```powershell
npm run test:browser
```

For profiling, start the production frontend separately, then run these commands from `frontend`:

```powershell
node scripts/audit.mjs
node scripts/profile-scene.mjs
node scripts/capture.mjs
```

Use one performance command at a time to avoid competing browser workloads. Results and screenshots are written to ignored `.artifacts/` at the project root. Functional test traces/screenshots are written to ignored `frontend/test-results/`. The dependency locks preserve the tested versions.

## External release checks still required

- PostgreSQL concurrency test against the deployment database engine.
- Real Razorpay sandbox account, HTTPS webhook delivery, sandbox success/failure/cancellation/refund verification and production reconciliation procedures.
- Verified product data, business/support identity, pricing/tax/shipping/returns policies, mail delivery and domain configuration.
- Physical mobile devices, screen-reader review, production Core Web Vitals/INP, operational monitoring and security review.
- A final licensed GLB if the procedural concept must be replaced with a manufactured product model.
