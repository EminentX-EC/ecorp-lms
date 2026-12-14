import { createRoot } from "react-dom/client";
import { lazy, Suspense, useEffect, useState, type FormEvent } from "react";
import { QueryClientProvider, useQuery } from "@tanstack/react-query";
import {
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
  Link,
} from "@tanstack/react-router";
import { db, client, identity, dashboard } from "./session";
import { AccountProvider } from "@/features/account/account-context";
import { AVATAR_BUCKET, ownAvatarPath } from "@/features/account/avatar";
import { useAddress } from "./navigation";
const Teacher = lazy(async () => ({
  default: (await import("./teacher")).Teacher,
}));
import { teacherDashboardSchema } from "@/features/teaching/teacher-dashboard-model";
const loadDashboard = () => import("./Dashboard");
const Dashboard = lazy(async () => ({
  default: (await loadDashboard()).Dashboard,
}));
import logo from "../../public/images/ecorp-logo.png";
import "./style.css";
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
  const address = useAddress();
  const account = useQuery({
    ...identity(id || ""),
    enabled: !!id,
    refetchInterval: 120000,
  });
  const state = useQuery({
    ...dashboard(id || ""),
    enabled: !!id,
    refetchInterval: 120000,
  });
  const avatar = useQuery({
    queryKey: ["avatar", id],
    enabled: !!id,
    queryFn: async () => {
      const user = (await db!.auth.getSession()).data.session?.user;
      const path =
        user && ownAvatarPath(user.id, user.user_metadata.avatar_path);
      if (!path) return null;
      return (
        (await db!.storage.from(AVATAR_BUCKET).createSignedUrl(path, 3600)).data
          ?.signedUrl ?? null
      );
    },
  });
  useEffect(() => {
    if (id) void loadDashboard();
  }, [id]);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [address.split("?")[0]]);
  if (id === null) return <Welcome />;
  if (account.data === null)
    return (
      <Welcome
        message="Bản xem trước dành cho tài khoản giáo viên đang hoạt động."
        logout={logout}
      />
    );
  if (!account.data && account.isError)
    return (
      <Welcome
        message="Không tải được báo cáo. Hãy kiểm tra kết nối và tải lại trang."
        logout={logout}
      />
    );
  const onDashboard = ["/", "/teacher"].includes(address.split("?")[0]);
  if (!account.data || !id || (onDashboard && !state.data && state.isPending))
    return (
      <div className="welcome" role="status">
        Đang tải báo cáo…
      </div>
    );
  return (
    <AccountProvider key={id} initialUrl={avatar.data ?? null}>
      <Dashboard
        name={account.data.profile.full_name || "Giáo viên"}
        training={account.data.access.permissions.includes("course.view")}
        source={
          state.data ?? {
            week: "2000-01-03",
            month: "2000-01-01",
            classes: [],
            sessions: [],
            care: [],
          }
        }
        logout={logout}
        busy={state.isFetching}
        refresh={() => state.refetch()}
        failed={state.isError}
      >
        {!onDashboard ? (
          <Suspense
            fallback={
              <div className="wrap p-6" role="status">
                Đang mở nội dung…
              </div>
            }
          >
            <Teacher userId={id} />
          </Suspense>
        ) : !state.data ? (
          <div className="wrap p-6">
            Chưa tải được báo cáo.{" "}
            <button onClick={() => state.refetch()}>Thử lại</button>
          </div>
        ) : null}
      </Dashboard>
    </AccountProvider>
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
    createRoute({ getParentRoute: () => root, path: "$", component: Home }),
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
