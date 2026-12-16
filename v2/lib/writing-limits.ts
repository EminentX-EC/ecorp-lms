// Only infer explicit requirements. A maximum on its own is not a pass mark.
export function writingLimits(text: string) {
  const range =
    /\b(\d{1,4})\s*(?:[-–—]|to|đến)\s*(\d{1,4})\s*(?:words?\b|từ(?!\p{L}))/iu.exec(
      text,
    );
  if (range && +range[1] <= +range[2])
    return { minWords: +range[1], maxWords: +range[2] };
  const minimum =
    /(?:at least|minimum(?: of)?|no fewer than|tối thiểu|ít nhất)\s+(\d{1,4})\s*(?:words?\b|từ(?!\p{L}))/iu.exec(
      text,
    );
  return { minWords: Number(minimum?.[1] ?? 0), maxWords: 0 };
}
