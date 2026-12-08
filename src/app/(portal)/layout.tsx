import { portalViewer } from "@/lib/data";
import { teacherDisplayName } from "@/features/portal/presentation";
import { PortalShell } from "@/features/portal/portal-shell";
import { AVATAR_BUCKET, ownAvatarPath } from "@/features/account/avatar";
export default async function PortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const {
    profile,
    teacher,
    isAdmin,
    user,
    db,
    isCareStaff,
    permissions,
    isTeachingStaff,
  } = await portalViewer();
  const training = permissions.includes("course.view");
  const path = ownAvatarPath(user.id, user.user_metadata.avatar_path);
  const avatar = path
    ? await db.storage.from(AVATAR_BUCKET).createSignedUrl(path, 3600)
    : null;
  return (
    <PortalShell
      initialAvatarUrl={avatar?.data?.signedUrl ?? null}
      name={
        isTeachingStaff
          ? teacherDisplayName(profile.full_name, profile.gender)
          : profile.full_name
      }
      teacher={teacher}
      teachingStaff={isTeachingStaff}
      admin={isAdmin}
      training={training}
      care={isCareStaff}
    >
      {children}
    </PortalShell>
  );
}
