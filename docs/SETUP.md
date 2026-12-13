# Setup and deployment

## Local development

Use Node 20.9+ and Python 3.12+. `frontend/package-lock.json` and `backend/requirements.lock.txt` capture the dependencies actually installed and tested. The host for this implementation had Node 22.19, no Python runtime and no PostgreSQL service. A Python 3.12.10 embeddable runtime was downloaded from python.org into ignored `.runtime/python` to run the backend; it is a local convenience, not a committed dependency or deployment runtime.

With normal Python:

```powershell
npm --prefix frontend ci
py -3 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend\requirements.lock.txt
.\.venv\Scripts\python.exe backend\manage.py migrate
.\.venv\Scripts\python.exe backend\manage.py seed_development
npm run dev
```

The prepared workspace can run `npm run dev` immediately. To run services separately:

```powershell
.\.runtime\python\python.exe backend\manage.py runserver 127.0.0.1:8000 --noreload
# In another terminal:
npm --prefix frontend run dev
```

The development seed only creates missing records and never overwrites admin changes or inventory. It is disabled when DEBUG is false. Create an admin account using `manage.py createsuperuser`. Product and variant facts are edited in the backend admin. The frontend reads that catalog; its shared development fallback is used only if the backend cannot be reached during page rendering. Cart/checkout never silently fake a successful backend operation.

Use `http://127.0.0.1:3000` with the default origin configuration. If using localhost or a different port, update backend `FRONTEND_ORIGIN`. Example environment files can be copied into `frontend/.env.local` and `backend/.env` when needed. Existing environment files must be preserved. No real credentials belong in Git.

## PostgreSQL

Install PostgreSQL 16+ or use `compose.yaml` with Docker. Set `POSTGRES_PASSWORD` to a unique local secret in your shell before `docker compose up -d postgres`. The compose database binds only to loopback and stores its data in a named volume.

Set backend `DATABASE_URL` to your PostgreSQL connection URL, URL-encoding username/password characters. `DATABASE_SSLMODE` defaults to `require` outside development. Apply migrations, seed only the development environment, and rerun backend tests against PostgreSQL. PostgreSQL and Docker were not available on the implementation host, so database row-lock behavior has not been verified here against a running PostgreSQL server. SQLite verifies the development flow and conditional update logic but is not the production concurrency environment.

## Razorpay sandbox

No gateway credentials are provided. The default is `DEMO_CHECKOUT=true`, `LIVE_COMMERCE_ENABLED=false`; demo order status is `demo_recorded` and payment status is `not_charged`.

For an explicitly configured sandbox:

1. Add your Razorpay test key ID/secret and a separate webhook secret to backend environment variables.
2. Set `DEMO_CHECKOUT=false`, `LIVE_COMMERCE_ENABLED=true` and `SHIPPING_MINOR` to an approved test shipping amount in paise. The application requires that amount even if zero.
3. Expose an HTTPS backend webhook URL ending `/api/v1/payments/webhook/`, configure the same secret in Razorpay and subscribe to payment capture/failure and full refund events.
4. Use the gateway's official sandbox methods to verify success, pending capture, cancellation, failure, duplicate delivery and refunds. Never use real payment details in automated tests.
5. Verify server order/payment statuses and reconcile gateway receipts. Test signatures/capture/webhooks are also covered locally with mocked provider network calls.

Concept products cannot initiate payments with live gateway keys. For a real launch, replace development data with verified product data, set `is_development=false`, provide final policies and business details, and revalidate checkout. Catalog prices are treated as tax-inclusive; there is no dynamic tax engine, discount engine, carrier integration or email order-notification service in this release. Supply these policies before enabling commerce for real buyers.

## Production

- Run Next via its production build/start commands, and Django via a production WSGI server appropriate to the host. The included Django development server must not serve production traffic.
- Set `DJANGO_DEBUG=false`, a long random `DJANGO_SECRET_KEY`, explicit allowed hosts, actual frontend origin, PostgreSQL URL, verified sender and SMTP settings. Startup rejects development secrets and SQLite when DEBUG is false.
- Terminate HTTPS at a trusted proxy. Configure forwarded-protocol handling only for a proxy you control. Secure cookies, HTTPS redirects and HSTS are enabled with DEBUG false.
- Set frontend `API_INTERNAL_URL` to the backend's private URL and `NEXT_PUBLIC_SITE_URL` to the actual public domain before building. Never put payment secrets in a `NEXT_PUBLIC_*` variable.
- Use a shared cache for throttling across multiple Django workers and add edge abuse protection. The default in-memory throttle cache is for local development.
- Run `manage.py expire_orders` every minute to release unpaid reservations. Add database backups, monitoring, gateway reconciliation and a privacy retention/deletion process.
- Run `manage.py check --deploy`, collect backend static files, rerun PostgreSQL/gateway QA and verify the actual deployed headers and origins.

The project is local and unpublished. A domain, live payment account, final legal notices and production services were not invented or provisioned.

Reference documentation: [Next.js setup](https://nextjs.org/docs/app/getting-started/installation), [Django transactions and row locking](https://docs.djangoproject.com/en/5.2/ref/models/querysets/#select-for-update), [Razorpay Standard Checkout](https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/integration-steps/).
