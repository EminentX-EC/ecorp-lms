import { redirect } from "next/navigation";

// Legacy links now enter the persisted application instead of sample data.
export default function DemoPage() {
  redirect("/");
}
