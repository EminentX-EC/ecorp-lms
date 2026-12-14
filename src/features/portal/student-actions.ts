"use server";

import { authenticated, requireData } from "@/lib/data";

const fields = "id,subject,message,created_at";

export async function supportHistory() {
  const { db, user } = await authenticated();
  return requireData(
    await db
      .from("student_support_requests")
      .select(fields)
      .eq("student_id", user.id)
      .order("created_at", { ascending: false })
      .limit(20),
  );
}

export async function requestSupport(
  category: string,
  subject: string,
  message: string,
) {
  const { db } = await authenticated();
  return requireData(
    await db
      .from("student_support_requests")
      .insert({ category, subject, message })
      .select(fields)
      .single(),
  );
}

export async function markNoticesRead(keys: string[]) {
  if (!keys.length) return;
  const { db } = await authenticated();
  requireData(
    await db.from("student_notice_reads").upsert(
      keys.map((notice_key) => ({ notice_key })),
      { onConflict: "student_id,notice_key", ignoreDuplicates: true },
    ),
  );
}
