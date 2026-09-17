# REMIC Intelligence Platform

An enterprise REMIC document intelligence workspace for reviewing extracted securitization fields, mappings, analytics, and AI-assisted analysis.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string for the shared database package; the current REMIC API uses an in-memory mock data store as requested.

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `artifacts/remic-intelligence/` — React/Vite application with the dashboard, extract review, field mapping review, and analyst assistant routes.
- `artifacts/api-server/src/routes/remic.ts` — in-memory REMIC deal, extract, mapping, dashboard, and chat API.
- `lib/api-spec/openapi.yaml` — source of truth for the typed REMIC API contract.
- `attached_assets/177oc.llm.fields_1789535624090.json` — uploaded field schema and Series 177 extraction used to ground the mock data.

## Architecture decisions

- The first deal detail is grounded in the uploaded Freddie Mac Series 177 extract, including the ten extracted classes, coupons, principal types, CUSIPs, dates, and source references.
- Extract Review uses the uploaded Freddie Mac Series 4 PDF, its OCR text, and the 63-field LLM extraction payload for the document/text/JSON comparison workspace.
- The API remains in-memory for this first build so the full review experience works without introducing persistence before the extraction pipeline is connected.
- OpenAPI is the single API contract and generated React Query/Zod helpers are used by both the frontend and backend.

## Product

- Overview dashboard with portfolio metrics, processing volume, issuer mix, mortgage mix, and recent deal activity.
- Extract review workbench with document preview, extracted-text comparison, field selection, confidence/source context, and extracted-content vs. normalized-JSON mapping.
- Mapping review with mapped/pending quality states and source-to-normalized field relationships.
- Dedicated visualizations page for processing volume, issuer mix, pool balance distribution, and collateral mix.
- Analyst assistant with mocked grounded answers, confidence, citations, and retrieved record context.

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

_Populate as you build — sharp edges, "always run X before Y" rules._

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
