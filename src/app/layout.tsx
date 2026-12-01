import type { Metadata } from "next";
import "./globals.css";
import "@/features/portal/typography-fonts.css";
import "@/features/portal/ui-theme.css";
export const metadata: Metadata = {
  title: "ECORP LMS | Không gian học tập",
  description: "Lớp học, bài tập và kết quả học tập tại ECORP English.",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="vi">
      <body className="lms-theme">{children}</body>
    </html>
  );
}
