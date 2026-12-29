# Northstar Commerce

![Northstar Supply catalogue still life](public/og.png)

Northstar Commerce is a portfolio application by Ilia Yasau. It uses a fictional storefront to demonstrate senior full-stack engineering decisions without presenting demo data, integrations, or scale as production experience.

The app includes a server-rendered catalogue, shareable search/filter/sort/pagination state, product details, a persistent browser cart, address-aware delivery quotes, and a validated order-confirmation flow. Prices, inventory, reviews, carriers, taxes, and fulfilment are fixtures; no payment is taken and customer details are not stored.

## Screenshots

![Northstar storefront catalogue](docs/screenshots/catalogue-desktop.png)

[View the checkout screen](docs/screenshots/checkout-desktop.png). Both screenshots show the local production build with fictional demo data.

## Stack and runtime

| Concern           | Implementation                                                        |
| ----------------- | --------------------------------------------------------------------- |
| UI                | React 19, TypeScript, Tailwind CSS, Base UI primitives                |
| Application       | Official Next.js 16 App Router, Server and Client Components          |
| Read boundary     | GraphQL catalogue endpoint and client recommendations                 |
| Command boundary  | REST delivery quote and order endpoints with Zod validation           |
| Quality           | Oxlint, TypeScript, Vitest, Playwright, axe-core                      |
| Packaging         | Official Next.js standalone output and a multi-stage Docker image     |
| Portfolio hosting | Vinext/Vite adapter targeting Cloudflare Workers through OpenAI Sites |

The source is an official Next.js App Router application. `npm run build:next` is the canonical Node production build. `npm run build` is a separate Vinext compatibility build used only for the Cloudflare Workers-hosted portfolio preview; it is not described as the official Next.js runtime.

## Run locally

Requirements: Node.js 22.13 or newer and npm.

```bash
npm ci
copy .env.example .env.local # use: cp .env.example .env.local on macOS/Linux
npm run dev:next
```

Open `http://localhost:3000`. The only public environment value is `NEXT_PUBLIC_SITE_URL`, used for canonical metadata.

Production-mode Node build:

```bash
npm run build:next
npm run start:next
```

To verify the same standalone artifact that Docker runs, copy the static assets into it and start the generated server (Bash):

```bash
npm run build:next
artifact=.next-official/standalone
mkdir -p "$artifact/public" "$artifact/.next-official/static"
cp -R public/. "$artifact/public/"
cp -R .next-official/static/. "$artifact/.next-official/static/"
HOSTNAME=127.0.0.1 PORT=3100 node "$artifact/server.js"
```

In a second terminal, check the deployed HTTP surface rather than importing the route handlers:

```bash
curl -fsS http://127.0.0.1:3100/api/health
curl -fsS -o /dev/null http://127.0.0.1:3100/
curl -fsS -o /dev/null http://127.0.0.1:3100/og.png
```

The health endpoint should return `{"status":"ok","service":"northstar-commerce"}`. To check bundling as well, load the storefront on port 3100 and confirm its CSS and scripts under `/_next/static/` load. These checks cover the Node artifact only, not the separate Workers build or any live commerce integration.

Container build:

```bash
docker compose up --build
```

## Quality gates

```bash
npm run lint
npm run typecheck
npm test
npm run test:e2e
npm run build:next
npm run build
```

The Vitest suites cover catalogue query behavior, validation, trusted pricing, duplicate-line aggregation, stock limits, idempotent replays, malformed input, GraphQL errors, and REST failure contracts. Playwright exercises search and the full checkout path; axe-core scans the search results page. Manual browser checks cover mobile layout, invalid/valid postal codes, and stale quote invalidation after cart changes.

GitHub Actions runs linting, type checking, unit/contract tests, both production builds, and Chromium end-to-end checks on pushes and pull requests. The container-release workflow is deliberately gated: it publishes a GHCR image only for a `v*` tag or an explicit manual dispatch.

## API examples

GraphQL catalogue query:

```bash
curl -X POST http://localhost:3000/api/graphql \
  -H "Content-Type: application/json" \
  -d '{"query":"{ products(pageSize: 3, query: \"lamp\") { items { slug name priceCents } totalItems } }"}'
```

Delivery quotes and orders use `POST /api/delivery/quote` and `POST /api/orders`. Order requests require an `Idempotency-Key` header. The server rejects client-supplied prices and calculates totals from trusted fixture data.

## Design decisions and boundaries

- URL search parameters are the source of truth for catalogue discovery, keeping result pages shareable and server-rendered.
- The domain layer is pure TypeScript. The UI uses it directly for SSR, while GraphQL represents an external read contract and REST represents commands.
- Money is integer cents. Cart lines are aggregated before stock validation, preventing duplicate-line quantity bypasses.
- Delivery options are valid only for the address and subtotal that produced them. A changed basket or destination requires a fresh quote.
- The local cart stores product slugs and quantities only. Checkout address details are validated in memory and omitted from the receipt.
- Order replay protection is intentionally process-local: up to 200 receipts for 15 minutes. New requests receive `503 Service Unavailable` with `Retry-After` when all slots are occupied; existing keys retain replay protection until their expiry. It demonstrates request semantics, not durable exactly-once execution across instances.

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and the in-app `/architecture` page for the system boundary and production evolution path.

## Demo limitations

Northstar Supply is fictional. The catalogue fixtures, stock, reviews, fixed delivery services, 13%/8% illustrative tax rules, and order references are demo data. There is no database, payment processor, identity provider, rate limiter, fraud system, tax engine, carrier API, email, analytics, or fulfilment side effect. A production implementation would add durable storage, transactional inventory, a payment boundary, an outbox, privacy controls, observability, and load/security testing.

## Project scope

Northstar Commerce is a standalone portfolio exercise. No employer, client, proprietary, or NDA-bound code is represented here.
