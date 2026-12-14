import { settings } from "../lib/settings";
export default async function enroll(request: Request) {
  const { url, key, auth } = settings(request);
  if (!url || !key || !auth)
    return Response.json({ error: "Thiếu phiên đăng nhập." }, { status: 401 });
  if (request.method !== "POST") return new Response(null, { status: 405 });
  const body = await request.text();
  if (body.length > 100000)
    return Response.json({ error: "Danh sách quá lớn." }, { status: 413 });
  // The existing Edge Function verifies the caller, class scope and each enrollment.
  const response = await fetch(url + "/functions/v1/enroll-students", {
    method: "POST",
    headers: {
      apikey: key,
      Authorization: auth,
      "Content-Type": "application/json",
    },
    body,
    redirect: "error",
  });
  return new Response(response.body, {
    status: response.status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    },
  });
}
