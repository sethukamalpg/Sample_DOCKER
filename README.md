# Taskflow CRUD app

A basic authenticated CRUD app built with React, Vite, Node.js, Express, and Supabase.
Supabase Auth manages accounts and sessions. Supabase Postgres stores tasks with Row Level Security.

## Run locally

```bash
npm install
npm run dev
```

Open the Vite URL shown in the terminal (usually `http://localhost:5173`). The Express API runs on `http://localhost:3001`.

Create an account from the login page.

## Supabase setup

Run [supabase/schema.sql](supabase/schema.sql) in the Supabase SQL Editor. The project URL and publishable/anon key are configured in `.env.local` for local development.

## API

The React app uses Supabase directly:

- `supabase.auth.signUp()` — create an account
- `supabase.auth.signInWithPassword()` — sign in
- `supabase.auth.signOut()` — sign out
- `supabase.from("items")` — create, read, update, and delete the signed-in user's tasks

Valid statuses are `open`, `in-progress`, and `done`. Run `npm run build` to create the production frontend bundle.

## Tests

Run the Jest component tests and production build with:

```bash
npm test
npm run build
```

## GitHub Actions deployment

The workflow in `.github/workflows/deploy.yml` runs tests and builds on pull requests and pushes to `main`. A successful push to `main` also deploys over SSH to `/root/sample_docker`.

Configure these repository secrets in GitHub:

- `VPS_HOST` — VPS hostname or IP address
- `VPS_USERNAME` — SSH user
- `VPS_SSH_KEY` — private SSH key authorized on the VPS

The VPS must have this repository checked out at `/root/sample_docker`, with Docker Compose installed and the GitHub Actions SSH key authorized.
