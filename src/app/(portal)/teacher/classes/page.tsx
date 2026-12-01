import { redirect } from "next/navigation";
export default async function TeacherClasses({ searchParams }: { searchParams: Promise<{tab?: string}> }) {
  const {tab} = await searchParams;
  redirect(tab === "assignments" ? "/teacher?tab=assignments" : "/teacher");
}
