# Security Policy

## Supported Versions

| Version | Supported |
|---|---|
| `main` branch / current production deployment | Yes |
| Older commits, tags and forks | No |

This is a portfolio project maintained by one person. Fixes land on `main` only.

## Secret Management

- Secrets are read from environment variables: `DATABASE_URL` and `JWT_SECRET`. Placeholders live in `.env.example`; real `.env` files are git-ignored and must never be committed.
- Production values are set in the Vercel dashboard. CI uses throwaway placeholder values against a disposable Postgres container.
- The 1-click demo accounts (`employer@demo.jobboard.dev`, `candidate@demo.jobboard.dev`) are intentionally public and hold sample data only. Never reuse their password elsewhere.
- Every push is scanned with Gitleaks in CI (`.github/workflows/ci.yml`). If a secret is exposed, rotate it first, then remove it from history.

## Security Controls in Place

- Bcrypt password hashing and signed JWTs verified in every protected Route Handler.
- Role checks (`EMPLOYER` / `CANDIDATE`) and ownership checks on job and application mutations (IDOR prevention).
- Input validation in `src/lib/validation.ts`; duplicate applications blocked by a unique database constraint.
- Rate limiting on `/api/auth` (60 requests/min per IP, per instance).
- API contract tests (Newman) run in CI on every push.

## Reporting a Vulnerability

Please **do not open a public issue**. Report privately by either:

- GitHub: **Security → Report a vulnerability** on this repository (private vulnerability reporting), or
- Email: [vihangapalliyage@gmail.com](mailto:vihangapalliyage@gmail.com) with the subject `SECURITY: mini-job-board`.

Include the affected endpoint or file, reproduction steps and the impact you observed. You can expect an acknowledgement within 3 business days and a status update within 14 days (best effort). Please give a reasonable window to fix the issue before public disclosure. Testing must stay within your own local deployment or the public demo accounts; do not run denial-of-service or data-destructive tests against the live demo.
