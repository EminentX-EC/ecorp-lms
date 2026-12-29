import { NoticePanel, type SystemCard } from "@/features/notices/notice-panel";
import type { NoticeItem } from "@/features/notices/feed";
import type { TeacherWorkspace } from "./teacher-data";
import { useState, useEffect } from "react";
const date = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" });
export function ClassNotices({
  classes,
  dates,
  management,
  notices,
}: {
  classes: TeacherWorkspace["summaries"];
  dates: TeacherWorkspace["teachingDates"];
  management: boolean;
  notices: NoticeItem[];
}) {
  const [today, setToday] = useState(() => date.format(new Date()));
  useEffect(() => {
    const timer = setInterval(() => setToday(date.format(new Date())), 60000);
    return () => clearInterval(timer);
  }, []);
  const system: SystemCard[] = [];
  if (!management) {
    const schedule = dates
      .filter((s) => date.format(new Date(s.startsAt)) === today)
      .sort((a, b) => a.time.localeCompare(b.time));
    for (const session of schedule) {
      const group = classes.find((c) => c.id === session.classId);
      if (!group) continue;
      system.push({
        title: "Lịch dạy hôm nay · " + session.time,
        text: `Lớp ${group.code} · ${group.course} tại ${group.room}. Thầy cô vui lòng kiểm tra tài liệu và danh sách học viên trước giờ lên lớp.`,
        href: "/teacher/classes/" + group.id,
      });
    }
    if (!schedule.length)
      system.push({
        title: "Lịch dạy hôm nay",
        text: "Hôm nay thầy cô không có buổi dạy theo lịch. Thầy cô có thể xem lại bài đã nộp và liên hệ những học viên cần hỗ trợ.",
        href: "/teacher/classes?tab=assignments",
      });
    for (const c of classes.filter((c) => c.attention)) {
      const reasons = [
        c.absenceCount && `${c.absenceCount} học viên nghỉ từ 2 buổi`,
        c.homeworkCount &&
          `${c.homeworkCount} học viên chưa hoàn thành bài tập`,
      ].filter(Boolean);
      system.push({
        alert: true,
        title: `Lớp ${c.code} cần chú ý`,
        text:
          reasons.join(", ") +
          ". Thầy cô vui lòng kiểm tra tiến độ và trao đổi với học viên để lên kế hoạch học bù.",
        href: `/teacher/classes/${c.id}?tab=overview`,
      });
    }
  }
  return <NoticePanel system={system} notices={notices} />;
}
