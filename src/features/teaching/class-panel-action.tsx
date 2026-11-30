"use server";
import { notFound } from "next/navigation";
import { loadTeacherWorkspace } from "./teacher-data";
import { ClassPanel } from "./class-panel";
import { classTab, type ClassTab } from "./class-tab-state";
export async function loadClassPanel(classId: string, tab: ClassTab) {
  // Every lazy request repeats the same server-side scope and RLS checks.
  const data = await loadTeacherWorkspace();
  if (!data.summaries.some((c) => c.id === classId)) notFound();
  return <ClassPanel data={data} classId={classId} tab={classTab(tab)} />;
}
