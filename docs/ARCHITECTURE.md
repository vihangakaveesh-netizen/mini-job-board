# mini-job-board Architecture

Role-based job board (Employer / Candidate) built on the Next.js 15 App Router, Prisma and Neon PostgreSQL, with an API contract suite run by Newman in CI.

## System Diagram

```mermaid
flowchart LR
    subgraph Client["Browser"]
        UI["React UI (App Router pages)<br/>Browse, Apply, My Applications,<br/>Employer Dashboard"]
        LS["localStorage<br/>token, user, theme, savedJobs"]
    end

    subgraph Vercel["Vercel (Next.js 15)"]
        RH["Route Handlers<br/>/api/jobs, /api/applications,<br/>/api/auth, /api/stats, /health"]
        LIB["src/lib<br/>auth (JWT), validation,<br/>matching, rateLimit"]
        PRISMA["Prisma Client"]
    end

    DB[("Neon PostgreSQL<br/>User, Job, Application")]

    subgraph CI["GitHub Actions"]
        BUILD["lint + build"]
        NEWMAN["Newman<br/>Postman collection"]
    end

    UI -->|fetch + Bearer JWT| RH
    UI <--> LS
    RH --> LIB
    RH --> PRISMA
    PRISMA --> DB
    BUILD --> NEWMAN
    NEWMAN -->|API contract checks| RH
```

## Architecture Decision Records

### ADR-1: Next.js App Router with Route Handlers instead of a separate API service

- **Status:** Accepted
- **Context:** The app is small, and the free deployment target is a single Vercel project.
- **Decision:** Serve UI and REST endpoints from one Next.js 15 codebase. Endpoints live in `src/app/api/**/route.ts`.
- **Consequences:** One deployment and no CORS configuration. API and UI share TypeScript types. Long-running or background work is limited by serverless constraints.

### ADR-2: PostgreSQL (Neon) with Prisma

- **Status:** Accepted
- **Context:** The data is relational (users own jobs, candidates apply to jobs) and needs a unique constraint on `(jobId, candidateId)` to prevent duplicate applications.
- **Decision:** Use Neon's free PostgreSQL tier with Prisma for schema, migrations and typed queries. The `ApplicationStatus` enum (`APPLIED`, `REVIEWING`, `INTERVIEW`, `OFFERED`, `REJECTED`) is the single source of truth for the hiring pipeline.
- **Consequences:** Integrity is enforced by the database. Neon cold starts add latency to the first request after idle time.

### ADR-3: Stateless JWT authentication with role checks in handlers

- **Status:** Accepted
- **Context:** Two roles (`EMPLOYER`, `CANDIDATE`) need different permissions, and the deployment is serverless.
- **Decision:** Issue signed JWTs at login and verify them in each handler via `getAuthUser`. Passwords are hashed with Bcrypt. Handlers check role and ownership (for example, only the job owner can change an application status). Inputs are validated in `src/lib/validation.ts`.
- **Consequences:** No server-side session store is needed. Tokens are kept in `localStorage`, so the app must avoid XSS vectors, and tokens cannot be revoked before they expire.

### ADR-4: Client-side preferences in localStorage, and Newman for API contract testing

- **Status:** Accepted
- **Context:** Saved-job bookmarks and the dark/light theme are personal conveniences. They do not need server persistence, and adding tables for them would change the database schema.
- **Decision:** Store `savedJobs` (a snapshot of job id, title, company, location, type and salary) and `theme` in `localStorage`. Apply the theme through a `dark` class on `<html>`, set by an inline script before first paint. Verify the REST contract (`/api/*`, `/health`) with a Newman run of the Postman collection in CI, alongside lint and build.
- **Consequences:** Bookmarks are per browser and do not sync across devices. A saved job's snapshot can become stale if the job is edited or deleted. CI catches API regressions without a browser.
