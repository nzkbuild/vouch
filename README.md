# VouchPlay Web

Next.js 16 App Router website rebuilt from the exported HTML files:
- `landing-page.html`
- `login-singup-page.html`

## Stack

- Next.js 16 (App Router, TypeScript)
- React 19
- Tailwind CSS 4
- Supabase (`@supabase/ssr`, `@supabase/supabase-js`)

## Routes

- `/` marketing landing page
- `/auth` login/register page (email + OAuth)
- `/dashboard` protected page (session required)
- `/auth/callback` OAuth + email verify callback

## Setup

1. Install dependencies:

```bash
npm install
```

2. Configure environment:

```bash
cp .env.example .env.local
```

3. Fill `.env.local` values:
- `NEXT_PUBLIC_SITE_URL`
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

4. Run development server:

```bash
npm run dev
```

## Supabase Auth

- Email/password sign-in and sign-up via Server Actions (`app/auth/actions.ts`)
- OAuth (Google, Discord) via Supabase hosted flow
- Session refresh and route guard in `proxy.ts`

## Notes

- The design system and layout were ported into reusable components under `components/marketing` and `components/auth`.
- All Tailwind CDN usage from the exported HTML is replaced with production Tailwind build tooling.
