"use client";
import { Button } from "@/components/ui/button";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="card error-page">
      <h1>Chưa thể tải trang</h1>
      <p>Kết nối dữ liệu đang gặp sự cố. Vui lòng thử lại sau ít phút.</p>
      <Button onClick={reset}>Thử lại</Button>
    </main>
  );
}
