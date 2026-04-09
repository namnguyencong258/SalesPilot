# SalesPilot CRM

SalesPilot CRM is a full-stack TypeScript portfolio project that demonstrates a modern CRM workflow with authentication, role-based authorization, operational dashboards, auditability, and practical sales logic beyond basic CRUD.

## Highlights

- Role-based access control (`admin`, `manager`, `viewer`)
- JWT auth with access/refresh token rotation
- CRM modules for leads, contacts, deals, and deal timelines
- Business logic for lead qualification and deal stage transitions
- Operational dashboard with conversion and pipeline intelligence
- Audit logs with CSV export
- CI pipeline for lint, test, and build

## Tech Stack

- Frontend: React, Vite, Tailwind CSS, TanStack Query
- Backend: Node.js, Express, TypeScript, Zod
- Database: MySQL, Prisma ORM
- Tooling: npm workspaces, ESLint, Vitest, GitHub Actions

## Monorepo Structure

```text
.
├── apps/
│   ├── web/        # React client
│   └── api/        # Express API + Prisma
├── packages/
│   └── shared/     # Shared contracts/types
└── README.md
```

## Core Product Logic

### Lead Management

- Lead lifecycle: `new` -> `contacted` -> `qualified` / `unqualified`
- Lead score (`0-100`) and temperature (`hot`, `warm`, `cold`)
- Follow-up scheduling with overdue tracking
- Duplicate lead prevention by email

### Deal Workflow

- Pipeline stages: `new` -> `qualified` -> `proposal` -> `won` / `lost`
- Forward-only stage transitions (no backward movement)
- Cannot close as `won/lost` without at least one timeline activity
- Deal creation from lead is allowed only when lead status is `qualified`

### Dashboard Intelligence

- Total leads, deals, won deals, win rate
- Overdue follow-ups
- Stale deals (inactive opportunities)
- Weighted pipeline value (stage-probability adjusted)
- Monthly forecast value (weighted by close-date window)

### Auditability

- Audit log entries for critical mutations
- Audit log filtering and CSV export

## API Conventions

- Base path: `/api/v1`
- Health endpoint: `GET /api/v1/health`
- Response format:
  - `success: boolean`
  - `data?: T`
  - `meta?: object`
  - `error?: { code: string; message: string }`

## Quick Start

### 1) Install dependencies

```bash
npm install
```

### 2) Configure environment

```bash
cp apps/api/.env.example apps/api/.env
```

Optional web env override:

```bash
cp apps/web/.env.example apps/web/.env
```

Required API env values in `apps/api/.env`:

- `DATABASE_URL`
- `JWT_ACCESS_SECRET`
- `JWT_REFRESH_SECRET`

For local Docker Compose, MySQL host mapping is `3307:3306`, so `DATABASE_URL` should point to port `3307`.

### 3) Start MySQL (Docker recommended)

```bash
docker compose up -d
```

### 4) Apply schema and seed demo data

```bash
npm run prisma:generate -w @crm/api
npm run prisma:migrate -w @crm/api
npm run prisma:seed -w @crm/api
```

### 5) Run applications

```bash
npm run dev:api
npm run dev:web
```

- Web: `http://localhost:5173`
- API: `http://localhost:4000`

## Demo Account

- Email: `admin@crm.local`
- Password: `Admin123!`

## Feature Walkthrough

### Dashboard

- Track top-line metrics and operational risk:
  - conversion, overdue follow-ups, stale deals, weighted pipeline, monthly forecast.

### Leads

- Create and qualify leads.
- Use `Follow-up +3d` to reschedule outreach quickly.
- Promote qualified leads to deal creation using `Create deal`.

### Contacts

- Maintain contact records linked to leads.
- Use this tab as a cleaner communication layer for active opportunities.

### Deals

- Create deals and optionally link them to lead/contact.
- Advance deals through pipeline with built-in stage validation rules.
- Use timeline activities to keep a complete engagement history.

### Audit Logs

- Review mutation history for compliance and debugging.
- Export filtered logs to CSV.

## Scripts

Run from repository root:

```bash
npm run dev:web
npm run dev:api
npm run build
npm run lint
npm run test
```

### Prisma scripts (`@crm/api`)

```bash
npm run prisma:generate -w @crm/api
npm run prisma:migrate -w @crm/api
npm run prisma:deploy -w @crm/api
npm run prisma:seed -w @crm/api
```

## Testing

- Web: Vitest unit tests (validator coverage)
- API:
  - Health test always runs
  - Integration tests run in CI, or locally with:

```bash
RUN_INTEGRATION_TESTS=1 npm run test -w @crm/api
```

## CI

GitHub Actions workflow (`.github/workflows/ci.yml`) runs:

1. Install dependencies
2. Prisma generate + migrate deploy + seed
3. Lint
4. Test
5. Build

## Deployment Notes

- Frontend (Vercel or equivalent):
  - Build `apps/web`
  - Set `VITE_API_URL` to deployed API base (for example `https://api.example.com/api/v1`)
- Backend (Render or equivalent):
  - Build/start `apps/api`
  - Set `DATABASE_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`
  - Run `prisma migrate deploy` during deploy
- Database:
  - Use managed MySQL and update `DATABASE_URL` accordingly

## Status

SalesPilot CRM is MVP-complete for portfolio demonstration with implemented business logic, polished UI, tests, and CI automation.
