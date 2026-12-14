"use client";
import {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  type ReactNode,
} from "react";
import { avatarInitials } from "@/features/portal/presentation";
import { readAccountAvatar } from "./actions";
const AccountContext = createContext<{
  url: string | null;
  setUrl: (url: string) => void;
}>({ url: null, setUrl: () => {} });
export function AccountProvider({
  initialUrl,
  children,
}: {
  initialUrl: string | null;
  children: ReactNode;
}) {
  const [url, setUrl] = useState(initialUrl);
  useEffect(() => {
    if (initialUrl) setUrl(initialUrl);
  }, [initialUrl]);
  const lastRead = useRef(Date.now());
  useEffect(() => {
    if (!url) return;
    let active = true;
    const refresh = async () => {
      if (
        document.visibilityState !== "visible" ||
        Date.now() - lastRead.current < 40 * 60 * 1000
      )
        return;
      try {
        const next = await readAccountAvatar();
        if (active && next) {
          setUrl(next);
          lastRead.current = Date.now();
        }
      } catch {
        /* Retry at the next interval/visibility change. */
      }
    };
    const timer = setInterval(() => void refresh(), 60 * 1000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      active = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [url]);
  return (
    <AccountContext.Provider value={{ url, setUrl }}>
      {children}
    </AccountContext.Provider>
  );
}
export function useAccountAvatar() {
  return useContext(AccountContext);
}
export function AccountAvatar({
  name,
  className,
}: {
  name: string;
  className: string;
}) {
  const { url } = useAccountAvatar();
  const [failed, setFailed] = useState<string | null>(null);
  return (
    <span
      className={`${className} account-avatar`}
      aria-label={`Ảnh đại diện ${name}`}
    >
      {url && url !== failed ? (
        <img
          src={url}
          alt={`Ảnh đại diện ${name}`}
          onError={() => setFailed(url)}
        />
      ) : (
        avatarInitials(name)
      )}
    </span>
  );
}
