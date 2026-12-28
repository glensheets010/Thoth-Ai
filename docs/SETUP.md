# Thoth-Ai setup checklist

## Local environment
- Use Node.js 20.9 or newer.
- Run `npm install`.
- Copy `.env.example` to `.env.local`.
- Add the Supabase project URL and publishable key.

## Supabase Auth URL configuration
In Supabase Dashboard → Authentication → URL Configuration:
- Set the Site URL to the app origin.
- Add `http://localhost:3000/auth/callback` to Redirect URLs.
- Add the production callback URL, such as `https://your-domain.example/auth/callback`.

The app uses the PKCE callback route to exchange the one-time authorization code for a cookie-backed session.

## Test the flows
1. Start with `npm run dev`.
2. Create an account at `/signup`.
3. Confirm the email using the link from Supabase.
4. Verify the callback lands on `/dashboard`.
5. Sign out and confirm `/dashboard` redirects to `/login`.
6. Test recovery from `/forgot-password` through `/update-password`.

## Security boundaries
- Protected server pages verify claims with `auth.getClaims()`.
- The Next.js 16 Proxy refreshes cookie sessions; it is not the only authorization check.
- Only the publishable key is used. No service-role or secret key is required.
- There are intentionally no public database tables yet. Add tables only alongside a clear data model and restrictive RLS policies.
- Do not implement admin roles using user-editable metadata. Add trusted authorization claims only when the role model is defined.

## Before production
- Configure custom SMTP for reliable confirmation and recovery emails.
- Set production Site URL and Redirect URLs.
- Configure production environment variables at the hosting provider.
- Add rate limits or CAPTCHA if signup becomes a target.
- Define MFA requirements before launch.
