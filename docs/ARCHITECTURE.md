# Architecture notes

## Shape of the system

```text
Browser
  ├─ URL-driven catalogue ──> App Router server page ──> commerce domain
  ├─ related products ──────> POST /api/graphql ────────> commerce domain
  └─ checkout commands ─────> REST quote/order routes ─> validation + pricing
```

The domain (`lib/commerce`) owns product fixtures, catalogue queries, money calculations, stock rules, and Zod contracts. Framework routes adapt HTTP input and output; UI components do not establish pricing authority.

## Why GraphQL and REST coexist

GraphQL is used for flexible catalogue reads and demonstrates a consumer-facing schema. The server-rendered catalogue calls the domain directly to avoid a loopback HTTP request. REST is used for delivery and order commands because their validation, status codes, conflict behavior, and idempotency header are clearer as explicit operations.

This is an intentional boundary demonstration, not a claim that two protocols are always necessary for a store of this size.

## Checkout invariants

1. The browser submits only product identity and quantity; it cannot set a price.
2. Duplicate product lines are aggregated before the stock and per-product quantity checks.
3. Country-specific postal formats are enforced at the API contract.
4. A delivery quote is bound in the UI to `country | normalized postal code | subtotal` and becomes unusable when any part changes.
5. The server recalculates subtotal, delivery, illustrative tax, and total in integer cents.
6. Reusing an idempotency key with the same validated payload replays the receipt; using it with changed input returns `409 Conflict`.

## Runtime boundaries

The primary runtime is official Next.js on Node using standalone output in `.next-official`. The portfolio-hosted runtime is built separately with Vinext and Vite for Cloudflare Workers compatibility. Both compile the same application source, but runtime equivalence is not assumed; CI builds both paths and browser coverage targets the canonical Next development runtime.

The Sites build also registers two feature-detected WebMCP tools for supported clients: reading the shopping bag and adding a known catalogue item. They are progressive enhancement and do not control checkout submission.

## Production evolution

Replace fixture and process-local adapters without changing the UI contracts:

- products/search: indexed catalogue service with cache invalidation;
- cart: authenticated durable cart with optimistic concurrency;
- quotes: carrier/tax adapters with expiry and signed quote identifiers;
- orders: transactional database, durable idempotency table, inventory reservation, payment intent, and outbox;
- platform: authentication, rate limiting, secrets management, structured logs, traces, metrics, alerting, data retention, and threat modeling.

The current app avoids writing address data, but real deployment would still require a privacy review because the request is processed transiently.
