export function moveCourse<T>(courses: T[], index: number, offset: number) {
  const next = index + offset;
  if (
    !Number.isInteger(next) ||
    next === index ||
    index < 0 ||
    index >= courses.length ||
    next < 0 ||
    next >= courses.length
  )
    return courses;
  const result = courses.slice();
  const [item] = result.splice(index, 1);
  result.splice(next, 0, item);
  return result;
}
