# Mini Job Board

Full-stack **Next.js 15 + TypeScript + Prisma + PostgreSQL** job board with role-based access control (`EMPLOYER` vs. `CANDIDATE`), end-to-end **Application Tracking**, ownership-verified mutations, and **automated Postman/Newman CI validation**.

## Key Features

- **Role-Based Access Control:** Separate Employer and Candidate workflows with JWT auth (`src/lib/auth.ts`).
- **1-Click Recruiter Demo Accounts:** Instant **Demo Employer** and **Demo Candidate** sign-in buttons on `/auth/login` that idempotently seed sample jobs.
- **Full Application Tracking:** Candidates apply with cover notes and track status (`APPLIED → REVIEWING → INTERVIEW → OFFERED → REJECTED`); Employers manage postings and update applicant statuses on `/admin/dashboard`.
- **Security Hardening:** Strict input validation (`src/lib/validation.ts`), duplicate-application guards (`409 Conflict`), and ownership checks on `PATCH`/`DELETE /api/jobs` and `PATCH /api/applications` (preventing IDOR).
- **Automated API Validation (Postman + Newman):** 11-step integration test suite (`postman/mini-job-board.postman_collection.json`) executed in GitHub Actions against a real PostgreSQL container.

## Quick Start (Docker Compose)

```bash
docker compose up --build
```

Then push the Prisma schema in another terminal:

```bash
npx prisma db push
```

Open `http://localhost:3000`.

## Running the Newman API Suite Locally

```bash
npx newman run postman/mini-job-board.postman_collection.json --env-var "baseUrl=http://localhost:3000"
```

## Free Cloud Deployment (Vercel + Neon PostgreSQL)

1. **Neon (Free PostgreSQL):** Create a database and copy the pooled `DATABASE_URL`.
2. **Schema Push:** Run `npx prisma db push` once against your Neon `DATABASE_URL`.
3. **Vercel (Hobby Free):** Import this repository, set `DATABASE_URL` and `JWT_SECRET` in Project Environment Variables, and deploy.
