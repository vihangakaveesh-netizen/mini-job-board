## Change Request Summary

<!-- One or two sentences: what changes and who is affected. Link the ticket / issue. -->

**Ticket / Issue:** 

## Change Type

- [ ] **CR** (Change Request: planned change to existing behaviour or configuration)
- [ ] **Feature** (new capability)
- [ ] **Bugfix** (defect correction)
- [ ] **KTLO** (keep-the-lights-on: dependency bumps, maintenance, docs, CI)

**Risk:** [ ] Low  [ ] Medium  [ ] High

## Root Cause / Motivation

<!-- Bugfix: what failed, why, and how this change prevents it. CR / Feature: the business or operational reason. -->

## Impact Assessment

- [ ] API contract change (`src/app/api/**/route.ts`) — `public/openapi.json` updated
- [ ] Prisma schema change (`prisma/schema.prisma`)
- [ ] Authorization / ownership checks touched (role or IDOR guards)
- [ ] New or changed environment variables (documented in `.env.example`)
- [ ] UI only

## Automated Validation Checklist

- [ ] **Lint + build:** `npm run lint && npm run build` passes
- [ ] **Schema:** `npx prisma validate` passes
- [ ] **Postman / API validation:** `npx newman run postman/mini-job-board.postman_collection.json --env-var "baseUrl=http://localhost:3000"` passes (also runs in CI against Postgres 16)
- [ ] **E2E:** `npx playwright test` passes
- [ ] **Security / secrets:** Gitleaks CI job green; no `.env`, `DATABASE_URL` or `JWT_SECRET` committed
- [ ] **Observability:** `GET /api/health` returns `200 {"status":"ok","database":"connected"}` after deploy

## Evidence

<!-- Screenshots, Newman summary, or log excerpts. -->

## Rollback Plan

<!-- Fill in the exact steps for this change. Defaults: -->

1. **App (Vercel):** promote the previous production deployment (Instant Rollback), or `git revert <sha>` and push.
2. **Database (Neon):** `prisma db push` changes are not versioned. Before a destructive schema change, create a Neon branch or snapshot and record it here: . Roll back by restoring that branch.
3. **Verify after rollback:** `/api/health` 200, demo employer and candidate logins work, Newman suite green.

## Post-Deployment Verification

- [ ] Demo Employer and Demo Candidate logins work on the live site
- [ ] portfolio-hub status badge shows `UP`
