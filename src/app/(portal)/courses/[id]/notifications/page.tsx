import { redirect } from "next/navigation";
export default async function Notices({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  redirect(`/notifications?class=${id}`);
}
