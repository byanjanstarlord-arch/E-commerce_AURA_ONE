# AURA ONE

**Light, reimagined.** A cinematic, single-product concept store built around a persistent procedural 3D lamp.

<p align="center">
  <img src="docs/images/aura-one-hero.png" alt="AURA ONE desktop storefront showing the bronze lamp hero scene" width="100%">
</p>

## Experience

AURA ONE follows one object through an immersive, story-led storefront:

- A procedural 3D lamp rendered with React Three Fiber
- Seven coordinated camera chapters from object to atmosphere
- Three finish configurations with real-time lighting and rotation
- A shared-model purchase inspector and native shopping bag
- Server-persisted guest and account carts
- Checkout, order history and password recovery
- Razorpay integration with signature verification, capture checks and idempotent webhooks

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | Next.js, React, TypeScript |
| 3D and motion | React Three Fiber, Three.js, GSAP, Lenis |
| Backend | Django REST Framework |
| Local database | SQLite |
| Payments | Razorpay sandbox integration |
| Browser QA | Playwright |

## Start locally

Node.js 20.9+ and Python 3.12+ are required.

### Windows

```powershell
npm --prefix frontend ci
py -3 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend\requirements.lock.txt
.\.venv\Scripts\python.exe backend\manage.py migrate
.\.venv\Scripts\python.exe backend\manage.py seed_development
npm run dev
```

### Linux / macOS

```bash
npm --prefix frontend ci
python3 -m venv .venv
.venv/bin/python -m pip install -r backend/requirements.lock.txt
.venv/bin/python backend/manage.py migrate
.venv/bin/python backend/manage.py seed_development
npm run dev
```

The frontend runs at [http://127.0.0.1:3000](http://127.0.0.1:3000), and the API runs on port `8000`. Use this exact frontend origin for the default CSRF configuration.

This prepared workspace already includes dependencies and migrations. The launcher chooses `.venv`, then `.runtime/python/python.exe`, then system Python. Set `PYTHON` to override it.

SQLite is the local development database. PostgreSQL is required in production. Copy the separate `.env.example` files only when needed, and do not overwrite existing credentials.

## Validate

```powershell
npm run lint
npm run typecheck
npm run build
.\.runtime\python\python.exe backend\manage.py test shop
npm run test:browser
```

Start the backend before browser tests. Chrome must be installed. Browser tests build the production frontend when port `3000` is unused and submit labelled sample data to the development database. Use a separate test database for repeated QA in a populated environment. They never make real payments.

## Documentation

- [Setup and deployment](docs/SETUP.md)
- [Architecture and data boundaries](docs/ARCHITECTURE.md)
- [Visual design system](docs/DESIGN_SYSTEM.md)
- [Asset provenance and licenses](docs/ASSETS.md)
- [Animation system and model replacement](docs/ANIMATION_SPECIFICATION.md)
- [Cinematic refinement audit](docs/CINEMATIC_REFINEMENT_AUDIT.md)
- [Current refinement validation and limits](docs/CINEMATIC_REFINEMENT_RESULTS.md)
- [API contract](docs/API_DOCUMENTATION.md)
- [Testing results and limits](docs/TESTING.md)
- [Implementation checklist](docs/IMPLEMENTATION_CHECKLIST.md)

## Project status

> **AURA ONE is a proposed product, not a launched business.**

The development fixture contains sample prices, finishes and inventory. Dimensions and final materials are unverified. Default checkout records a demo order, takes no payment and arranges no shipment.

Before launch, supply approved product facts and inventory, tax-inclusive pricing, business policies and support information. Add a deployment domain, PostgreSQL, mail service, production payment credentials and an HTTPS webhook. Set production security settings, then run gateway sandbox and PostgreSQL concurrency tests. Replace the procedural lamp with a licensed production GLB for final product fidelity when required.
