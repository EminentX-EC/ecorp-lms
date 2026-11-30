# ECORP LMS

## Tiếp tục dự án trên máy khác

**Đọc [START-HERE.md](START-HERE.md) trước.** File này ghi toàn bộ quyết định đã chốt, trạng thái hiện tại, link demo, cách khôi phục đầy đủ source Site và prompt để tiếp tục trong chat mới.

- [Demo Student hiện tại](https://ecorp-lms-ui-demo-20261110.flatkitten2.chatgpt.site/)
- [Hướng dẫn cho coding agent](AGENTS.md)
- [Đặc tả nghiệp vụ nền](docs/product-requirements.md)

Source UI và assets được lưu trong kho nguồn private của Site; đọc START-HERE.md để lấy lại. GitHub main là nơi lưu tài liệu bàn giao; nhánh PR #1 cũng chứa bản triển khai nền và demo cũ hơn. Demo hiện chưa ghi bài nộp/điểm thật vào Supabase.

Stack: Next.js App Router, TypeScript, Tailwind CSS, shadcn/ui, Supabase.

## Earlier application baseline on this branch

The latest published UI source must be recovered from the Site as described above. The following setup refers to the earlier authenticated first-slice application on this branch.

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

Reference mockups are in `references/`. The older independent student practice design is https://ecorp-student-practice-20261110.flatkitten2.chatgpt.site/; do not use it instead of the current Site.
