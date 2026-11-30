# Approved UI integration

Source: Sites version 82, commit `c29c8bef42fefbee9b88d90a22d4afa4e17354be`. Copied `src/features/demo`, public images and fonts into the Next.js app. The original published Site is unchanged.

`/demo` preserves the complete approved preview, including student, teacher and quality-manager navigation. All data and localStorage exercise results there are samples. It is public and does not grant database access.

Authenticated `/` uses `src/features/portal` with actual own-account enrollments, assignment submissions and published results. Empty records show empty states. Submission progress is labelled explicitly and is not course attendance/completion. Completed courses come from completed enrollments. Assignment links lead to the persisted backend flow. The preview role switch is absent from real routes.

`/information`, `/teacher` and `/assignments/[id]` share the branded shell; existing server authorization, RLS and grading actions remain in force. Full preview lesson exercise types and staff workflows are not yet integrated with production data. CSV/XLSX provisioning and authoring remain pending.

Validation: TypeScript, Next webpack production build, local HTTP routes/assets and anonymous redirects; visual browser inspection of preview Dashboard and login. Authenticated browser end-to-end testing and Netlify deployment verification remain outstanding. Configure both public Supabase variables at build and runtime, then redeploy main; see netlify-deployment.md.
