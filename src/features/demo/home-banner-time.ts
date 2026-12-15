const vietnamTimeZone = "Asia/Ho_Chi_Minh";
export function getHomeBannerTime(now: Date) {
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: vietnamTimeZone,
      hour: "2-digit",
      hourCycle: "h23",
    }).format(now),
  );
  const period =
    hour < 5 || hour >= 18
      ? "evening"
      : hour < 11
        ? "morning"
        : hour < 14
          ? "noon"
          : "afternoon";
  const greeting = {
    morning: "Xin chào buổi sáng,",
    noon: "Xin chào buổi trưa,",
    afternoon: "Xin chào buổi chiều,",
    evening: "Xin chào buổi tối,",
  }[period];
  const dateLabel = new Intl.DateTimeFormat("vi-VN", {
    timeZone: vietnamTimeZone,
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(now);
  const dateParts = new Intl.DateTimeFormat("en-CA", {
    timeZone: vietnamTimeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const part = (type: string) => dateParts.find((p) => p.type === type)?.value;
  return {
    period,
    greeting,
    dateLabel: dateLabel.charAt(0).toUpperCase() + dateLabel.slice(1),
    dateTime: `${part("year")}-${part("month")}-${part("day")}`,
  };
}
