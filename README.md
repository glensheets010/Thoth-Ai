# Thoth-Ai

A private AI workspace built with **Next.js App Router**, **React**, **TypeScript**, and **Supabase**.

## Foundation

- Email/password sign-up and sign-in
- Email confirmation callback
- Password recovery and password update
- Cookie-backed Supabase SSR sessions
- Next.js 16 Proxy session refresh using verified JWT claims
- Server-side protected `/dashboard`
- Sign-out endpoint
- Dark, responsive starter interface

## Run locally

Requirements: Node.js 20.9 or newer.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Set these values in `.env.local`:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_YOUR_KEY
```

## Supabase dashboard setup

In **Authentication → URL Configuration**:

- Set Site URL to your app origin.
- Add `http://localhost:3000/auth/callback` to Redirect URLs.
- Add the production callback URL, e.g. `https://your-domain.example/auth/callback`.

For production, configure a custom SMTP provider and set the production environment variables at your host.

## Routes

| Route | Purpose |
| --- | --- |
| `/` | Landing page |
| `/signup` | Create account |
| `/login` | Sign in |
| `/forgot-password` | Request password reset |
| `/update-password` | Set new password after recovery |
| `/auth/callback` | Exchange PKCE code for session |
| `/auth/signout` | Sign out |
| `/dashboard` | Protected workspace |

## AI provider setup

The dashboard now includes a private conversation workspace. To enable model responses, add these **server-side** environment variables to your deployment (for Vercel, add them under the project's Environment Variables, then redeploy):

- `SUPABASE_SERVICE_ROLE_KEY` — the project's service-role key. Keep it server-only; never prefix it with `NEXT_PUBLIC_`.
- `THOTH_PROVIDER_API_KEY` — API key for the selected model provider.
- `THOTH_MODEL` — model identifier supported by that provider.
- `THOTH_PROVIDER_BASE_URL` — optional OpenAI-compatible API base URL; defaults to `https://api.openai.com/v1`.

The existing core schema migration creates the `conversations`, `messages`, and `memories` tables with row-level security. Apply the migrations in `supabase/migrations` to the Supabase project before using chat persistence.

## Security

- Only the publishable key is used in the frontend. Never add a service-role or secret key to this repository.
- Server pages verify identity with `supabase.auth.getClaims()`; cookies alone are not trusted.
- The Proxy refreshes sessions but is not the only authorization boundary.
- No public application tables have been created yet. Add tables only with a defined ownership model and restrictive RLS policies.
- Do not use user-editable metadata for authorization or roles.

See [docs/SETUP.md](docs/SETUP.md) for the test checklist and production steps.
