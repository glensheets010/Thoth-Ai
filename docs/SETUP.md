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

## Google sign-in setup
1. Open the [Google Auth Platform](https://console.cloud.google.com/auth/overview) and create or select a Google Cloud project.
2. Configure the OAuth consent screen audience and branding. For initial private testing, keep the audience restricted to your Google account (for example, add yourself as a test user if the app is in Testing).
3. Under Data Access, keep the requested scopes minimal: `openid`, email, and profile.
4. Create an OAuth client ID with application type **Web application**.
5. Add your app origin (for local development, `http://localhost:3000`) under Authorized JavaScript origins.
6. In Supabase Dashboard → Authentication → Providers → Google, enable Google and copy the Supabase callback URL shown there.
7. Add that exact Supabase callback URL under Authorized redirect URIs in Google Cloud.
8. Paste the Google Client ID and Client Secret into the Supabase Google provider settings and save. Do not put the client secret in the app, GitHub, or a `NEXT_PUBLIC_*` variable.
9. Confirm the app callback `http://localhost:3000/auth/callback` is also in Supabase Auth Redirect URLs.

The Google provider is started from the browser using Supabase SSR's PKCE flow. The existing `/auth/callback` route exchanges the authorization code and creates the cookie-backed Supabase session.

## Test the flows
1. Start with `npm run dev`.
2. Open `/login` or `/signup` and choose **Continue with Google**.
3. Choose your Google account and approve the requested basic profile access.
4. Verify the callback lands on `/dashboard`.
5. Sign out and confirm `/dashboard` redirects to `/login`.
6. Test the existing email/password and password-recovery flows too.

## Security boundaries
- Protected server pages verify claims with `auth.getClaims()`.
- The Next.js 16 Proxy refreshes cookie sessions; it is not the only authorization check.
- Only the Supabase publishable key is used by the app. No service-role or secret key is required.
- The Google OAuth client secret belongs only in Supabase provider settings.
- There are intentionally no public database tables yet. Add tables only alongside a clear data model and restrictive RLS policies.
- Do not implement admin roles using user-editable metadata. Add trusted authorization claims only when the role model is defined.

## Before production
- Configure custom SMTP for reliable confirmation and recovery emails.
- Set production Site URL and Redirect URLs.
- Configure production environment variables at the hosting provider.
- Review Google's consent screen branding and publish/verify it as required for the intended audience.
- Add rate limits or CAPTCHA if signup becomes a target.
- Define MFA requirements before launch.
