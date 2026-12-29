"use client";
import { ContentLoader } from "@/components/loading";
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type MouseEvent,
} from "react";
import {
  BarChart3,
  LayoutDashboard,
  Users,
  CalendarDays,
  ClipboardList,
  HeartHandshake,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { db } from "@v2/session";
import { classTab, type ClassTab } from "./class-tab-state";
type Panels = Partial<Record<ClassTab, ReactNode>>;
type TabContext = {
  classId: string;
  tab: ClassTab;
  select: (tab: ClassTab) => void;
  panels: Panels;
  error: string | null;
  retry: () => void;
  allowedTabs: ClassTab[];
};
const Context = createContext<TabContext | null>(null);
function useClassTabs() {
  const context = useContext(Context);
  if (!context) throw new Error("ClassTabs is required");
  return context;
}
export function ClassTabs({
  classId,
  initialTab,
  initialContent,
  loadPanel,
  children,
  attendanceUntil,
  allowedTabs = [
    "overview",
    "grades",
    "roster",
    "attendance",
    "assignments",
    "care",
  ],
}: {
  classId: string;
  initialTab: ClassTab;
  initialContent: ReactNode;
  loadPanel: (tab: ClassTab, fresh?: boolean) => Promise<ReactNode>;
  children: ReactNode;
  attendanceUntil?: string;
  allowedTabs?: ClassTab[];
}) {
  const router = useRouter();
  const [tab, setTab] = useState(initialTab);
  const [panels, setPanels] = useState<Panels>({
    [initialTab]: initialContent,
  });
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  const generation = useRef(0);
  const visitedGrades = useRef(false);
  const requests = useRef(new Map<ClassTab, Promise<ReactNode>>());
  const serverContent = useRef(initialContent);
  useEffect(() => {
    // Revalidated server actions invalidate all visited tabs, preventing stale grades/counts.
    if (serverContent.current !== initialContent) {
      serverContent.current = initialContent;
      generation.current++;
      requests.current.clear();
      setPanels({ [initialTab]: initialContent });
      setError(null);
    }
  }, [initialContent, initialTab]);
  useEffect(() => {
    const restore = () => {
      const requested = classTab(
        new URLSearchParams(window.location.search).get("tab"),
      );
      setTab(allowedTabs.includes(requested) ? requested : initialTab);
    };
    restore();
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, []);
  useEffect(() => {
    if (Object.hasOwn(panels, tab)) return;
    const version = generation.current;
    let subscribed = true;
    setError(null);
    let request = requests.current.get(tab);
    if (!request) {
      request = loadPanel(tab);
      requests.current.set(tab, request);
    }
    request
      .then((content) => {
        if (version === generation.current)
          setPanels((previous) => ({ ...previous, [tab]: content }));
      })
      .catch(() => {
        if (version === generation.current && subscribed)
          setError("Không thể tải nội dung. Vui lòng thử lại.");
      })
      .finally(() => {
        if (version === generation.current) requests.current.delete(tab);
      });
    return () => {
      subscribed = false;
    };
  }, [tab, panels, retry, loadPanel]);
  useEffect(() => {
    if (!attendanceUntil || !["overview", "attendance"].includes(tab))
      return;
    const version = generation.current;
    const refresh = () => {
      if (
        document.visibilityState !== "visible" ||
        requests.current.has(tab) ||
        document.querySelector("dialog[open]")
      )
        return;
      const request = loadPanel(tab);
      requests.current.set(tab, request);
      request
        .then((content) => {
          if (generation.current === version)
            setPanels((previous) => ({ ...previous, [tab]: content }));
        })
        .catch(() => {})
        .finally(() => {
          if (generation.current === version) requests.current.delete(tab);
        });
    };
    const remaining = new Date(attendanceUntil).getTime() - Date.now();
    if (remaining <= 0) return;
    const interval = setInterval(refresh, 20000);
    const expiry = setTimeout(() => {
      refresh();
      clearInterval(interval);
    }, remaining + 250);
    const visible = () => {
      if (document.visibilityState === "visible") refresh();
    };
    document.addEventListener("visibilitychange", visible);
    return () => {
      clearInterval(interval);
      clearTimeout(expiry);
      document.removeEventListener("visibilitychange", visible);
    };
  }, [attendanceUntil, tab, loadPanel, retry]);
  useEffect(() => {
    if (tab !== "grades") return;
    let active = true;
    let connected = false;
    const cached = Object.hasOwn(panels, "grades");
    let firstConnection = true;
    let busy = false;
    let queued = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const refresh = async () => {
      if (!active || document.visibilityState !== "visible") return;
      if (busy || requests.current.has("grades") || document.querySelector("dialog[open]")) {
        schedule();
        return;
      }
      busy = true;
      queued = false;
      const version = generation.current;
      try {
        const content = await loadPanel("grades", true);
        if (active && generation.current === version)
          setPanels(previous => ({ ...previous, grades: content }));
      } catch {
        // Keep the last valid gradebook and retry on reconnect or polling.
      } finally {
        busy = false;
        if (queued) schedule();
      }
    };
    function schedule() {
      if (!active) return;
      queued = true;
      clearTimeout(timer);
      if (!busy) timer = setTimeout(() => void refresh(), 250);
    }
    const channel = db?.channel(`gradebook:${classId}`)
      .on("postgres_changes", {
        event: "*",
        schema: "public",
        table: "gradebook_changes",
        filter: `class_id=eq.${classId}`,
      }, schedule)
      .subscribe(status => {
        connected = status === "SUBSCRIBED";
        if (connected) {
          if (!firstConnection) schedule();
          firstConnection = false;
        }
      });
    // Reconcile on reconnect and periodically in case a signal was missed.
    let ticks = 0;
    window.addEventListener("ecorp-exam-saved", schedule);
    const fallback = setInterval(() => { if (!connected || ++ticks % 6 === 0) schedule(); }, 10000);
    document.addEventListener("visibilitychange", schedule);
    if (cached && visitedGrades.current) schedule();
    visitedGrades.current = true;
    return () => {
      active = false;
      clearTimeout(timer);
      window.removeEventListener("ecorp-exam-saved", schedule);
      clearInterval(fallback);
      document.removeEventListener("visibilitychange", schedule);
      if (channel) void db?.removeChannel(channel);
    };
  }, [classId, tab, loadPanel]);
  useEffect(() => {
    const reset = () => {
      generation.current++;
      requests.current.clear();
      setPanels((previous) => {
        const next = { ...previous };
        delete next.grades;
        delete next.assignments;
        delete next.overview;
        return next;
      });
      setRetry((n) => n + 1);
    };
    window.addEventListener("ecorp-homework-reset", reset);
    return () => window.removeEventListener("ecorp-homework-reset", reset);
  }, []);
  useEffect(() => {
    const changed = () => {
      generation.current++;
      requests.current.clear();
      setPanels({});
      setRetry((n) => n + 1);
    };
    window.addEventListener("ecorp-roster-changed", changed);
    return () => window.removeEventListener("ecorp-roster-changed", changed);
  }, []);
  useEffect(() => {
    const changed = () => {
      generation.current++;
      requests.current.clear();
      setPanels((previous) => {
        const next = { ...previous };
        delete next.overview;
        return next;
      });
      setRetry((n) => n + 1);
    };
    window.addEventListener("ecorp-care-saved", changed);
    return () => window.removeEventListener("ecorp-care-saved", changed);
  }, []);
  function select(next: ClassTab) {
    if (next === tab || !allowedTabs.includes(next)) return;
    const url = new URL(window.location.href);
    url.searchParams.set("tab", next);
    url.searchParams.delete("session");
    url.searchParams.delete("student");
    router.push(url.pathname + url.search);
    setTab(next);
    setError(null);
  }
  return (
    <Context.Provider
      value={{
        classId,
        allowedTabs,
        tab,
        select,
        panels,
        error,
        retry: () => setRetry((n) => n + 1),
      }}
    >
      {children}
    </Context.Provider>
  );
}
export function ClassTabLink({
  tab: target,
  children,
}: {
  tab: ClassTab;
  children: ReactNode;
}) {
  const { classId, tab, select } = useClassTabs();
  function click(event: MouseEvent<HTMLAnchorElement>) {
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    event.preventDefault();
    select(target);
  }
  return (
    <a
      href={`/teacher/classes/${classId}?tab=${target}`}
      onClick={click}
      aria-current={tab === target ? "page" : undefined}
    >
      {children}
    </a>
  );
}
export function ClassTabContent() {
  const { tab, select, panels, error, retry, allowedTabs } = useClassTabs();
  const tabs = (
    [
      { key: "overview", label: "Tổng quan", icon: LayoutDashboard },
      { key: "grades", label: "Bảng điểm", icon: BarChart3 },
      { key: "roster", label: "Danh sách", icon: Users },
      { key: "attendance", label: "Chuyên cần", icon: CalendarDays },
      { key: "assignments", label: "Bài tập", icon: ClipboardList },
      { key: "care", label: "CSHV", icon: HeartHandshake },
    ] as const
  ).filter(({ key }) => allowedTabs.includes(key));
  return (
    <>
      <div
        className="teacher-card teacher-class-tabs"
        role="tablist"
        aria-label="Nội dung lớp"
        onKeyDown={(event) => {
          const buttons = Array.from(
            event.currentTarget.querySelectorAll("button"),
          );
          const current = buttons.indexOf(
            document.activeElement as HTMLButtonElement,
          );
          if (current < 0) return;
          let next: number;
          switch (event.key) {
            case "ArrowLeft":
              next = (current - 1 + buttons.length) % buttons.length;
              break;
            case "ArrowRight":
              next = (current + 1) % buttons.length;
              break;
            case "Home":
              next = 0;
              break;
            case "End":
              next = buttons.length - 1;
              break;
            default:
              return;
          }
          event.preventDefault();
          buttons[next]?.focus();
        }}
      >
        {tabs.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            id={`class-tab-${key}`}
            role="tab"
            type="button"
            tabIndex={tab === key ? 0 : -1}
            aria-selected={tab === key}
            aria-controls={`class-panel-${key}`}
            onClick={() => select(key)}
          >
            <Icon size={17} />
            {label}
          </button>
        ))}
      </div>
      {tabs.map(({ key }) => (
        <div
          key={key}
          id={`class-panel-${key}`}
          role="tabpanel"
          tabIndex={0}
          data-grid-style={key === "assignments" ? "flat" : undefined}
          aria-labelledby={`class-tab-${key}`}
          hidden={tab !== key}
        >
          {panels[key] ??
            (tab === key && (
              <div
                className="teacher-card teacher-tab-loading"
                aria-busy={!error}
              >
                {error ? (
                  <>
                    <p role="alert">{error}</p>
                    <button type="button" onClick={retry}>
                      Thử lại
                    </button>
                  </>
                ) : (
                  <ContentLoader label="Đang tải nội dung" />
                )}
              </div>
            ))}
        </div>
      ))}
    </>
  );
}
