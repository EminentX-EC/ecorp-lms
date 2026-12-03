/** Display only. Authorization continues to use server-side role/scope checks. */
export function profileRole(viewer: {
  isAdmin: boolean;
  isTeachingStaff?: boolean;
  managedBranchIds: readonly string[];
  teacherClassIds: readonly string[];
}) {
  return viewer.isAdmin
    ? "Admin"
    : viewer.managedBranchIds.length
      ? "QLCL"
      : viewer.isTeachingStaff || viewer.teacherClassIds.length
        ? "Teacher"
        : "Học viên";
}
