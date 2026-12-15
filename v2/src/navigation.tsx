import {
  useRouter as useNavigation,
  useLocation,
} from "@tanstack/react-router";
import type { AnchorHTMLAttributes } from "react";
import { client } from "./session";
let timer: ReturnType<typeof setTimeout>;
export function revalidatePath(_path?: string, _scope?: string) {
  clearTimeout(timer);
  timer = setTimeout(
    () =>
      void client.invalidateQueries({
        predicate: (q) =>
          ["page", "dashboard", "class", "care", "summary"].includes(
            String(q.queryKey[0]),
          ),
      }),
    40,
  );
}
export function notFound(): never {
  throw Error("Không tìm thấy nội dung hoặc bạn chưa được cấp quyền.");
}
export function redirect(_url: string): never {
  return notFound();
}
export function useRouter() {
  const router = useNavigation();
  return {
    push: (url: string) => router.history.push(url),
    refresh: () => revalidatePath(),
  };
}
// Warm only code on intent, never cache attempt data before opening.
function warmPlayer(href: string) {
  if (href.startsWith("/assignments/"))
    void import("@/app/(portal)/assignments/[id]/page").catch(() => {});
  else if (href.startsWith("/courses/") && href.includes("/lessons/"))
    void import("@/app/(portal)/courses/[id]/lessons/[sessionId]/page").catch(
      () => {},
    );
}
export function PortalLink({
  href,
  prefetch,
  onClick,
  ...props
}: AnchorHTMLAttributes<HTMLAnchorElement> & {
  href: string;
  prefetch?: boolean;
}) {
  const router = useNavigation();
  return (
    <a
      {...props}
      href={href}
      onPointerEnter={(e) => {
        props.onPointerEnter?.(e);
        if (prefetch !== false && e.pointerType === "mouse") warmPlayer(href);
      }}
      onFocus={(e) => {
        props.onFocus?.(e);
        if (prefetch !== false) warmPlayer(href);
      }}
      onClick={(e) => {
        onClick?.(e);
        if (
          e.defaultPrevented ||
          e.button ||
          e.ctrlKey ||
          e.metaKey ||
          e.altKey ||
          e.shiftKey ||
          props.target ||
          props.download ||
          !/^\/(?!\/)/.test(href)
        )
          return;
        e.preventDefault();
        router.history.push(href);
      }}
    />
  );
}
export function useAddress() {
  return useLocation({ select: (l) => l.pathname + l.searchStr });
}
export function usePathname() {
  return useLocation({ select: (l) => l.pathname });
}
