import type { ReactNode } from "react";
import { Mail, Phone, UserRound } from "lucide-react";
import { AccountAvatar } from "./account-context";
import { AccountControls } from "./account-controls";
type ProfileInfo = {
  name: string;
  email: string;
  phone?: string | null;
  role: string;
  gender?: string | null;
};
export function ProfileIdentity({
  name,
  email,
  phone,
  role,
  status,
  children,
}: ProfileInfo & { status?: string; children?: ReactNode }) {
  return (
    <section className="student-card profile-identity">
      <div className="profile-person">
        <AccountAvatar className="profile-avatar" name={name} />
        <div>
          <h2>{name}</h2>
          <p>
            <span className="profile-role">{role}</span> · ECORP{" "}
            {status && <span className="student-chip">{status}</span>}
          </p>
          <p>
            <Mail size={18} aria-hidden="true" />
            {email || "—"}
          </p>
          <p>
            <Phone size={18} aria-hidden="true" />
            {phone || "—"}
          </p>
        </div>
      </div>
      <AccountControls>{children}</AccountControls>
    </section>
  );
}
export function ProfilePersonal({
  name,
  email,
  phone,
  role,
  gender,
}: ProfileInfo) {
  const genderLabel =
    gender === "female" ? "Nữ" : gender === "male" ? "Nam" : "—";
  return (
    <section className="student-card">
      <h2>
        <span className="reference-heading-icon">
          <UserRound aria-hidden="true" />
        </span>
        Thông tin cá nhân
      </h2>
      <dl className="profile-personal">
        {[
          ["Họ và tên", name],
          ["Chức danh", role],
          ["Email", email || "—"],
          ["Số điện thoại", phone || "—"],
          ["Ngày sinh", "—"],
          ["Giới tính", genderLabel],
        ].map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
