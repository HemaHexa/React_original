# REMIC Intelligence Platform

Enterprise REMIC document intelligence workspace for reviewing extracted securitization fields, mappings, analytics, and AI-assisted analysis.

## Prerequisites

- Node.js 20+ (Node 24 recommended)
- [pnpm](https://pnpm.io/installation) 9+
- Local REMIC API running at **http://localhost:8000** (FastAPI; see `/docs`)

## Setup

```bash
pnpm install
```

## Run

Start your REMIC backend on port 8000, then:

```bash
pnpm run dev:web   # http://localhost:5173
```

Or:

```bash
pnpm --filter @workspace/remic-intelligence run dev
```

The Vite dev server proxies `/api` to `http://localhost:8000` by default (`API_URL` overrides the target).

Open http://localhost:5173.

### Integrated live endpoints

| Area | Endpoints |
| --- | --- |
| Overview | `GET /api/db`, `GET /api/db/deals` |
| Document upload / load | `GET /api/files`, `POST /api/db/init`, `POST /api/db/load` |
| Extract review | `GET /api/db/deals`, `GET /api/files/json/{file}`, `GET /api/db/extracts/{file}` |
| Field mappings | `GET /api/files/json/{file}` |
| Visualizations | `GET /api/db/deals/{id}/tranches`, `/wal`, `/pac` |
| Analyst assistant | `GET /api/db/deals`, `POST /api/chat` |

## Other scripts

| Command | Description |
| --- | --- |
| `pnpm run typecheck` | Typecheck all packages |
| `pnpm run build` | Typecheck + build all packages |

## Project layout

- `remic-intelligence/` — React/Vite frontend (talks to localhost:8000)
- `lib/api-spec/` — Legacy OpenAPI contract
- `lib/api-client-react/` — Legacy generated React Query client
- `lib/api-zod/` — Legacy generated Zod schemas
