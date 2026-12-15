import { CalendarDays, Gift, Info } from "lucide-react";

export function NoticeIcon({ title }: { title: string }) {
  const event = /sự kiện|giáng sinh|ưu đãi|quà tặng|speaking club/iu.test(
    title,
  );
  const Icon = event
    ? Gift
    : /lịch|nghỉ|khai giảng|học bù/iu.test(title)
      ? CalendarDays
      : Info;
  return (
    <span className="feed-notice-icon" data-event={event} aria-hidden="true">
      <Icon size={22} />
    </span>
  );
}
