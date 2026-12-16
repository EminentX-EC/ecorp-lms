export function moveCourse<T>(courses: T[], index: number, offset: -1 | 1) {
  const next = index + offset;
  if (index < 0 || index >= courses.length || next < 0 || next >= courses.length)
    return courses;
  const result = courses.slice();
  [result[index], result[next]] = [result[next], result[index]];
  return result;
}
