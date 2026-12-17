# Mini Job Board

A small full-stack job board. Users sign up, log in, post jobs, and delete jobs. Anyone can browse jobs and filter them by location and job type. The API and UI live in one Next.js app.

## Features

- Sign up and log in with a JWT (JSON Web Token) returned by the API
- Public job listing with `location` and `jobType` filters and `skip` / `take` pagination
- Authenticated users can create and delete jobs
- Passwords are hashed with bcrypt
- Admin dashboard under `/admin`. Middleware requires a valid token for these routes.

## Tech stack

| Area | Technology |
|---|---|
| Framework | Next.js 15 (App Router, API route handlers), React 19, TypeScript |
| Database | PostgreSQL (Supabase) through Prisma ORM |
| Auth | JWT (`jsonwebtoken`), bcrypt |
| Styling | Tailwind CSS 4 |
| Hosting | Vercel |

## Getting started

Prerequisites: Node.js 18 or later and a PostgreSQL database (a free Supabase project works).

1. Install dependencies. The `postinstall` script runs `prisma generate`.

   ```bash
   npm install
   ```

2. Create `.env` from the template and fill in your values.

   ```bash
   cp .env.example .env
   ```

3. Create the tables.

   ```bash
   npx prisma db push
   ```

4. Start the dev server and open <http://localhost:3000>.

   ```bash
   npm run dev
   ```

5. Create an account on the sign-up page, then log in to reach the dashboard.

## Environment variables

| Name | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Secret used to sign and verify tokens. Use a long random value. |

## API

| Method | Route | Auth | Description |
|---|---|---|---|
| POST | `/api/auth` | No | Body `{ type: "signup", name, email, password }` or `{ type: "login", email, password }`. Returns `{ token }`. |
| GET | `/api/jobs?location=&jobType=&skip=0&take=10` | No | List jobs, newest first. |
| POST | `/api/jobs` | Bearer token | Body `{ title, company, location, jobType, description }`. |
| DELETE | `/api/jobs` | Bearer token | Body `{ id }`. |

Send the token as `Authorization: Bearer <token>`.

## Data model

`User` (id, name, email, password) has many `Job` (id, title, company, location, jobType, description, createdAt, postedBy). See `prisma/schema.prisma`.

## Screenshots

| Login | Register | Dashboard |
|---|---|---|
| ![Login](frontend/login.png) | ![Register](frontend/register.png) | ![Dashboard](frontend/dashboard.png) |

Postman checks of the API are in the `postman/` folder (register, login, add job, view jobs, delete job).

## Known limitations

- Any logged-in user can delete any job. There is no ownership check on `DELETE /api/jobs`.
- There is no rate limiting on the auth endpoint.
- The `/admin` middleware reads the token from the `Authorization` header, so it protects API calls but not a plain browser page load.

## Scripts

| Command | Action |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run build` | Production build |
| `npm start` | Run the production build |
| `npm run lint` | Lint the code |
