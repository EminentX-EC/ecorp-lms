export type NoticeSender = "ECORP" | "Academic Dept" | "Teacher";

const senderStyles: Record<NoticeSender, string> = {
  ECORP: "ecorp",
  "Academic Dept": "academic",
  Teacher: "teacher",
};

/** Sender identity is separate from a notice's category and body. */
export function NoticeSource({ source }: { source: NoticeSender }) {
  return (
    <span className="notice-source" data-source={senderStyles[source]}>
      {source}
    </span>
  );
}
