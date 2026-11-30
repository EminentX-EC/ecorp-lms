import { z } from "zod";
import { authenticated, requireData } from "@/lib/data";
import { Shell } from "@/components/shell";
const schema = z.object({
  full_name: z.string(),
  phone: z.string().nullable(),
  classes: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      status: z.enum(["active", "completed", "on_hold", "withdrawn"]),
      course: z.string(),
      learning_path: z.string().nullable().optional(),
      submitted_lessons: z.number(),
      total_lessons: z.number(),
    }),
  ),
});
export const dynamic = "force-dynamic";
export default async function InformationPage() {
  const { db, user } = await authenticated();
  const result = requireData(await db.rpc("my_student_information"));
  const parsed = schema.safeParse(result);
  if (!parsed.success)
    return (
      <Shell name="Học viên">
        <section className="card">
          <h2>Thông tin học viên</h2>
          <p>Tài khoản chưa có hồ sơ. Vui lòng liên hệ quản lý lớp.</p>
        </section>
      </Shell>
    );
  const data = parsed.data;
  const groups = [
    ["active", "Lớp đang học"],
    ["completed", "Lớp đã học"],
    ["on_hold", "Lớp đang bảo lưu"],
  ] as const;
  return (
    <Shell name={data.full_name}>
      <h2 className="mb-5">Thông tin học viên</h2>
      <div className="grid gap-5 md:grid-cols-2">
        <section className="card">
          <h3>Thông tin cá nhân</h3>
          <dl className="mt-4 space-y-4">
            <div>
              <dt>Họ và tên</dt>
              <dd>{data.full_name}</dd>
            </div>
            <div>
              <dt>Email</dt>
              <dd>{user.email || "Chưa có email"}</dd>
            </div>
            <div>
              <dt>Số điện thoại</dt>
              <dd>{data.phone || "Chưa cập nhật"}</dd>
            </div>
          </dl>
        </section>
        {groups.map(([status, title]) => (
          <section className="card" key={status}>
            <h3>{title}</h3>
            <ul className="mt-4 space-y-3">
              {data.classes
                .filter((c) => c.status === status)
                .map((c) => (
                  <li key={c.id}>
                    <strong>{c.name}</strong>
                    <p>
                      {c.learning_path ? `${c.learning_path} → ` : ""}
                      {c.course}
                    </p>
                  </li>
                ))}
            </ul>
            {!data.classes.some((c) => c.status === status) && (
              <p className="mt-4">Chưa có lớp.</p>
            )}
          </section>
        ))}
        <section className="card">
          <h3>Khóa đã học</h3>
          <ul className="mt-4 space-y-3">
            {Array.from(
              new Set(
                data.classes
                  .filter((c) => c.status === "completed")
                  .map((c) => c.course),
              ),
            ).map((title) => (
              <li key={title}>{title}</li>
            ))}
          </ul>
          {!data.classes.some((c) => c.status === "completed") && (
            <p className="mt-4">Chưa có khóa hoàn thành.</p>
          )}
        </section>
        <section className="card">
          <h3>Tiến độ hiện tại</h3>
          {data.classes
            .filter((c) => c.status === "active")
            .map((c) => (
              <div className="mt-4" key={c.id}>
                <strong>{c.name}</strong>
                <p>
                  {c.submitted_lessons}/{c.total_lessons} Lesson có bài đã nộp
                </p>
                {c.total_lessons > 0 ? (
                  <progress
                    className="w-full"
                    value={c.submitted_lessons}
                    max={c.total_lessons}
                    aria-label={`Tiến độ nộp bài ${c.name}`}
                  />
                ) : (
                  <p>Chưa có lịch Lesson.</p>
                )}
              </div>
            ))}
          {!data.classes.some((c) => c.status === "active") && (
            <p className="mt-4">Chưa có lớp đang học.</p>
          )}
        </section>
      </div>
    </Shell>
  );
}
