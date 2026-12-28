import { LoadingScreen, ContentLoader } from "@/components/loading";
import { createRoot } from "react-dom/client";
import { lazy, Suspense, useEffect, useState } from "react";
import { QueryClientProvider, useQuery } from "@tanstack/react-query";
import {
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
  Link,
  Navigate,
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
import "@/features/portal/login.css";
import "./style.css";
import { logout } from "./session";
import { LoginLayout } from "@/features/portal/login-layout";
import { LoginForm } from "@/features/portal/login-form";

import { destination } from "./roles";
const Portal = lazy(() => import("./Portal"));
function Welcome({
  message,
  logout,
}: {
  message?: string;
  logout?: () => void;
}) {
  return (
    <LoginLayout>
      {message ? (
        <p role="alert" className="ecorp-signin-error">
          {message}
        </p>
      ) : db ? (
        <LoginForm
          signIn={async (_, form) => {
            try {
              const result = await db!.auth.signInWithPassword({
                email: String(form.get("email")).trim(),
                password: String(form.get("password")),
              });
              return result.error
                ? {
                    error:
                      "Unable to sign in. Check your email address and password, then try again.",
                  }
                : {};
            } catch {
              return { error: "Unable to connect. Please try again." };
            }
          }}
        />
      ) : (
        <p role="status">
          Sign-in is temporarily unavailable. Please contact ECORP.
        </p>
      )}
      {logout && (
        <button className="ecorp-signin-submit primary" onClick={logout}>
          Sign out
        </button>
      )}
    </LoginLayout>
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
  const address = useAddress();
  const signingIn = address.split("?")[0] === "/login";
  useEffect(() => {
    if (!signingIn) return;
    const { lang } = document.documentElement;
    const title = document.title;
    document.documentElement.lang = "en";
    document.title = "Sign in | ECORP LMS";
    return () => {
      document.documentElement.lang = lang;
      document.title = title;
    };
  }, [signingIn]);
  const account = useQuery({
    ...identity(id || ""),
    enabled: !!id,
    refetchInterval: 120000,
  });
  const role = account.data?.access.role;
  const state = useQuery({
    ...dashboard(id || ""),
    enabled: !!id && role === "teacher" && (address.split("?")[0] === "/teacher" || address.startsWith("/teacher/classes")),
    refetchInterval: 120000,
  });
  const avatar = useQuery({
    queryKey: ["avatar", id],
    enabled: !!id && !!role,
    queryFn: async () => {
      const user = (await db!.auth.getSession()).data.session?.user;
      const path =
        user && ownAvatarPath(user.id, user.user_metadata.avatar_path);
      if (!path) {
        return role === "student" &&
          user?.email?.toLowerCase() === "hv1.ecorp.demo@example.com"
          ? "/images/minh-duc.webp"
          : null;
      }
      return (
        (await db!.storage.from(AVATAR_BUCKET).createSignedUrl(path, 3600)).data
          ?.signedUrl ?? null
      );
    },
  });
  useEffect(() => {
    if (role === "teacher") void loadDashboard();
  }, [role]);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [address.split("?")[0]]);
  if (id === null)
    return address === "/login" ? (
      <Welcome />
    ) : (
      <Navigate to="/login" replace />
    );
  if (account.data === null)
    return (
      <Welcome
        message="Your account has been disabled. Please contact your administrator."
        logout={logout}
      />
    );
  if (!account.data && account.isError)
    return (
      <Welcome
        message="We couldn’t load your account. Check your connection and reload the page."
        logout={logout}
      />
    );
  if (role && id && account.data) {
    const url = new URL(address, window.location.origin);
    const notices = url.pathname.match(/^\/teacher\/classes\/([\da-f-]{36})$/i);
    if (notices && url.searchParams.get("tab") === "notices" && ["teacher","qlcl","admin"].includes(role)) {
      return <Navigate to="/teacher/notifications" search={{ class: notices[1] }} replace />;
    }
    const target = destination(
      role,
      address.split("?")[0],
      account.data.access.permissions.includes("course.view"),
    );
    if (target)
      return (
        <>
          <LoadingScreen />
          <Navigate to={target} replace />
        </>
      );
    if (role !== "teacher")
      return (
        <Portal
          key={id}
          id={id}
          role={role}
          name={account.data.profile.full_name}
          avatar={avatar.data ?? null}
          training={account.data.access.permissions.includes("course.view")}
        />
      );
  }
  const onDashboard = address.split("?")[0] === "/teacher";
  if (!account.data || !id || (onDashboard && !state.data && state.isPending))
    return <LoadingScreen />;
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
          <Suspense fallback={<ContentLoader />}>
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
  ) : data.isError ? (
    <div role="alert">Lỗi dữ liệu mẫu</div>
  ) : (
    <LoadingScreen />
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
    <Suspense fallback={<LoadingScreen />}>
      <RouterProvider router={router} />
    </Suspense>
  </QueryClientProvider>,
);
