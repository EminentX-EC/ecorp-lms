import { connection } from "next/server";
import { getSupabaseConfig } from "@/lib/supabase/config";
import { LoginLayout } from "@/features/portal/login-layout";
import "@/features/demo/home-layout.css";
import "@/features/portal/login.css";
import { LoginForm } from "@/features/portal/login-form";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ disabled?: string }>;
}) {
  const { disabled } = await searchParams;
  await connection();
  const configured = Boolean(getSupabaseConfig());
  return (
    <LoginLayout>
      {" "}
      {configured ? (
        <LoginForm disabledAccount={disabled === "1"} />
      ) : (
        <p className="ecorp-signin-setup" role="status">
          Website đang chờ cấu hình kết nối Supabase. Quản trị viên cần thiết
          lập NEXT_PUBLIC_SUPABASE_URL và NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
          trên Netlify, rồi triển khai lại.
        </p>
      )}
    </LoginLayout>
  );
}
