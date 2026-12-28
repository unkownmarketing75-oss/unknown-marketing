# UNKNOWN Marketing Solution

Marketing agency website — Next.js (App Router), Supabase, Cloudinary, motion system.

## Stack

- Next.js 16 + React 19 + TypeScript + Tailwind CSS 4
- Supabase (Postgres CMS + inquiries)
- Cloudinary (media uploads)
- GSAP ScrollTrigger, Framer Motion, Lenis

## Quick start (no keys required)

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Without DB keys the CMS uses local `data/cms.json` (gitignored).  
With `DATABASE_URL` set, Admin content persists in Postgres (recommended for Vercel).

Admin CMS: [http://localhost:3000/admin](http://localhost:3000/admin)  
Locally the owner password defaults to `unknown-admin`. In production there is no default:
sign-in stays off until both `ADMIN_DEMO_PASSWORD` and `ADMIN_SECRET` are set.

Sign in with the owner password (email left empty) to create staff accounts under
**Settings → Staff accounts**.

### Upgrading an existing deployment

1. Back up the database.
2. Apply the schema: paste all of [`supabase/schema.sql`](supabase/schema.sql) into the
   Supabase SQL Editor and run it (safe to run again).
3. Set `ADMIN_DEMO_PASSWORD` and a long random `ADMIN_SECRET` on Vercel.
4. Deploy.

Lead tracking updates, staff accounts and history need step 2. Staff accounts and history
also need `DATABASE_URL` (they are not available with the Supabase JS client alone).

## Environment

Copy `.env.example` → `.env.local` (same variables on Vercel):

```env
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=

DATABASE_URL=

ADMIN_DEMO_PASSWORD=
ADMIN_SECRET=

# Optional new-lead alerts
LEAD_WEBHOOK_URL=
RESEND_API_KEY=
LEAD_NOTIFY_TO=
LEAD_NOTIFY_FROM=
```

### Database (required for production / Vercel)

1. Set `DATABASE_URL` to your Postgres/Supabase **pooler** connection string
2. Run [`supabase/schema.sql`](supabase/schema.sql) once (creates isolated schema `unknown_marketing` — safe on shared DBs)
3. Set Cloudinary + admin vars on Vercel

Optional: `NEXT_PUBLIC_SUPABASE_*` / `SUPABASE_SERVICE_ROLE_KEY` if you prefer the Supabase JS client instead of `DATABASE_URL`.

### Cloudinary

1. Create a cloud at [cloudinary.com](https://cloudinary.com)
2. Add cloud name, API key, and secret
3. Use **Admin → Media** for signed uploads

## Brand assets

Transparent logos live in `public/brand/`.

Colors: Charcoal `#212121`, Sand `#EBE4DE`, Blush `#F0DBD6`, Nude `#BF9990`, Mist `#B2B2B2`.

## Routes

| Path | Page |
|------|------|
| `/` | Home |
| `/about` | About |
| `/services`, `/services/[slug]` | Services hub + detail |
| `/work`, `/work/[slug]` | Work + case study |
| `/industries`, `/industries/[slug]` | Industries |
| `/thinking`, `/thinking/[slug]` | Insights |
| `/clients` | Clients |
| `/start-a-project` | Project brief form |
| `/careers` | Careers |
| `/admin/*` | CMS |

## Scripts

```bash
npm run dev
npm run build
npm run start
npm run lint
```
