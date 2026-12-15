const formatter = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
  useGrouping: false,
});

export const displayScore = (value: number | null | undefined) =>
  value == null ? "—" : formatter.format(value);
