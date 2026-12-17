export function driveVideoId(value: string) {
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "https:" || url.hostname !== "drive.google.com" || url.port || url.username || url.password) return null;
    const match = /^\/file\/d\/([A-Za-z0-9_-]{10,150})(?:\/(?:view|preview))?\/?$/.exec(url.pathname);
    return match?.[1] ?? null;
  } catch { return null; }
}

export const audioPathPattern = /^[0-9a-f-]{36}\/[1-9][0-9]{0,2}\/[0-9a-f-]{36}\.mp3$/;

export const youtubeIdPattern = /^[a-zA-Z0-9_-]{11}$/;

export function youtubeVideoId(value: string) {
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "https:" || url.port || url.username || url.password)
      return null;
    const { hostname, pathname } = url;
    let id: string | null | undefined;
    if (hostname === "youtu.be") {
      id = /^\/([^/]+)\/?$/.exec(pathname)?.[1];
    } else if (["youtube.com", "www.youtube.com", "m.youtube.com", "music.youtube.com"].includes(hostname)) {
      id = pathname === "/watch"
        ? url.searchParams.get("v")
        : /^\/(?:embed|shorts|live)\/([^/]+)\/?$/.exec(pathname)?.[1];
    } else if (["youtube-nocookie.com", "www.youtube-nocookie.com"].includes(hostname)) {
      id = /^\/embed\/([^/]+)\/?$/.exec(pathname)?.[1];
    }
    return id && youtubeIdPattern.test(id) ? id : null;
  } catch {
    return null;
  }
}

export function hostedMp3(value: string) {
  try {
    const url = new URL(value);
    if (!/^https?:$/.test(url.protocol) || url.username || url.password || !/\.mp3$/i.test(url.pathname)) return null;
    url.protocol = "https:";
    return url.href;
  } catch { return null; }
}
