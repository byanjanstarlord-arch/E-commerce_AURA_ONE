# Architecture

## Boundaries

`frontend` is a strict TypeScript Next.js App Router application. Server components fetch the catalog for useful initial HTML; interactive client leaves handle commerce UI and animation. `backend` is a Django 5.2 REST service. `shared/development-product.json` is the one seed/fallback development catalog. Prices are not duplicated in presentation components. Next's Turbopack root and output tracing include this shared directory.

The frontend proxies `/api/v1/*` to the private backend origin. Browser requests use same-origin, HttpOnly session cookies and a readable CSRF cookie. Trailing slash redirects are disabled in Next, and proxy destinations retain Django's trailing slash. This prevents normalization loops. No backend secret enters the browser. The public gateway key is returned only by payment initiation.

## Data

One cohesive `shop` Django app contains product/variant records, inventory, carts, order snapshots and payment events. Modules separate serializers, session security, request handlers, transaction services, gateway integration and management commands. The domain is intentionally small; empty apps were not created to imitate a larger directory tree.

Product and variant records are editable in Django admin. Monetary values are `DecimalField` in storage and integer minor units in JSON. Variant prices are read from the server at checkout; submitted prices/totals are ignored. Order lines retain product names, variant names, quantities, customization and unit prices. The order retains customer/address information and monetary totals. Later catalog edits do not rewrite the snapshot.

Guest ownership uses an unguessable UUID in the server-side Django session. Clients cannot submit owner identifiers. Account ownership uses Django authentication. Account login/register merges the session cart and guest orders into that account; logout flushes the session. All order/cart item queries are scoped before lookup, yielding 404 for another owner's IDs.

Cart and order mutations acquire cart row locks. Gateway reservations use atomic conditional stock updates inside transactions, so stock cannot become negative even if validation races. Reservations expire after 20 minutes; `expire_orders` releases stock exactly once. Run it every minute. Demo orders validate inventory but do not reserve or consume it.

## Payments

Default demo mode never initiates a gateway request and records `demo_recorded / not_charged`. Explicit payment mode requires commerce enablement, a configured shipping amount and Razorpay credentials. Development products cannot use live gateway keys. No automated check makes a real payment.

Gateway create reserves stock, creates a provider order and persists its ID. A repeat request returns the same local provider order. Verification checks the signature against the stored provider order and fetches the payment to verify capture, amount and currency. Only backend confirmation can set paid. Webhooks verify their exact raw body, validate amounts and persist a unique event identifier within the same transaction as the status change. Duplicate events return success without repeating effects. Full refund webhooks are supported; refund initiation and partial refunds require operational handling.

An ambiguous network failure during provider order creation can leave an external provider order without its local ID. Reconcile the provider receipt/local order ID before retrying production operations. Late capture after released stock requires manual reconciliation and must never auto-fulfil. Full refunds do not automatically restock physically returned goods.

## Rendering and resilience

One demand-rendered Canvas stays mounted across seven story chapters. The product, camera, environment and lights are reused. Dynamic import separates the Three.js code from the initial application. On mobile it is only downloaded when the visitor requests 3D, after performance auditing showed the cost of eager mobile initialization. A matched procedural SVG illustration supplies the initial loading and rendering-failure view, cart thumbnails and purchase illustration; it does not replace the interactive story. An on-demand purchase inspector shares the same LampModel asset adapter and finish material. All product facts, controls and checkout remain ordinary DOM content.

No production Product/Organization structured data is emitted for an unverified concept business. Metadata, social image, robots and sitemap are implemented. Without an actual configured deployment domain the preview is noindex and the sitemap is empty.
