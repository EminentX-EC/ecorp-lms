"use client";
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
  loadPanel: (tab: ClassTab) => Promise<ReactNode>;
  children: ReactNode;
  attendanceUntil?: string;
  allowedTabs?: ClassTab[];
}) {
  const [tab, setTab] = useState(initialTab);
  const [panels, setPanels] = useState<Panels>({
    [initialTab]: initialContent,
  });
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  const generation = useRef(0);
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
    // Warm only the two lightweight panels after the page is interactive.
    // Full submission answers stay lazy, and in-flight requests are shared with clicks.
    function warm(target: ClassTab) {
      if (Object.hasOwn(panels, target) || requests.current.has(target)) return;
      const version = generation.current;
      const request = loadPanel(target);
      requests.current.set(target, request);
      request
        .then((content) => {
          if (generation.current === version)
            setPanels((previous) => ({ ...previous, [target]: content }));
        })
        .catch(() => {
          /* A real visit offers the normal retry UI. */
        })
        .finally(() => {
          if (generation.current === version) requests.current.delete(target);
        });
    }
    const run = () => {
      if (allowedTabs.includes("roster")) warm("roster");
      if (allowedTabs.includes("assignments")) warm("assignments");
    };
    if ("requestIdleCallback" in window) {
      const idle = window.requestIdleCallback(run, { timeout: 1500 });
      return () => window.cancelIdleCallback(idle);
    }
    const timer = setTimeout(run, 500);
    return () => clearTimeout(timer);
  }, [panels, loadPanel]);
  useEffect(() => {
    if (!attendanceUntil || !["overview", "grades", "attendance"].includes(tab))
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
        .finally(() => requests.current.delete(tab));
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
    window.history.pushState(null, "", url);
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
  return (
    <>
      <div
        className="teacher-card teacher-class-tabs"
        role="tablist"
        aria-label="Nội dung lớp"
      >
        {[
          { key: "overview", label: "Tổng quan", icon: LayoutDashboard },
          { key: "grades", label: "Bảng điểm", icon: BarChart3 },
          { key: "roster", label: "Danh sách", icon: Users },
          { key: "attendance", label: "Chuyên cần", icon: CalendarDays },
          { key: "assignments", label: "Bài tập", icon: ClipboardList },
          { key: "care", label: "CSHV", icon: HeartHandshake },
        ]
          .filter((item) => allowedTabs.includes(item.key as ClassTab))
          .map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              id={`class-tab-${key}`}
              role="tab"
              type="button"
              aria-selected={tab === key}
              aria-controls={`class-panel-${key}`}
              onClick={() => select(classTab(key))}
            >
              <Icon size={17} />
              {label}
            </button>
          ))}
      </div>
      {(
        [
          "overview",
          "grades",
          "roster",
          "attendance",
          "assignments",
          "care",
        ] as const
      ).map((key) => (
        <div
          key={key}
          id={`class-panel-${key}`}
          role="tabpanel"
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
                  <p role="status">Đang tải nội dung…</p>
                )}
              </div>
            ))}
        </div>
      ))}
    </>
  );
}
