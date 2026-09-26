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

Without Supabase keys the CMS uses local `data/cms.json` (gitignored).  
With `SUPABASE_SERVICE_ROLE_KEY` set, Admin content persists in Supabase (needed for Railway).

Admin CMS: [http://localhost:3000/admin](http://localhost:3000/admin)  
Default demo password: `unknown-admin` (override with `ADMIN_DEMO_PASSWORD`).

## Environment

Copy `.env.example` → `.env.local` (same variables on Railway):

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=

CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=

ADMIN_DEMO_PASSWORD=unknown-admin
ADMIN_SECRET=
```

### Supabase (required for production / Railway)

1. Create a project at [supabase.com](https://supabase.com)
2. Run [`supabase/schema.sql`](supabase/schema.sql) in the SQL editor
3. Add URL, anon key, and **service role** key to Railway / `.env.local`
4. Service role is required for Admin CMS writes (cookie auth, not Supabase Auth)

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
