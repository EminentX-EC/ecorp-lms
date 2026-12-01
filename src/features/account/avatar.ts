export const AVATAR_BUCKET = "avatars";
export const MAX_AVATAR_BYTES = 768 * 1024;
export function ownAvatarPath(userId: string, value: unknown): string | null {
  return typeof value === "string" &&
    value.startsWith(`${userId}/`) &&
    /^[0-9a-f-]{36}\/[0-9a-f-]{36}\.webp$/.test(value)
    ? value
    : null;
}
export function isWebp(bytes: Uint8Array) {
  return (
    bytes.length >= 20 &&
    String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
    String.fromCharCode(...bytes.slice(8, 12)) === "WEBP"
  );
}
export function passwordIssue(
  current: string,
  password: string,
  confirmation: string,
) {
  if (!current || current.length > 1024)
    return "Vui lòng nhập mật khẩu hiện tại.";
  if (password.length < 8 || new TextEncoder().encode(password).length > 72)
    return "Mật khẩu mới cần ít nhất 8 ký tự và tối đa 72 byte.";
  if (password !== confirmation) return "Mật khẩu xác nhận chưa khớp.";
  if (current === password) return "Mật khẩu mới cần khác mật khẩu hiện tại.";
  return null;
}
