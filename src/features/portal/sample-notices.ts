// UI illustrations only: no notification delivery or database read state.
export const sampleNotices = [
  {
    title: "Lịch khai giảng khóa IELTS tháng 12",
    text: "Đăng ký sớm để nhận học phí ưu đãi tại ECORP.",
    tag: "Lịch học",
    source: "Academic Dept" as const,
    time: "Hôm qua",
    publishedAt: "2026-11-30T09:00:00+07:00",
  },
  {
    title: "Sự kiện: Speaking Club – Chủ đề “Travel”",
    text: "Cùng luyện nói và kết nối với cộng đồng học viên ECORP.",
    tag: "Sự kiện",
    source: "ECORP" as const,
    time: "2 ngày trước",
    publishedAt: "2026-11-29T09:00:00+07:00",
  },
  {
    title: "Thông báo lịch nghỉ lễ",
    text: "Lịch học bù sẽ được trung tâm thông báo đến từng lớp.",
    tag: "Thông báo",
    source: "ECORP" as const,
    time: "3 ngày trước",
    publishedAt: "2026-11-28T09:00:00+07:00",
  },
];

export const newestNotices = [...sampleNotices].sort((a,b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
