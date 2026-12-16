export const colorPalette = [
  "#7c3aed",
  "#007d85",
  "#b45309",
  "#be185d",
  "#245dc1",
  "#397323",
];
export function matchingColor(index: number) {
  return colorPalette[index] ?? `hsl(${Math.round((index * 137.508) % 360)} 68% 38%)`;
}
