// Fetch only the module on navigation intent. Data stays behind the page query.
const sections = {
  "/teacher/classes": () => import("@/app/(portal)/teacher/classes/page"),
  "/teacher/notifications": () =>
    import("@/app/(portal)/teacher/notifications/page"),
  "/teacher/information": () => import("@/features/teaching/staff-profile"),
  "/admin/training/assignments": () =>
    import("@/app/(portal)/admin/training/assignments/page"),
};
export async function preload(path: string) {
  await sections[path as keyof typeof sections]?.();
}
export async function load(address: string) {
  const url = new URL(address, window.location.origin);
  const searchParams = Promise.resolve(Object.fromEntries(url.searchParams));
  const path = url.pathname;
  if (path === "/teacher/classes")
    return (await sections[path]()).default({
      searchParams,
    });
  if (path === "/teacher/information")
    return (await sections[path]()).StaffProfile();
  if (path === "/teacher/notifications")
    return (await sections[path]()).default({
      searchParams,
    });
  const group = path.match(/^\/teacher\/classes\/([\da-f-]{36})$/i);
  if (group)
    return (await import("@/app/(portal)/teacher/classes/[id]/page")).default({
      params: Promise.resolve({ id: group[1] }),
      searchParams,
    });
  const preview = path.match(
    /^\/teacher\/assignments\/([\da-f-]{36})\/preview$/i,
  );
  if (preview)
    return (
      await import("@/app/(portal)/teacher/assignments/[id]/preview/page")
    ).default({ params: Promise.resolve({ id: preview[1] }), searchParams });
  if (path === "/admin/training/assignments")
    return (await sections[path]()).default({ searchParams });
  const editor = path.match(
    /^\/admin\/training\/(assignments|lessons)\/([\da-f-]{36})\/(\d+)$/i,
  );
  if (editor) {
    const params = Promise.resolve({ version: editor[2], number: editor[3] });
    return editor[1] === "lessons"
      ? (
          await import("@/app/(portal)/admin/training/lessons/[version]/[number]/page")
        ).default({ params })
      : (
          await import("@/app/(portal)/admin/training/assignments/[version]/[number]/page")
        ).default({ params });
  }
  throw Error("Đường dẫn không hợp lệ");
}
