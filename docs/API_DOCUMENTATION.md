# API documentation

Base: `/api/v1/`. Requests/responses are JSON; monetary values end in `_minor` and use integer paise for INR. Product persistence uses exact decimal rupees. Django admin is available at the private backend `/admin/` after creating a staff user.

## Sessions and CSRF

GET `/auth/csrf/` sets the CSRF cookie. Send it as `X-CSRFToken` on all POST/PATCH/DELETE requests, including guest cart writes. Keep the session cookie. Browser requests go through the Next same-origin proxy; direct cross-origin requests are limited to the configured frontend origin. Anonymous ownership is derived server-side and must never be supplied by clients.

| Method | Path | Contract |
| --- | --- | --- |
| GET | `/products/` | Active products |
| GET | `/products/{slug}/` | Catalog with variants, development flag, policies |
| GET | `/products/{slug}/variants/` | Stable IDs, colors, integer prices, availability |
| GET | `/cart/` | Owned cart, items, count, currency, authoritative subtotal |
| POST | `/cart/items/` | `{variant, quantity, customization?: {}}`; merges same variant |
| PATCH | `/cart/items/{id}/` | `{quantity}` from 1 to 10, subject to inventory |
| DELETE | `/cart/items/{id}/` | Removes owned line; returns updated cart |
| GET | `/checkout/config/` | Demo/payment mode, enablement and shipping configuration |
| POST | `/orders/` | Contact/address, UUID idempotency key, explicit demo flag |
| GET | `/orders/` | Up to 100 orders owned by current account/session |
| GET | `/orders/{uuid}/` | Owned order snapshot and statuses |
| POST | `/orders/{uuid}/cancel/` | Cancels unpaid order and releases stock once |
| POST | `/payments/create/` | `{order_id}`; reserves stock and returns gateway order/public key |
| POST | `/payments/verify/` | `{order_id, razorpay_order_id, razorpay_payment_id, razorpay_signature}` |
| POST | `/payments/webhook/` | Exact raw provider payload and `X-Razorpay-Signature` |
| GET | `/auth/me/` | Authentication status and own email |
| POST | `/auth/register/` | `{email,password}`; validates password, signs in and merges guest records |
| POST | `/auth/login/` | `{email,password}`; Django session authentication |
| POST | `/auth/logout/` | Flushes session |
| POST | `/auth/password-reset/` | `{email}`; generic response; sends link via configured mail backend |
| POST | `/auth/password-reset/confirm/` | `{uid,token,password}`; single-use Django reset token |

Order input:

```json
{
  "full_name": "Sample Visitor",
  "email": "sample@example.test",
  "shipping_address": {
    "line1": "10 Sample Lane", "line2": "", "city": "Pune",
    "state": "Maharashtra", "postal_code": "411001", "country": "IN"
  },
  "idempotency_key": "e6fb6e32-5a2f-4ac8-9c6b-2f4dd6d84f62",
  "demo": true
}
```

Unknown client price/total fields do not affect calculations. Unsupported customization is rejected. Country is currently restricted to India, with six-digit postal validation. Shipping is explicit server configuration for gateway checkout; demo shipping is zero. Approved tax-inclusive catalog prices are required before launch; no tax engine or discounts are configured.

## States and errors

Demo: `demo_recorded / not_charged`. Gateway: order `pending_payment` and payment `pending`, then `initiated`, `paid` (order becomes `confirmed`) or `failed`. Unpaid cancellation/expiry sets `cancelled` payment status and order `cancelled`/`expired`. Full refund webhooks support `refund_pending` and `refunded`. Pending capture returns HTTP 202 and never marks paid. Closing the provider modal does not assert cancellation or payment success; refresh the authoritative order status.

Validation: 400. CSRF/authorization: 403. Scoped missing data: 404. Throttling: 429. Provider failure: 502. Missing webhook secret: 503. Unexpected exceptions return a generic 500 without secrets. Authentication attempts are throttled to 10/minute per client identity; general limits are 180 anonymous/300 authenticated requests per minute. Deploy a shared cache and edge limits for multiple workers.

Webhook event IDs are unique; absent IDs use a hash of the signed raw body. Supported events: `payment.captured`, `payment.failed`, `refund.created`, `refund.processed`. Other events acknowledge as ignored. Invalid amount, unknown order, incomplete payload, partial refund and late capture after stock release require correction/reconciliation. Refund initiation is intentionally not a public endpoint.
