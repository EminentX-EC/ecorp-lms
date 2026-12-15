export function avatarInitials(name: string) {
  return (
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(-2)
      .map((part) => Array.from(part)[0])
      .join("")
      .toLocaleUpperCase("vi-VN") || "HV"
  );
}
export function learningPathColor(path?: string | null) {
  const normalized = path
    ?.normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  return normalized === "giao tiep" || normalized === "communication"
    ? "communication"
    : normalized === "toeic"
      ? "toeic"
      : normalized === "ielts"
        ? "ielts"
        : "unknown";
}

export function studentDisplayName(name: string) {
  return name.replace(/^\s*Demo\s+/i, "") || name;
}

export function teacherDisplayName(name: string, gender: string | null) {
  const cleaned = name
    .replace(/^(?:Demo\s+)?GV\s+/i, "")
    .replace(/^(?:Ms\.?|Mr\.?)\s+/i, "")
    .trim();
  return gender === "female"
    ? `Ms. ${cleaned}`
    : gender === "male"
      ? `Mr. ${cleaned}`
      : cleaned;
}
