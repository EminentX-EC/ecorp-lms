export function driveVideoId(value: string) {
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "https:" || url.hostname !== "drive.google.com" || url.port || url.username || url.password) return null;
    const match = /^\/file\/d\/([A-Za-z0-9_-]{10,150})(?:\/(?:view|preview))?\/?$/.exec(url.pathname);
    return match?.[1] ?? null;
  } catch { return null; }
}

export const audioPathPattern = /^[0-9a-f-]{36}\/[1-9][0-9]{0,2}\/[0-9a-f-]{36}\.mp3$/;
