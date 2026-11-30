import "./course-thumbnail.css";
export function CourseThumbnail({
  title,
  className = "",
}: {
  title: string;
  className?: string;
}) {
  const parts = title.startsWith("Level ")
    ? title.split(": ")
    : title.startsWith("General English")
      ? ["General", title.replace("General ", "")]
      : title === "Pre-IELTS"
        ? ["Pre-", "IELTS"]
        : title.startsWith("IELTS ")
          ? ["IELTS", title.slice(6)]
          : ["ECORP", title];
  return (
    <span
      className={`course-thumbnail ${title.includes("Pre-Intermediate") ? "course-thumbnail-long" : ""} ${className}`}
      role="img"
      aria-label={title}
    >
      <span className="course-thumbnail-panel">
        <strong>{parts[0]}</strong>
        <span>{parts[1]}</span>
      </span>
    </span>
  );
}
