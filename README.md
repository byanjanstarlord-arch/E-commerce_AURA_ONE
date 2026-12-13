# AURA ONE

**Light, reimagined.** A cinematic single-product concept store, implemented with Next.js, React Three Fiber, GSAP, Lenis and Django REST Framework.

The application includes a persistent procedural 3D lamp, seven coordinated camera chapters followed by purchase and closing sections, three finish configurations, lighting and rotation controls, a shared-model purchase inspector, a native modal shopping bag, server-persisted guest/account carts, checkout, order history and password recovery. Razorpay integration uses backend signature verification, provider capture checks and idempotent webhooks.

**This is a proposed product, not a launched business.** The shared development fixture identifies sample prices, finishes and stock. Dimensions and final materials are unverified. Default checkout records a demo order, takes no payment and arranges no shipment. No trademark/domain availability, reviews, certifications or delivery guarantees are asserted.

## Start locally

Node.js 20.9+ and Python 3.12+ are required. This workspace also has an ignored local Python runtime at `.runtime/python/python.exe` because the host had no Python installation.

```powershell
npm --prefix frontend ci
# With a normal Python installation:
py -3 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend\requirements.lock.txt
.\.venv\Scripts\python.exe backend\manage.py migrate
.\.venv\Scripts\python.exe backend\manage.py seed_development
npm run dev
```

In this prepared workspace the dependencies and migrations are already installed. Run `npm run dev` from the project folder. The launcher chooses `.venv` first, then the project-local runtime, then system Python. Set `PYTHON` to override it. Use [http://127.0.0.1:3000](http://127.0.0.1:3000); the API runs on port 8000. Use this exact frontend origin for the default CSRF configuration.

Linux/macOS: `python3 -m venv .venv`, `.venv/bin/python -m pip install -r backend/requirements.lock.txt`, then run the management commands with that Python interpreter and `npm run dev`.

SQLite is the explicit local development database. PostgreSQL is required in production. Copy the separate `.env.example` files only if needed; do not overwrite existing credentials. See [setup](docs/SETUP.md) for PostgreSQL, payment sandbox configuration and deployment.

## Checks

```powershell
npm run lint
npm run typecheck
npm run build
.\.runtime\python\python.exe backend\manage.py test shop
# Start the backend before running browser tests. Chrome must be installed.
npm run test:browser
```

Browser tests start a production frontend if port 3000 is unused. Build first. They submit labelled sample data to the development database. Use a separate test database for repeated QA on a populated environment. They never make real payments.

## Documentation

- [Setup and deployment](docs/SETUP.md)
- [Architecture and data boundaries](docs/ARCHITECTURE.md)
- [Visual design system](docs/DESIGN_SYSTEM.md)
- [Asset provenance and licenses](docs/ASSETS.md)
- [Animation system and model replacement](docs/ANIMATION_SPECIFICATION.md)
- [Cinematic refinement audit](docs/CINEMATIC_REFINEMENT_AUDIT.md)
- [Current refinement validation and limits](docs/CINEMATIC_REFINEMENT_RESULTS.md)
- [API contract](docs/API_DOCUMENTATION.md)
- [Validation results and limits](docs/TESTING.md)
- [Implementation checklist](docs/IMPLEMENTATION_CHECKLIST.md)

## Before launch

Supply approved product facts, actual prices and inventory, tax-inclusive pricing and business policies, real support information, a deployment domain, PostgreSQL, a mail service, payment credentials and an HTTPS webhook. Set production security settings and run gateway sandbox and PostgreSQL concurrency tests. The procedural lamp is a functioning concept model; replace it with a licensed production GLB for final product fidelity if required.
