import { createRoot } from "react-dom/client";
import { lazy, Suspense, useEffect, useState, type FormEvent } from "react";
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
} from "@tanstack/react-query";
import {
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
  Link,
} from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { teacherDashboardSchema } from "@/features/teaching/teacher-dashboard-model";
const loadDashboard = () => import("./Dashboard");
const Dashboard = lazy(async () => ({
  default: (await loadDashboard()).Dashboard,
}));
import logo from "../../public/images/ecorp-logo.png";
import "./style.css";
declare const __URL__: string, __KEY__: string;
const url = import.meta.env.VITE_SUPABASE_URL || __URL__;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || __KEY__;
const db =
  url && key
    ? createClient(url, key, {
        auth: { storageKey: "ecorp-v2-" + new URL(url).hostname },
      })
    : null;
const client = new QueryClient({
  defaultOptions: { queries: { staleTime: 60000, retry: 1 } },
});
function Welcome({
  message,
  logout,
}: {
  message?: string;
  logout?: () => void;
}) {
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function login(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!db || busy) return;
    const form = new FormData(e.currentTarget);
    setBusy(true);
    try {
      const { error } = await db.auth.signInWithPassword({
        email: String(form.get("email")).trim(),
        password: String(form.get("password")),
      });
      setError(error ? "Đăng nhập thất bại. Kiểm tra email và mật khẩu." : "");
    } catch {
      setError("Không thể kết nối. Vui lòng thử lại.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="welcome">
      <form className="panel flex flex-col gap-4" onSubmit={login}>
        <img width="138" src={logo} alt="ECORP" />
        <h1>Dashboard giáo viên</h1>
        {message ? (
          <p role="status">{message}</p>
        ) : db ? (
          <>
            <label>
              Email
              <input
                required
                type="email"
                name="email"
                autoComplete="username"
              />
            </label>
            <label>
              Mật khẩu
              <input
                required
                type="password"
                name="password"
                autoComplete="current-password"
              />
            </label>
            {error && <p role="alert">{error}</p>}
            <button className="primary" disabled={busy}>
              {busy ? "Đang đăng nhập…" : "Đăng nhập"}
            </button>
          </>
        ) : (
          <p>Chưa cấu hình kết nối Supabase.</p>
        )}
        {logout && (
          <button type="button" onClick={logout}>
            Đăng xuất
          </button>
        )}
        <Link to="/demo" className="text-center text-blue-700 font-semibold">
          Xem thử với dữ liệu mẫu
        </Link>
      </form>
    </main>
  );
}
function Home() {
  const [id, setId] = useState<string | null | undefined>(
    db ? undefined : null,
  );
  useEffect(() => {
    if (!db) return;
    let last: string | undefined;
    const { data } = db.auth.onAuthStateChange((_, s) => {
      if (last !== s?.user.id) {
        client.clear();
        last = s?.user.id;
      }
      setId(s?.user.id ?? null);
    });
    return () => data.subscription.unsubscribe();
  }, []);
  async function logout() {
    const result = await db?.auth.signOut({ scope: "local" });
    if (result?.error) window.alert("Không thể đăng xuất. Hãy thử lại.");
  }
  const state = useQuery({
    queryKey: ["dashboard", id],
    enabled: !!id,
    refetchInterval: 120000,
    queryFn: async ({ signal }) => {
      void loadDashboard();
      const [access, profile, report] = await Promise.all([
        db!.rpc("account_context").abortSignal(signal).throwOnError(),
        db!
          .from("profiles")
          .select("full_name")
          .eq("id", id!)
          .abortSignal(signal)
          .single(),
        db!.rpc("teacher_dashboard_report").abortSignal(signal),
      ]);
      if (!access.data?.enabled || access.data.role !== "teacher") return null;
      if (report.error || profile.error) throw new Error();
      return {
        name: profile.data.full_name || "Giáo viên",
        source: teacherDashboardSchema.parse(report.data),
      };
    },
  });
  if (id === null) return <Welcome />;
  if (state.data === null)
    return (
      <Welcome
        message="Bản xem trước dành cho tài khoản giáo viên đang hoạt động."
        logout={logout}
      />
    );
  if (!state.data && state.isError)
    return (
      <Welcome
        message="Không tải được báo cáo. Hãy kiểm tra kết nối và tải lại trang."
        logout={logout}
      />
    );
  if (!state.data)
    return (
      <div className="welcome" role="status">
        Đang tải báo cáo…
      </div>
    );
  return (
    <Dashboard
      name={state.data.name}
      source={state.data.source}
      logout={logout}
      busy={state.isFetching}
      refresh={() => state.refetch()}
      failed={state.isError}
    />
  );
}
function Demo() {
  const data = useQuery({
    queryKey: ["demo"],
    queryFn: async () =>
      teacherDashboardSchema.parse((await import("./sample")).sample),
  });
  return data.data ? (
    <Dashboard name="Lan Anh" source={data.data} demo />
  ) : (
    <div role="status">
      {data.isError ? "Lỗi dữ liệu mẫu" : "Đang mở bản xem thử…"}
    </div>
  );
}
const root = createRootRoute({
  notFoundComponent: () => <Link to="/">Về Dashboard</Link>,
});
const router = createRouter({
  routeTree: root.addChildren([
    createRoute({ getParentRoute: () => root, path: "/", component: Home }),
    createRoute({
      getParentRoute: () => root,
      path: "/teacher",
      component: Home,
    }),
    createRoute({ getParentRoute: () => root, path: "/demo", component: Demo }),
  ]),
});
createRoot(document.getElementById("root")!).render(
  <QueryClientProvider client={client}>
    <Suspense fallback={<main className="welcome">Đang mở Dashboard…</main>}>
      <RouterProvider router={router} />
    </Suspense>
  </QueryClientProvider>,
);
