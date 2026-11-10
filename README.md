# ECORP LMS

Vietnamese, class-centered LMS built with Next.js App Router, TypeScript, Tailwind/shadcn-style UI and Supabase.

The first learning slice implements authenticated student assignments, persisted mixed quiz/written submissions, teacher grading, protected Lesson calculation, assessment entry and score publication. Student access is scoped by enrollment; teacher access by class and quality-manager access by branch.

Read [AGENTS.md](AGENTS.md), [product requirements](docs/product-requirements.md) and [implementation/setup notes](docs/implementation.md).

```bash
npm ci
cp .env.example .env.local
# Set the Supabase public URL and publishable key; apply migrations.
npm run dev
```

Synthetic curriculum is in versioned migrations. `ECORP_DEMO=true npm run demo:setup` creates synthetic users only when a server-only Supabase secret is supplied through the process environment; see setup notes. There are no shared default passwords.

```bash
npm run typecheck
npm run build
# Against a disposable development database, with DATABASE_URL set:
npm test
```

Reference mockups are in `references/`. The supplied interactive student design is https://ecorp-student-practice-20261110.flatkitten2.chatgpt.site/.
