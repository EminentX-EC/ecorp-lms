import { notFound } from "next/navigation";
import { portalViewer } from "@/lib/data";
import {
  ProfileIdentity,
  ProfilePersonal,
} from "@/features/account/profile-sections";
export const dynamic = "force-dynamic";
export default async function CareInformation() {
  const v = await portalViewer();
  if (!v.isCareStaff) notFound();
  const info = {
    name: v.profile.full_name,
    email: v.user.email ?? "",
    phone: v.profile.phone,
    gender: v.profile.gender,
    role: "CSKH",
  };
  return (
    <div className="profile-page">
      <div className="student-page-heading">
        <h1>Thông tin cá nhân</h1>
      </div>
      <div className="profile-grid">
        <ProfileIdentity {...info} />
        <ProfilePersonal {...info} />
      </div>
    </div>
  );
}
