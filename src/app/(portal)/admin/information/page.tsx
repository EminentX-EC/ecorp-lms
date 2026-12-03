import { notFound } from "next/navigation";
import { portalViewer } from "@/lib/data";
import { StaffProfile } from "@/features/teaching/staff-profile";
export const dynamic = "force-dynamic";
export default async function AdminInformation() {
  if (!(await portalViewer()).isAdmin) notFound();
  return <StaffProfile />;
}
