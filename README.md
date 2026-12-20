# Mini Job Board

**Role-based job board where employers post jobs and track applicants, and candidates see a skill-match score, save jobs and follow each application through the hiring pipeline.**

![Next.js](https://img.shields.io/badge/Next.js-15_App_Router-000000?logo=nextdotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-6-2D3748?logo=prisma&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Neon-4169E1?logo=postgresql&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![Postman](https://img.shields.io/badge/API_tests-Newman-FF6C37?logo=postman&logoColor=white)
![Playwright](https://img.shields.io/badge/E2E-Playwright-2EAD33?logo=playwright&logoColor=white)

> **Live Demo:** Deploying Soon (Vercel + Neon PostgreSQL). Neon's free tier suspends idle databases, so the first request may take a few seconds, and up to about 30 seconds on a cold serverless start.

## 1-Click Demo Credentials

`/auth/login` has **Demo Employer** and **Demo Candidate** buttons. They call `POST /api/auth` with `type: "demo"`, which idempotently creates both accounts and, if the database has no jobs, three sample postings (DevOps, ITSM support, full-stack TypeScript).

| Role | Email | Password | Lands on |
|---|---|---|---|
| Employer | `employer@demo.jobboard.dev` | `DemoPass123!` | `/admin/dashboard` |
| Candidate | `candidate@demo.jobboard.dev` | `DemoPass123!` | `/` (job listings) |

**15-second tour:** Demo Candidate → browse jobs with skill-match % → apply with a cover note → **My Applications**. Then Demo Employer → dashboard → move the applicant `APPLIED → REVIEWING → INTERVIEW → OFFERED` → export applicants as CSV.

## Architecture

```mermaid
flowchart LR
    subgraph Browser
        UI["React UI (App Router pages)<br/>Browse, Apply, My Applications,<br/>Employer Dashboard"]
        LS["localStorage<br/>token, user, theme, savedJobs"]
    end
    subgraph Vercel["Vercel: Next.js 15"]
        RH["Route Handlers<br/>/api/auth, /api/jobs,<br/>/api/applications, /api/stats, /api/health"]
        LIB["src/lib<br/>auth (JWT + Bcrypt), validation,<br/>matching, rateLimit"]
        PR["Prisma Client"]
    end
    DB[("Neon PostgreSQL<br/>User, Job, Application")]
    subgraph CI["GitHub Actions"]
        LINT["Gitleaks, lint, build"]
        NEWMAN["Newman suite vs.<br/>Postgres 16 container"]
    end
    UI -->|fetch + Bearer JWT| RH
    UI <--> LS
    RH --> LIB
    RH --> PR --> DB
    LINT --> NEWMAN
    NEWMAN -->|API contract checks| RH
```

ADRs: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

## Key Engineering Decisions & Trade-offs

- **One Next.js app for UI and API.** Route Handlers in `src/app/api/**/route.ts` remove a second service and any CORS setup, and UI and API share types. Long-running background work is limited by serverless constraints.
- **Integrity in the database, ownership in the handler.** A unique `(jobId, candidateId)` constraint blocks duplicate applications (`409 Conflict`). `PATCH`/`DELETE /api/jobs` and `PATCH /api/applications` check that the caller owns the job, which closes the IDOR hole the original version had.
- **Stateless JWT stored in `localStorage`.** No session store is needed on serverless. The trade-off is XSS exposure and no early token revocation.
- **Saved jobs and theme stay client-side.** Bookmarks avoid a schema change but don't sync across devices and can go stale if a job is edited.
- **Contract tests and browser tests are separate layers.** Newman checks the REST contract against a real Postgres container in CI; Playwright (`e2e/`) checks the candidate and employer flows in a browser.
- **In-memory rate limiting** (`src/lib/rateLimit.ts`, 60 auth requests/min per IP) is per serverless instance, so it is a speed bump, not a guarantee.

## Local Quick Start

```bash
cp .env.example .env              # DATABASE_URL, JWT_SECRET
docker compose up --build -d      # Postgres 16 + app on http://localhost:3000
npx prisma db push                # with DATABASE_URL pointing at localhost:5432
# open http://localhost:3000/auth/login and click a demo button
```

## API & Observability Endpoints

| Endpoint | Purpose |
|---|---|
| `GET /api/health` | Runs `SELECT 1`; returns `503` if the database is unreachable |
| `GET /openapi.json` | OpenAPI 3.0 spec (served from `public/`) |
| `GET /api/stats` | Job and application funnel counts |
| `GET /api/applications/export` | Employer applicants as CSV (Power BI / HR) |
| `POST /api/auth` | `type: signup`, `login` or `demo` |

## Tests

```bash
npm run lint && npm run build
npx newman run postman/mini-job-board.postman_collection.json --env-var "baseUrl=http://localhost:3000"
npx playwright test               # needs DATABASE_URL, JWT_SECRET and the schema pushed
```

## Free Cloud Deployment

1. **Neon:** create a database and copy the pooled `DATABASE_URL`.
2. **Schema:** run `npx prisma db push` once against Neon.
3. **Vercel:** import the repo, set `DATABASE_URL` and `JWT_SECRET`, deploy.
