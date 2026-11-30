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
Netlify detects Next.js and configures its runtime automatically. Do not add an SPA catch-all or static export; authenticated pages need the server.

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
