# Development and preview workflow

Confirmed 30 November 2026:

- Develop on `develop`; keep `main` as the stable production branch.
- Netlify branch deploys should include only `develop`. Disable pull-request Deploy Previews to avoid duplicate preview builds.
- Batch changes and verify locally before pushing: each push to an enabled branch can trigger another Netlify build.
- Merge tested changes to `main` only when ready for production publication.
- Expected branch preview host: `develop--lms-ecorp.netlify.app`. Verify its exact URL and Published status in Netlify Deploys before claiming the preview is live.
- Configure the required public Supabase variables for branch deploy builds and runtime as well as production if authenticated preview is needed.

The branch was created before branch deploys were enabled. This documentation commit provides a new push event for the first branch build. It does not establish build or runtime success. The previously reported Netlify 404 still requires inspecting the actual deployment log; changing branches alone does not fix it.
