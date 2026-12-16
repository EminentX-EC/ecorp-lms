const names = new Intl.Collator("vi", { numeric: true, sensitivity: "base" });
const levels = [
  /\bfoundation\b/,
  /\b(starter|beginner|basic|a1)\b/,
  /\b(elementary|a2)\b/,
  /\bpre[ -]?intermediate\b/,
  /\b(intermediate|b1)\b/,
  /\bb2\b/,
  /\b(advanced|c1)\b/,
  /\b(proficiency|c2)\b/,
];

function level(name: string) {
  const text = name.toLowerCase().replace(/\bupper[ -]?intermediate\b/g, "b2");
  const explicit = text.match(/\b(?:level|lv|cấp độ)\s*(\d+)/u);
  if (explicit) return Number(explicit[1]);
  const index = levels.findIndex((pattern) => pattern.test(text));
  return index < 0 ? Infinity : index;
}

export function compareCourses(a: { name: string }, b: { name: string }) {
  return level(a.name) - level(b.name) || names.compare(a.name, b.name);
}
