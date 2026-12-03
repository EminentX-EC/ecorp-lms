import { redirect } from "next/navigation";
import { portalViewer } from "@/lib/data";
import { StaffProfile } from "@/features/teaching/staff-profile";
export const dynamic = "force-dynamic";
export default async function TeacherInformation() {
  if ((await portalViewer()).isAdmin) redirect("/admin/information");
  return <StaffProfile />;
}
