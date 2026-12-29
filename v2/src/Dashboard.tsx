import { NoticePanel } from "@/features/notices/notice-panel";
import { useQuery } from "@tanstack/react-query";
import { authenticated } from "./session";
import { teacherDashboardSchema } from "@/features/teaching/teacher-dashboard-model";
import { useBannerClock } from "@/features/demo/use-banner-clock";
import { StudentAttendance } from "@/features/attendance/student-attendance";
import { PortalHeader } from "@/features/portal/portal-header";
import { ContentLoader } from "@/components/loading";
import { createContext, useContext, useRef, useEffect } from "react";
import { PortalLink, useAddress, useRouter } from "./navigation";
import { AccountMenu } from "@/features/account/account-menu";
import { AccountAvatar } from "@/features/account/account-context";
import { UserRound } from "lucide-react";
import { useId, useState, useMemo, Fragment, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Fade } from "@animate-ui/react/primitives/effects/fade";
import { motion, useReducedMotion } from "motion/react";
import {
  FolderOpen,
  Headphones,
  LayoutDashboard,
  CalendarDays,
  GraduationCap,
  ChartNoAxesCombined,
  HeartHandshake,
  Trophy,
  ChevronRight,
  PanelLeftClose,
  PanelLeftOpen,
  LogOut,
  Menu,
  Ellipsis,
  X,
  RefreshCw,
  ClipboardList,
  TriangleAlert,
  Bell,
  BookOpen,
  CheckCircle2,
  Users,
  MessageSquareWarning,
  CalendarCheck2,
  Clock3,
} from "lucide-react";
import logo from "../../public/images/ecorp-logo.png";
import symbol from "../../public/images/ecorp-symbol.png";
import {
  teacherDashboardPeriods,
  type TeacherDashboardSource,
  type DashboardRow,
} from "@/features/teaching/teacher-dashboard-model";
import { newestNotices } from "@/features/portal/sample-notices";
type Period = "current" | "previous" | "month" | "all";
type Props = {
  training?: boolean;
  children?: ReactNode;
  name: string;
  source: TeacherDashboardSource;
  logout?: () => void;
  demo?: boolean;
  refresh?: () => void;
  busy?: boolean;
  failed?: boolean;
};
const money = (n: number) => n.toLocaleString("vi-VN") + " ₫";
const periods: Period[] = ["current", "previous", "month", "all"];
const nav = [
  ["dashboard", "Dashboard", LayoutDashboard],
  ["classes", "Lớp học", GraduationCap],
  ["actions", "Cần xử lý", ClipboardList],
  ["chart", "Thống kê", ChartNoAxesCombined],
  ["notices", "Thông báo", Bell],
] as const;
function preload(href: string) {
  if (href !== "/teacher")
    void import("./loadPage").then((m) => m.preload(href)).catch(() => {});
}
function Stat({
  icon: Icon,
  tone,
  label,
  children,
}: {
  icon: typeof Bell;
  tone: string;
  label: string;
  children: ReactNode;
}) {
  return (
    <section className={"panel stat " + tone}>
      <i>
        <Icon />
      </i>
      <div>
        <span>{label}</span>
        <strong
          className={
            tone === "gold" &&
            typeof children === "string" &&
            children.length > 9
              ? "long-amount"
              : undefined
          }
        >
          {children}
        </strong>
      </div>
    </section>
  );
}
function Metrics({
  row,
  classId,
}: {
  classId?: string;
  row: DashboardRow | DashboardRow["sessions"][number];
}) {
  const noticeId = useId();
  return (
    <>
      <td>{row.attendance ?? "–"}</td>
      <td>{row.submitted ?? "–"}</td>
      <td>{row.score ?? "–"}</td>
      <td>
        {classId && "canRecord" in row && row.canRecord && row.careWarning ? (
          <PortalLink
            href={`/teacher/classes/${classId}?tab=care&session=${row.id}`}
            title="Ghi nhận chăm sóc buổi này"
          >
            <span className="warn underline">{row.care ?? "–"}</span>
          </PortalLink>
        ) : (
          <span className={row.careWarning ? "warn" : ""}>
            {row.care ?? "–"}
          </span>
        )}
      </td>
      <td>
        <button className="issueCount" type="button" popoverTarget={noticeId}
          disabled={!row.issues.length && !("reward" in row && row.reward)}
          aria-label={row.issues.length + " nhóm cảnh báo, xem chi tiết"} onClick={e=>e.stopPropagation()}>
          {row.issues.length || ("showStable" in row && row.showStable ? "✓" : "–")}
        </button>
        <div id={noticeId} popover="auto" className="issueDetail" onClick={e=>e.stopPropagation()}>
          <strong>Cần chú ý</strong>
          {row.issues.length ? row.issues.map(text => <p key={text}>{text}</p>) : <p>{"showStable" in row && row.showStable ? "Ổn định" : "Chưa có cảnh báo."}</p>}
          {"reward" in row && row.reward === 50000 && <p>+50.000 ₫</p>}
        </div>
        <span className="desktopIssues">
        {row.issues.length ? (
          <span className="issue">{row.issues.map(text => <span key={text}>{text}</span>)}</span>
        ) : "showStable" in row && row.showStable ? (
          <span className="stable">Ổn định</span>
        ) : (
          "–"
        )}
        {"reward" in row && row.reward === 50000 && (
          <span className="stable">+50.000 ₫</span>
        )}
        </span>
      </td>
    </>
  );
}
function Trend({
  source,
  period,
}: {
  source: TeacherDashboardSource;
  period: Period;
}) {
  const sessions = source.sessions.filter(
    (s) =>
      s.taught &&
      (period === "all" || (period === "month"
        ? s.day.startsWith(source.month.slice(0, 7))
        : Math.floor(
            (Date.parse(s.day) - Date.parse(source.week)) / 604800000,
          ) === (period === "current" ? 0 : -1))),
  );
  const days = [...new Set(sessions.map((s) => s.day))].sort();
  return (
    <section id="chart" className="panel blockPanel">
      <div className="heading">
        <h2>
          <ChartNoAxesCombined />
          Tỷ lệ theo ngày dạy
        </h2>
        <div className="legend">
          <span>Chuyên cần</span>
          <span>Nộp bài</span>
        </div>
      </div>
      {days.length ? (
        <div className="chartScroll">
          <div className="plot" style={{ minWidth: days.length * 88 }}>
            {days.map((day) => {
              const rows = sessions.filter((s) => s.day === day);
              const rate = (
                a: "present" | "homework_submitted",
                b: "expected" | "homework_expected",
              ) => {
                const valid = rows.filter((r) => r[b] && r[a] != null),
                  den = valid.reduce((n, s) => n + s[b]!, 0);
                return den
                  ? Math.round(
                      (100 * valid.reduce((n, s) => n + s[a]!, 0)) / den,
                    )
                  : null;
              };
              return (
                <div className="pair" key={day}>
                  {[
                    rate("present", "expected"),
                    rate("homework_submitted", "homework_expected"),
                  ].map((v, i) => (
                    <div key={i} style={{ height: (v ?? 0) + "%" }}>
                      <small>{v == null ? "–" : v + "%"}</small>
                    </div>
                  ))}
                  <label>
                    {day.slice(8)}/{day.slice(5, 7)}
                  </label>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <p>Chưa có buổi đã dạy trong kỳ này.</p>
      )}
    </section>
  );
}
export function Dashboard({
  training,
  children,
  source,
  name,
  demo,
  logout,
  busy,
  refresh,
  failed,
}: Props) {
  const data = useMemo(() => teacherDashboardPeriods(source), [source]);
  const [all, setAll] = useState(false);
  const [period, setPeriod] = useState<Period>("current"),
    [opened, open] = useState<string[]>([]);
  const router = useRouter();
  const [active, setActive] = useState("dashboard");
  const reduced = useReducedMotion();
  const { month, current } = data;
  const today = new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Ho_Chi_Minh"}).format(new Date());
  const lessonsToday = source.sessions.filter(s=>s.day===today);
  const actions = current.rows
    .flatMap((r, i) => {
      const prior = data.previous.rows[i];
      const items: [number, string, typeof Bell, boolean][] = [
        [
          r.counts.feedback || prior.counts.feedback,
          "phản hồi không hài lòng",
          MessageSquareWarning,
          !r.counts.feedback,
        ],
        [r.needsCare.length, "buổi thiếu chăm sóc", HeartHandshake, false],
        [
          r.counts.missing || prior.counts.missing,
          "học viên thiếu bài",
          BookOpen,
          !r.counts.missing,
        ],
        [
          r.counts.recurring || prior.counts.recurring,
          "học viên nghỉ nhiều",
          Users,
          !r.counts.recurring,
        ],
      ];
      return items
        .map(([n, label, icon, last], priority) => ({
          n,
          label,
          Icon: icon,
          last,
          priority,
          r,
        }))
        .filter((a) => a.n);
    })
    .sort((a, b) => a.priority - b.priority);
  return (
    <DashboardFrame
      active={active}
      setActive={setActive}
      name={name}
      training={training}
      logout={logout}
      demo={demo}
      compact={!!children}
    >
      {children ? (
        <ReportContext.Provider value={{ source, busy, refresh, failed }}>
          {children}
        </ReportContext.Provider>
      ) : (
        <div className="wrap layout">
          <div className="stack">
            <div className="stats">
              <Stat icon={GraduationCap} tone="blue" label="Lớp đang dạy">
                {current.rows.length}
              </Stat>
              <Stat
                icon={CalendarCheck2}
                tone="green"
                label="Buổi dạy tuần này"
              >
                {current.taught}
                <small> / {current.scheduled}</small>
              </Stat>
              <Stat
                icon={HeartHandshake}
                tone="purple"
                label="Chăm sóc tuần này"
              >
                {current.visits}
                <small>{current.taught ? ` / ${current.taught * 2}` : " lượt"}</small>
              </Stat>
              <Stat icon={Trophy} tone="gold" label="Thưởng tuần này">
                {current.hasRewardResults ? money(current.reward) : "–"}
              </Stat>
            </div>
            <Report
              source={source}
              data={data}
              period={period}
              setPeriod={setPeriod}
              opened={opened}
              open={open}
              demo={demo}
              refresh={refresh}
              failed={failed}
              busy={busy}
            />
          </div>
          <aside className="stack">
            <section id="actions" className="panel blockPanel">
              <h2>
                <TriangleAlert className="text-orange-500" />
                Cần xử lý <em>{actions.length}</em>
              </h2>
              {actions.length ? (
                <div className="list">
                  {actions
                    .slice(0, all ? undefined : 3)
                    .map(({ n, label, Icon, last, r, priority }) => (
                      <button
                        key={r.id + priority}
                        onClick={() => {
                          if (!demo) {
                            const tab = [
                              "attendance",
                              "care",
                              "assignments",
                              "attendance",
                            ][priority];
                            router.push(
                              "/teacher/classes/" +
                                r.id +
                                "?tab=" +
                                tab +
                                (priority === 1 && r.needsCare[0]
                                  ? "&session=" + r.needsCare[0]
                                  : ""),
                            );
                            return;
                          }
                          setPeriod(last ? "previous" : "current");
                          open([r.id]);
                          requestAnimationFrame(() => {
                            setActive("classes");
                            document.getElementById("classes")?.scrollIntoView({
                              behavior: reduced ? "instant" : "smooth",
                            });
                            document
                              .getElementById("row-" + r.id)
                              ?.scrollIntoView({ block: "nearest" });
                          });
                        }}
                      >
                        <i className={"tone" + priority}>
                          <Icon />
                        </i>
                        <div>
                          <b>
                            {String(n)} {label}
                          </b>
                          <small>
                            {r.code} · {last ? "Tuần trước" : "Tuần này"}
                          </small>
                        </div>
                        <ChevronRight size={16} />
                      </button>
                    ))}
                  {actions.length > 3 && (
                    <button className="more" onClick={() => setAll(!all)}>
                      {all
                        ? "Thu gọn"
                        : "Xem thêm " + (actions.length - 3) + " mục"}
                    </button>
                  )}
                </div>
              ) : (
                <p className="flex items-center gap-2">
                  <CheckCircle2 />
                  Chưa có việc cần xử lý.
                </p>
              )}
            </section>
            <section className="panel blockPanel">
              <h2>
                <Clock3 />
                Tổng quan tháng
              </h2>
              <div className="progressBox">
                <div
                  className="donut"
                  style={{
                    background:
                      "conic-gradient(#1265ed " +
                      (100 * month.taught) / (month.scheduled || 1) +
                      "%,#e3ecff 0)",
                  }}
                >
                  <b>
                    {month.scheduled
                      ? Math.round((100 * month.taught) / month.scheduled) + "%"
                      : "–"}
                  </b>
                </div>
                <div>
                  <b>
                    {month.taught}/{month.scheduled} buổi
                  </b>
                  <small>Đã dạy · {month.label.toLowerCase()}</small>
                </div>
              </div>
              <div className="summary">
                <HeartHandshake />
                Lượt chăm sóc<b>{month.visits}</b>
              </div>
              <div className="summary">
                <Trophy />
                Thưởng đạt
                <b>{month.hasRewardResults ? money(month.reward) : "–"}</b>
              </div>
            </section>
            <NoticePanel notices={newestNotices} dashboard system={demo || failed || busy ? [] : [
              ...(lessonsToday.length ? lessonsToday.map(s => {
                const c=source.classes.find(c=>c.id===s.class_id);
                return {title:"Lịch dạy hôm nay",text:`Lớp ${c?.code} · Buổi ${s.number}. Thầy cô vui lòng kiểm tra danh sách học viên, tài liệu và bài tập trước giờ dạy.`,href:"/teacher/classes/"+s.class_id};
              }) : [{title:"Lịch dạy hôm nay",text:"Hôm nay thầy cô không có buổi dạy theo lịch. Thầy cô có thể xem lại tiến độ và hỗ trợ học viên cần chăm sóc.",href:"/teacher/classes"}]),
              ...actions.filter(a=>a.priority>=2).map(a=>({alert:true,title:`Lớp ${a.r.code} cần chú ý`,text:`${a.last?"Tuần trước":"Tuần này"} có ${a.n} ${a.label}. Thầy cô vui lòng xem lại danh sách và liên hệ học viên để hỗ trợ kịp thời.`,href:"/teacher/classes/"+a.r.id})),
            ]} />
          </aside>
        </div>
      )}
    </DashboardFrame>
  );
}

export function DashboardFrame({
  active,
  setActive,
  name,
  training,
  logout,
  demo,
  compact,
  student,
  children,
}: Pick<Props, "name" | "training" | "logout" | "demo" | "children"> & {
  compact?: boolean;
  student?: boolean;
  active?: string;
  setActive?: (id: string) => void;
}) {
  const [slim, collapse] = useState(false),
    [drawer, setDrawer] = useState(false);
  const reduced = useReducedMotion();
  const path = useAddress().split("?")[0];
  const menus = student
    ? ([
        ["/", "Dashboard", LayoutDashboard],
        ["/courses", "Bài học", BookOpen],
        ["/notifications", "Thông báo", Bell],
        ["/resources", "Tài liệu", FolderOpen],
        ["/information", "Thông tin", UserRound],
        ["/support", "Hỗ trợ", Headphones],
      ] as const)
    : ([
        ["/teacher", "Dashboard", LayoutDashboard],
        ["/teacher/classes", "Lớp học", GraduationCap],
        ["/admin/training/assignments", "Đào tạo", BookOpen],
        ["/teacher/notifications", "Thông báo", Bell],
        ["/teacher/information", "Thông tin", UserRound],
      ] as const);
  const currentMenu =
    menus.find(
      ([href]) =>
        path === href ||
        (href === "/courses" && /^\/(courses|assignments)\//.test(path)) ||
        (href === "/teacher/classes" &&
          /^\/teacher\/(classes|assignments)\//.test(path)) ||
        (href.startsWith("/admin") && path.startsWith("/admin/")),
    ) ?? menus[0];

  const rail = useRef<HTMLElement>(null);
  const mobileItems = menus.filter(([href]) => training || !href.startsWith("/admin")).slice(0, 4);
  useEffect(() => { setDrawer(false); }, [path]);
  useEffect(() => {
    if (!drawer) return;
    const opener = document.activeElement;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const desktop = window.matchMedia("(min-width:1261px)");
    const close = () => setDrawer(false);
    desktop.addEventListener("change", close);
    rail.current?.querySelector("button")?.focus({preventScroll:true});
    return () => {
      document.body.style.overflow = previous;
      desktop.removeEventListener("change", close);
      if (opener instanceof HTMLElement) opener.focus({preventScroll:true});
    };
  }, [drawer]);
  const jump = (id: string) => {
    setDrawer(false);
    setActive?.(id);
    document
      .getElementById(id)
      ?.scrollIntoView({ behavior: reduced ? "instant" : "smooth" });
  };
  const { clock, Icon: GreetingIcon } = useBannerClock(Boolean(compact));
  return (
    <div
      id="dashboard"
      className={"shell " + (slim ? "slim " : "") + (drawer ? "drawer" : "")}
      onKeyDown={(e) => {
        if (e.key === "Escape") setDrawer(false);
      }}
    >
      {drawer && (
        <button
          className="scrim" tabIndex={-1}
          aria-label="Đóng menu"
          onClick={() => setDrawer(false)}
        />
      )}
      <nav ref={rail} id="dashboard-rail" onKeyDown={event => {
        if (!drawer || event.key !== "Tab") return;
        const controls = [...event.currentTarget.querySelectorAll<HTMLElement>("a,button")].filter(node=>node.offsetWidth);
        const first = controls[0], last = controls.at(-1);
        if (event.target === (event.shiftKey ? first : last)) {
          event.preventDefault();
          (event.shiftKey ? last : first)?.focus();
        }
      }} aria-label={student ? "Dashboard học viên" : "Dashboard giáo viên"}>
        <div className="brand">
          <img src={slim ? symbol : logo} alt="ECORP" />
          <button
            className="mobile"
            aria-label="Đóng"
            onClick={() => setDrawer(false)}
          >
            <X />
          </button>
        </div>
        {!demo
          ? menus.map(([href, title, Icon]) =>
              !training && href.startsWith("/admin") ? null : (
                <PortalLink
                  href={href}
                  title={title}
                  key={href}
                  aria-current={href === currentMenu[0] ? "page" : undefined}
                  className={href === currentMenu[0] ? "active" : ""}
                  onPointerEnter={() => preload(href)}
                  onFocus={() => preload(href)}
                  onClick={() => setDrawer(false)}
                >
                  <Icon />
                  <span>{title}</span>
                </PortalLink>
              ),
            )
          : nav.map(([id, label, Icon]) => (
              <button
                key={id}
                title={label}
                className={active === id ? "active" : ""}
                onClick={() => jump(id)}
              >
                <Icon />
                <span>{label}</span>
              </button>
            ))}
        <div className="grow" />
        <button
          className="collapseBtn"
          title="Thu gọn hoặc mở menu"
          onClick={() => collapse(!slim)}
        >
          {slim ? <PanelLeftOpen /> : <PanelLeftClose />}
          <span>Thu gọn</span>
        </button>
        {demo ? (
          <Link to="/" title="Đăng nhập">
            <LogOut />
            <span>Đăng nhập</span>
          </Link>
        ) : (
          <button onClick={logout} title="Đăng xuất">
            <LogOut />
            <span>Đăng xuất</span>
          </button>
        )}
      </nav>
      {!demo && (
        <div className="lms-dock" role="navigation" aria-label="Menu điện thoại" inert={drawer}>
          {mobileItems.map(([href, title, Icon]) => (
            <PortalLink key={href} href={href} aria-current={href === currentMenu[0] ? "page" : undefined}>
              <Icon size={20} /><span>{title}</span>
            </PortalLink>
          ))}
          <button aria-label="Thêm" aria-controls="dashboard-rail" aria-expanded={drawer}
            data-selected={!mobileItems.some(([href]) => href === currentMenu[0])}
            onClick={() => setDrawer(true)}>
            <Ellipsis size={20} /><span>Thêm</span>
          </button>
        </div>
      )}
      <div className="v2-content" inert={drawer}>
        {!compact ? (
          <PortalHeader
            role={student ? "Học viên" : "Giáo viên"}
            name={name}
            banner
            dateAction={student && !demo && path === "/" ? <StudentAttendance /> : undefined}
            profileHref={
              demo ? "/" : student ? "/information" : "/teacher/information"
            }
            menu={
              <button
                className="mobile"
                aria-label="Menu" aria-controls="dashboard-rail" aria-expanded={drawer}
                onClick={() => setDrawer(true)}
              >
                <Menu />
              </button>
            }
          />
        ) : (
          <header className="compact">
            <div className="wrap flex items-center gap-4">
              <button
                className="mobile"
                aria-label="Menu" aria-controls="dashboard-rail" aria-expanded={drawer}
                onClick={() => setDrawer(true)}
              >
                <Menu />
              </button>
              <div className="greeting">
                <GreetingIcon size={18} aria-hidden="true" />
                <span>{clock?.greeting ?? "Chào bạn,"}</span>
              </div>
              {demo ? (
                <AccountAvatar
                  name={name}
                  className="avatar grid place-items-center"
                />
              ) : (
                <AccountMenu
                  profileHref={student ? "/information" : "/teacher/information"}
                  name={name} role={student ? "Học viên" : "Giáo viên"}
                >
                  <AccountAvatar
                    name={name}
                    className="avatar grid place-items-center"
                  />
                </AccountMenu>
              )}
              <div className="grow min-w-0">
                <strong className="topbar-name">{name}</strong>
                <h1 className="sr-only">{currentMenu[1]}</h1>
              </div>
              {demo && (
                <Link to="/" className="demo">
                  Dữ liệu mẫu
                </Link>
              )}
              <span className="date">
                <CalendarDays size={16} />
                {clock?.dateLabel}
              </span>
            </div>
          </header>
        )}
        {children}
      </div>
    </div>
  );
}

type ReportInput = Pick<
  Props,
  "source" | "refresh" | "failed" | "busy" | "demo"
>;
const ReportContext = createContext<ReportInput | null>(null);
function badge(track: string | null) {
  return (
    "badge " +
    (track?.toLowerCase().includes("toeic")
      ? "red"
      : track?.toLowerCase().includes("giao")
        ? "mint"
        : "")
  );
}
export function ClassReportView({
  detail,
  ids,
}: {
  detail?: string;
  ids?: string[];
}) {
  const ctx = useContext(ReportContext);
  const [period, setPeriod] = useState<Period>("current");
  const [opened, open] = useState<string[]>(detail ? [detail] : []);
  if (!ctx) return null;
  const selected = new Set(detail ? [detail] : ids);
  const source = {
    ...ctx.source,
    classes: ctx.source.classes.filter((c) => selected.has(c.id)),
    sessions: ctx.source.sessions.filter((s) => selected.has(s.class_id)),
    care: ctx.source.care.filter((c) => selected.has(c.class_id)),
  };
  if (!source.classes.length && ctx.busy)
    return <ContentLoader label="Đang tải báo cáo" />;
  if (!source.classes.length)
    return ctx.failed ? (
      <button onClick={ctx.refresh}>Tải lại báo cáo</button>
    ) : (
      <p>Chưa có báo cáo định kỳ cho lớp này.</p>
    );
  return (
    <div className="reportScope">
      <div className="stack">
        <Report
          {...ctx}
          source={source}
          data={teacherDashboardPeriods(source)}
          detail={detail}
          period={period}
          setPeriod={setPeriod}
          opened={opened}
          open={open}
        />
      </div>
    </div>
  );
}
function Report({
  source,
  refresh,
  failed,
  busy,
  demo,
  data,
  period,
  setPeriod,
  opened,
  open,
  detail,
}: ReportInput & {
  data: ReturnType<typeof teacherDashboardPeriods>;
  period: Period;
  setPeriod: (p: Period) => void;
  opened: string[];
  open: (ids: string[]) => void;
  detail?: string;
}) {
  const pillId = useId();
  const ids = source.classes.map(c => c.id).sort();
  const course = useQuery({
    queryKey: ["dashboard", "full-course", ids],
    enabled: period === "all" && !demo && ids.length > 0,
    queryFn: async () => {
      const { db } = await authenticated();
      const response = await db.rpc("teacher_course_report", {full_course:true, group_ids:ids}).throwOnError();
      return teacherDashboardSchema.parse(response.data);
    },
  });
  const full = period === "all" && !demo && ids.length > 0;
  const selected = full ? course.data : source;
  const report = full && selected ? teacherDashboardPeriods(selected).all : data[period];
  const reduced = useReducedMotion();
  return (
    <>
      {" "}
      <section id="classes" className="panel blockPanel">
        <div className="heading">
          <h2>
            <GraduationCap />
            {detail ? "Báo cáo lớp học" : "Tình hình lớp học"}
          </h2>
        <div className="period">
          <CalendarDays size={15} />
          {selected ? report.label : "Toàn khóa"}
          {selected && <span className="taughtCount">· {report.taught}/{report.scheduled} buổi đã dạy</span>}
          {refresh && (
            <button
              className="ml-auto p-1"
              title="Cập nhật báo cáo"
              aria-label="Cập nhật báo cáo"
              disabled={full ? course.isFetching : busy}
              onClick={full ? () => course.refetch() : refresh}
            >
              <RefreshCw size={16} className={(full ? course.isFetching : busy) ? "animate-spin" : ""} />
            </button>
          )}
        </div>
          <div className="tabs">
            {periods.map((p) => (
              <button
                key={p}
                aria-pressed={period === p}
                onClick={() => {
                  setPeriod(p);
                  open(detail ? [detail] : []);
                }}
              >
                {period === p && (
                  <motion.span
                    aria-hidden="true"
                    className="periodPill"
                    layoutId={pillId}
                    transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 470, damping: 36 }}
                  />
                )}
                <span>{p === "month" ? "Tháng này" : data[p].title}</span>
              </button>
            ))}
          </div>
        </div>
        {!selected ? (course.isError ? <button onClick={() => course.refetch()}>Chưa tải được báo cáo. Thử lại</button> : <ContentLoader label="Đang tải toàn khóa" />) : <>
        {(full ? course.isError : failed) && (
          <p role="alert">
            Cập nhật thất bại. Đang hiển thị dữ liệu lần trước.
          </p>
        )}
        <Fade
          key={period}
          initialOpacity={reduced ? 1 : 0.75}
          transition={{ duration: 0.14 }}
        >
          <div className="tableScroll">
            <table>
              <thead>
                <tr>
                  {[
                    "Lớp",
                    "Buổi dạy",
                    "Chuyên cần",
                    "Nộp bài",
                    "Điểm TB",
                    "CSHV",
                    "Cần chú ý",
                  ].map((t) => (
                    <th key={t}>{t}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {report.rows.map((r) => {
                  const show = opened.includes(r.id);
                  return (
                    <Fragment key={r.id}>
                      <tr
                        id={"row-" + r.id}
                        onClick={() =>
                          open(
                            show
                              ? opened.filter((id) => id !== r.id)
                              : [...opened, r.id],
                          )
                        }
                      >
                        <th>
                          <div className="classCode">
                            <button
                              aria-label={
                                show
                                  ? "Thu gọn " + r.code
                                  : "Xem các buổi " + r.code
                              }
                              aria-expanded={show}
                            >
                              <ChevronRight size={16} />
                            </button>
                            {!detail && !demo ? (
                              <PortalLink
                                href={"/teacher/classes/" + r.id}
                                onClick={(e) => e.stopPropagation()}
                                title={"Vào lớp " + r.code}
                              >
                                <span className={badge(r.track)}>{r.code}</span>
                              </PortalLink>
                            ) : (
                              <span className={badge(r.track)}>{r.code}</span>
                            )}
                            {r.course && <span className="courseTitle" title={r.course}>{r.course}</span>}
                          </div>
                        </th>
                        <td>
                          {r.taught}/{r.planned}
                        </td>
                        <Metrics row={r} />
                      </tr>
                      {show &&
                        (r.sessions.length ? (
                          r.sessions.map((s) => (
                            <tr className="detail" key={s.id}>
                              <td>{s.weekday}</td>
                              <td>{s.date}</td>
                              <Metrics
                                row={s}
                                classId={demo ? undefined : r.id}
                              />
                            </tr>
                          ))
                        ) : (
                          <tr className="detail">
                            <td colSpan={7}>Chưa có lịch trong kỳ này.</td>
                          </tr>
                        ))}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
          {!report.rows.length && <p>Chưa có lớp đang dạy.</p>}
        </Fade>
        <div className="totals">
          <span>
            <HeartHandshake />
            Chăm sóc <b>{report.visits}</b>
          </span>
          <span>
            <Trophy />
            Thưởng <b>{report.hasRewardResults ? money(report.reward) : "–"}</b>
          </span>
        </div>
        </>}
      </section>
      {selected && <Trend source={selected} period={period} />}
    </>
  );
}
