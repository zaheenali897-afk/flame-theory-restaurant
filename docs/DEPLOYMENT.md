# Deployment

| Service | Name |
| --- | --- |
| GitHub | `flame-theory-restaurant` |
| Vercel | `flame-theory`, region Singapore, next to the database. Live at https://flame-theory-peach.vercel.app |
| Neon | `flame-theory-production` |
| Supabase Storage | bucket `flame-theory-media` |

A push to `main` deploys. `scripts/vercel-build.mjs` applies migrations, adds starter content if the database is empty, then builds. Preview builds never run migrations. Previews use the Neon branch `preview`, a separate copy with test data only, through their own `DATABASE_URL` in Vercel. After a schema change, run `npm run db:migrate` with that branch's address.

## Environment variables

Set these in Vercel for **Production**. `.env.example` explains each one.

| Variable | Needed | Secret |
| --- | --- | --- |
| `DATABASE_URL` | Yes, pooled | Yes |
| `DIRECT_URL` | Yes, direct | Yes |
| `SETUP_TOKEN` | Until the owner exists | Yes |
| `NEXT_PUBLIC_SITE_URL` | With your own domain | No |
| `SUPABASE_URL`, `SUPABASE_BUCKET` | For Supabase uploads | No |
| `SUPABASE_SERVICE_ROLE_KEY` | For Supabase uploads | **Yes**, server only |
| `RESEND_API_KEY`, `EMAIL_FROM` | For email | Key is |

## Connect Supabase Storage

1. Create a Supabase project used only by Flame Theory.
2. In Storage, create a **public** bucket called `flame-theory-media`. Allow `image/webp` only.
3. Add no write policies. The server uploads with the service-role key; browsers never do.
4. Put `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in Vercel yourself, then redeploy.

New uploads go to Supabase. Earlier uploads stay in Postgres and keep working.

## First run

1. Open `/admin/setup` and create the owner with the `SETUP_TOKEN` value from Vercel. The page closes for good afterwards.
2. Remove `SETUP_TOKEN` from Vercel.
3. Work through "Before you open" on the admin overview.

## Going back

In Vercel, promote an earlier deployment. Migrations are not undone, so for data use a Neon restore point.

## End-to-end tests

They create accounts and orders, so they only run on a database with `e2e` in its name. Playwright and Chromium must be installed.

```bash
export DATABASE_URL="postgresql://…/flame_e2e" SETUP_TOKEN="e2e-setup-token-0123456789" INSECURE_COOKIES=1 NEXT_PUBLIC_SITE_URL="http://localhost:3200"
```
```bash
rm -rf .next/cache/fetch-cache && npm run db:migrate && npm run db:seed && npx next start -p 3200
```

Then, in a second terminal with the same variables:

```bash
npm run test:e2e
```
