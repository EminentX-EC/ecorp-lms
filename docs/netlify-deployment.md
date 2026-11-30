# Netlify test deployment

Target: https://lms-ecorp.netlify.app
Repository: EminentX-EC/ecorp-lms
Production branch: main

PR #3 merged the database foundation into main. The approved Sites UI version 82 is now integrated into the Next.js app: /demo is the complete sample preview, while authenticated routes use Supabase data. Set Netlify's production branch to main. Do not upload the Sites static dist as the live backend.

## Build settings

Base directory: repository root (blank).
Build command: npm run build:netlify
Publish directory: .next
Node: 24 (netlify.toml).
The Next.js runtime is explicitly registered as @netlify/plugin-nextjs in netlify.toml and installed as a development dependency. Do not add an SPA catch-all or static export; authenticated pages need the server.

## Required Netlify environment variables

- NEXT_PUBLIC_SUPABASE_URL = https://utcjytgbhrjkbixgnpxc.supabase.co
- NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = active publishable key from this project's Supabase Settings/API Keys.

Set variables for builds and runtime/functions for the intended deployment contexts, then trigger a new deploy. A publishable key is browser-safe; never use a secret/service_role key in NEXT_PUBLIC variables. This initial app does not need a service key. Account invitations/import will require a separate privileged server configuration later.

## Auth URLs after deploy

Supabase Authentication / URL Configuration:
Site URL: https://lms-ecorp.netlify.app
Redirect URL allowlist: https://lms-ecorp.netlify.app/**
Preserve existing URLs still needed for development. Only add known test preview URLs when they are actually used; do not allow unrelated *.netlify.app sites.

Admin password authentication is already verified against Supabase, but the hosted login itself still requires deployment and browser testing. Do not resend email confirmation for an already-confirmed account.

## Acceptance checks

- /login loads; unauthenticated /teacher and /information redirect to login.
- Admin signs in and can reach /teacher; logout removes access to protected pages.
- /information displays own-account data, and anonymous API requests cannot read learner records.
- Teacher opens an assignment; student is restricted to the class and the 72-hour window.
- /demo displays the approved version 82 sample UI. Role switches and browser-local exercise results there are previews, not real permissions or saved grades.
- Authenticated Dashboard uses the approved visual shell with real enrollments, assignments and published results. Remaining live lesson layouts, imports and authoring still require further integration.

## Current verification

Local TypeScript and Next.js webpack production build are checked in the development environment. Netlify ownership/team, selected deploy branch, environment-variable configuration, deploy logs and live login must be verified in Netlify; repository connection alone does not establish a successful deployment.

## Diagnosed 404 on branch deploy — 30 November 2026

The supplied develop@07e920b build log compiled all routes including /demo, but had no Next.js adapter/plugin lifecycle steps. It deployed directly from .next with 0 new functions. The branch URL then showed Netlify's own 404 page. Framework detection alone was not activating the runtime on this project.

The fix explicitly registers @netlify/plugin-nextjs and installs its dependency. Validate the next branch build log includes its packaging steps and generated route/server infrastructure; then open /demo and /login. Do not treat a successful next build or Published badge alone as runtime validation. No SPA index.html redirect or static export is appropriate for this SSR app. If runtime steps are still skipped, inspect Netlify settings and any NETLIFY_NEXT_PLUGIN_SKIP variable rather than repeatedly redeploying.

Fix validation: TOML plugin/dependency consistency, TypeScript and Next production build locally. The hosted adapter build and browser response still require verification after the branch push.

## Runtime configuration check

/login renders at request time using connection(). Login, server client and proxy share getSupabaseConfig(), which reads the current server environment without build-time public-variable substitution. The same production build was tested with configuration absent (setup notice) and supplied only at runtime (real login form).

Both NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY must apply to the branch-deploy context and runtime/functions; selecting All scopes and All deploy contexts covers production and develop. A deployment made before changing variables must be replaced by a new deployment. Inspect the branch deploy itself, not only the production deploy. This code fix does not establish that Netlify has received the variables.
