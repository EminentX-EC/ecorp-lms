// Presentation only. Never feed these values to grade, attendance or submission APIs.
export function minhDucDemo(
  email: string,
  className: string | undefined,
  now: number,
) {
  if (
    email.trim().toLowerCase() !== "hv1.ecorp.demo@example.com" ||
    className !== "S12049"
  )
    return null;
  const points = [8.5, 9, 8, 9.5, 8.5, 6.5, 9, 9.5];
  const average = points.reduce((sum, x) => sum + x, 0) / points.length;
  const lessons = points.map((score, i) => ({ number: i + 1, score }));
  const failed = lessons.filter((l) => l.score < 8);
  const pending = [
    "Vocabulary",
    "Grammar",
    "Reading",
    "Listening",
    "Writing",
    "Speaking",
  ];
  // Sample timetable: M/W/F, 17:30 in Vietnam (UTC+7).
  const next = new Date(now + 7 * 3600000);
  next.setUTCHours(10, 30, 0, 0);
  while (next.getTime() <= now || ![1, 3, 5].includes(next.getUTCDay()))
    next.setUTCDate(next.getUTCDate() + 1);
  return {
    result: {
      lessons,
      lesson_average: average,
      mid: null,
      final: null,
      overall: null,
    },
    stats: {
      missed: 1,
      averageMissed: 1.2,
      lessons: {
        1: 7.6,
        2: 8,
        3: 7.4,
        4: 8.2,
        5: 7.7,
        6: 7.5,
        7: 8.1,
        8: 8.4,
      } as Record<string, number>,
      averages: [7.8625],
    },
    next: { number: 10, starts_at: next.toISOString() },
    attended: 8,
    failed,
    pending,
    done: points.length - failed.length,
    total: points.length + pending.length,
  };
}
