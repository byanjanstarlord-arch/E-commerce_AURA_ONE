# Cinematic refinement results

Verified locally on 19 October 2026 against the production build in installed Chrome. This report supersedes the initial visual/performance measurements in TESTING.md. The existing Next/Django application was refined in place; no routes, shopping flows or working integrations were removed.

## Delivered

- A shared procedural lamp adapter with smooth sampled shade/base profiles, rounded edge transitions, tapered stem, restrained collars, separate diffuser and prototype power lead. Real metal materials use neutral studio reflections and finish-dependent roughness; the lamp body is not emissive.
- Seven coordinated camera/target compositions: full reveal, complementary silhouette, shade detail, controlled component separation, assembled illumination, desk composition and clean purchase handoff. The model reassembles before illumination. A single camera controller follows one measured GSAP scroll timeline; no pinned sections were added.
- A coherent desk, book and ceramic cup, with deliberate scale and placement. The lamp remains grounded and the desk fades before the purchase transition.
- Responsive editorial copy and camera framing for phones, portrait tablets and desktops. Adaptive fog preserves visibility on short screens. Existing navigation, lighting, rotation and finish controls remain available.
- A proportionally matched lightweight SVG preview and an optional demand-rendered purchase inspector using the exact same lamp model/materials. Selected finish updates the actual material and persists into the cart.
- Existing backend catalog prices, quantities, disclosures, shipping/returns information, account/cart/checkout routes and server-authoritative totals retained. Product data remains explicitly labelled as development data.

## Verification performed

| Check | Result |
| --- | --- |
| Production build | Passed; all application routes generated |
| Strict TypeScript | Passed |
| ESLint | Passed |
| Playwright production-browser suite | 20 passed, 40.4 seconds |
| Visual inspection and console capture | Seven story poses, purchase, inspector, mobile/tablet; zero console/page errors captured |
| Automated accessibility | Existing storefront and bag checks pass with no reported violations |

The browser suite exercises the complete seven-chapter sequence, actual camera positions, separation/reassembly, real spotlight intensity, desk visibility, one Canvas across resizing, reduced-motion changes, finish materials, optional inspector lifecycle/focus, cart variant, quantity/persistence, demo order/reload, account sessions, API error feedback, information routes, keyboard navigation and a genuine WebGL initialization failure. Purchase remains reachable directly from navigation.

Layout checks cover 360, 390, 768, 1366 and 1440px widths. Additional browser checks traverse every chapter at 360 x 640. Screenshots inspect 1366 x 900, 768 x 900, 390 x 900 and 360 x 640; browser captures are under `.artifacts/refinement-after-*.png`. A human accessibility review and physical iOS/Android testing remain outstanding.

The backend implementation was unchanged by this refinement. Its earlier 40 passing tests and one PostgreSQL-specific skip are historical results, not a claim that the backend unit suite was rerun in this pass. Production-browser tests did exercise the running Django API.

## Current performance sample

Local production server, Windows Chrome, native Intel UHD / Direct3D11. Lighthouse uses its default mobile simulation and official desktop configuration. These are lab samples, not field guarantees.

| Measure | Desktop | Mobile |
| --- | ---: | ---: |
| Lighthouse performance | 91 | 95 |
| Accessibility | 100 | 100 |
| Best practices | 100 | 100 |
| Largest contentful paint | 0.6 s | 2.9 s |
| First contentful paint | 0.2 s | 0.8 s |
| Cumulative layout shift | 0 | 0.035 |
| Total blocking time | 230 ms | 50 ms |

The richer desktop scene adds startup work relative to the initial implementation. Removing a roughness-map shader and reducing excessive geometry improved the final desktop sample from 88 to 91; further optimization should be guided by deployment profiling. Mobile LCP remains above the 2.5-second target. Initial mobile/tablet 3D and the purchase inspector remain opt-in. There is no bloom, external HDR download or per-frame React state update.

A separate four-second desktop scroll sample rendered 279 scene frames in 4009ms (69.6 fps), with a browser-frame interval p95 of 7.1ms. First scene frame: 633ms. Script transfers: 469,325 bytes; decoded scripts: 1,604,881 bytes across ten resources. Demand rendering stops after movement settles. Functional WebGL tests use software rendering for portability; native GPU profiling is separate.

SEO remains 63 because indexing is intentionally disabled for this unlaunched concept. INP and field Core Web Vitals have not been measured. Lighthouse emits non-fatal bundled dependency source-map column diagnostics; the inspected application journeys produced no console errors.

Raw evidence: `.artifacts/refinement-visual-report.json`, `.artifacts/scene-profile.json`, `.artifacts/lighthouse-desktop.json` and `.artifacts/lighthouse-mobile.json`.

## Remaining production requirements

The procedural lamp is a concept study with arbitrary world units. It is not a manufacturing model or a claim of photorealistic product accuracy. Supply an approved, licensed production GLB with verified proportions, named separable parts and reviewed PBR materials; the shared adapter/replacement contract is documented in ANIMATION_SPECIFICATION.md.

Lighting is an artistic simulation, not measured lumen output, color temperature or beam distribution. The bronze, silver and obsidian options, prices and stock are development fixtures pending product approval. Real shipping, return policies, product dimensions, inventory and product facts still need confirmation.

Existing external release requirements remain: PostgreSQL validation, payment-provider sandbox testing/credentials, mail delivery, production hosting/domain/security and actual product approval. Demo checkout collects no payment and arranges no shipment.

## Reproduce

Run the backend on port 8000, then from the project root:

```powershell
npm run build
npm run lint
npm run typecheck
npm run test:browser
```

With a production frontend running on port 3000, run from `frontend`:

```powershell
node scripts/capture-refinement.mjs
node scripts/profile-scene.mjs
node scripts/audit.mjs
```

These browser checks create labelled local development orders/accounts; they do not make real payments.
