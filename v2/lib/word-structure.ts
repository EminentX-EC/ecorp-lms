// Text labels identify structure even in documents using the Normal style.
export const partPattern = /^(?:part|phần)\s+(\d+)\b/iu;
export const explicitTaskPattern = /^(?:task|exercise|activity|practice|ex\.?|bài(?: tập| luyện tập)?)\s+\d+(?:\s*[:.\-–—)]|\s*$)/iu;
export const taskPattern = /^(?:\[Heading 3\]\s+)/i;
export const keyPattern = /^(?:answer\s*key|đáp án)\s*:?$/iu;
export const questionPattern = /^(?:(?:question|câu(?: hỏi)?)\s*)?(\d+)[.):]\s*(.*)$/iu;

export function isTaskLine(line: string) {
  return explicitTaskPattern.test(line) || taskPattern.test(line);
}
