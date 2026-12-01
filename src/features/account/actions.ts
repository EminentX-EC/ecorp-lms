"use server";
import { createClient as createIsolatedClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { getSupabaseConfig } from "@/lib/supabase/config";
import {
  AVATAR_BUCKET,
  MAX_AVATAR_BYTES,
  ownAvatarPath,
  isWebp,
  passwordIssue,
} from "./avatar";

export async function saveAvatar(form: FormData) {
  const file = form.get("avatar");
  if (
    !(file instanceof File) ||
    file.type !== "image/webp" ||
    !file.size ||
    file.size > MAX_AVATAR_BYTES
  )
    return { error: "Ảnh không hợp lệ hoặc quá lớn. Vui lòng chọn lại ảnh." };
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!isWebp(bytes))
    return { error: "Không thể đọc ảnh. Vui lòng chọn lại ảnh." };
  const db = await createClient();
  const {
    data: { user },
    error,
  } = await db.auth.getUser();
  if (error || !user)
    return { error: "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại." };
  const path = `${user.id}/${crypto.randomUUID()}.webp`;
  const oldPath = ownAvatarPath(user.id, user.user_metadata.avatar_path);
  const bucket = db.storage.from(AVATAR_BUCKET);
  const upload = await bucket.upload(path, bytes, {
    contentType: "image/webp",
    cacheControl: "31536000",
    upsert: false,
  });
  if (upload.error) return { error: "Chưa thể tải ảnh lên. Vui lòng thử lại." };
  const signed = await bucket.createSignedUrl(path, 3600);
  if (signed.error) {
    await bucket.remove([path]);
    return { error: "Chưa thể lưu ảnh đại diện. Vui lòng thử lại." };
  }
  const updated = await db.auth.updateUser({ data: { avatar_path: path } });
  if (updated.error) {
    await bucket.remove([path]);
    return { error: "Chưa thể lưu ảnh đại diện. Vui lòng thử lại." };
  }
  // Each replacement has a fresh URL; never overwrite an image cached by a browser.
  if (oldPath) await bucket.remove([oldPath]);
  return { url: signed.data.signedUrl };
}

export async function changePassword(form: FormData) {
  const current = String(form.get("current") ?? "");
  const password = String(form.get("password") ?? "");
  const confirmation = String(form.get("confirmation") ?? "");
  const invalid = passwordIssue(current, password, confirmation);
  if (invalid) return { error: invalid };
  const db = await createClient();
  const {
    data: { user },
    error,
  } = await db.auth.getUser();
  if (error || !user?.email)
    return { error: "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại." };
  // Verify the old password in an isolated session: never replace the portal's cookies.
  const config = getSupabaseConfig()!;
  const verifier = createIsolatedClient(config.url, config.publishableKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
  const verified = await verifier.auth.signInWithPassword({
    email: user.email,
    password: current,
  });
  if (verified.error)
    return {
      error:
        verified.error.status === 429
          ? "Bạn đã thử nhiều lần. Vui lòng chờ rồi thử lại."
          : "Mật khẩu hiện tại không đúng hoặc chưa thể xác minh. Vui lòng thử lại.",
    };
  try {
    if (verified.data.user.id !== user.id)
      return { error: "Không thể xác minh tài khoản." };
    const result = await db.auth.updateUser({
      password,
      current_password: current,
    });
    if (result.error) {
      if (result.error.code === "weak_password")
        return {
          error:
            "Mật khẩu chưa đủ mạnh. Hãy kết hợp chữ hoa, chữ thường, số và ký tự đặc biệt.",
        };
      if (result.error.code === "same_password")
        return { error: "Mật khẩu mới cần khác mật khẩu hiện tại." };
      return {
        error: "Chưa thể đổi mật khẩu. Vui lòng đăng nhập lại rồi thử lại.",
      };
    }
    return { success: true };
  } finally {
    await verifier.auth.signOut({ scope: "local" });
  }
}

export async function readAccountAvatar() {
  const db = await createClient();
  const {
    data: { user },
    error,
  } = await db.auth.getUser();
  if (error || !user) return null;
  const path = ownAvatarPath(user.id, user.user_metadata.avatar_path);
  if (!path) return null;
  const signed = await db.storage
    .from(AVATAR_BUCKET)
    .createSignedUrl(path, 3600);
  return signed.data?.signedUrl ?? null;
}
