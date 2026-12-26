"use server";
import { notFound } from "next/navigation";
import { loadTeacherClassTab } from "./class-data";
import { ClassPanel } from "./class-panel";
import { classTab, type ClassTab } from "./class-tab-state";
export async function loadClassPanel(classId: string, tab: ClassTab, fresh = false) {
  // Every lazy request repeats the same server-side scope and RLS checks.
  const data = await loadTeacherClassTab(classId, classTab(tab), undefined, fresh);
  if (!data.summaries.some((c) => c.id === classId)) notFound();
  return <ClassPanel data={data} classId={classId} tab={classTab(tab)} />;
}

export async function loadStudentReview(classId: string, enrollmentId: string) {
  const data = await loadTeacherClassTab(classId, "grading", enrollmentId);
  const { StudentGradePanels } = await import("./grade-panels");
  return (
    <StudentGradePanels
      data={data}
      classId={classId}
      mode="assignments"
      reviewOnly
    />
  );
}
