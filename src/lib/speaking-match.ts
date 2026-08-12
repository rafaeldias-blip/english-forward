export function normalizeWords(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9' ]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
}

function wordDistance(first: string[], second: string[]) {
  const matrix = Array.from({ length: first.length + 1 }, () =>
    Array<number>(second.length + 1).fill(0)
  );
  for (let row = 0; row <= first.length; row += 1) matrix[row][0] = row;
  for (let column = 0; column <= second.length; column += 1) matrix[0][column] = column;
  for (let row = 1; row <= first.length; row += 1) {
    for (let column = 1; column <= second.length; column += 1) {
      const cost = first[row - 1] === second[column - 1] ? 0 : 1;
      matrix[row][column] = Math.min(
        matrix[row - 1][column] + 1,
        matrix[row][column - 1] + 1,
        matrix[row - 1][column - 1] + cost
      );
    }
  }
  return matrix[first.length][second.length];
}

export function calculatePhraseMatch(spoken: string, target: string) {
  const spokenWords = normalizeWords(spoken);
  const targetWords = normalizeWords(target);
  const longest = Math.max(spokenWords.length, targetWords.length, 1);
  return Math.max(0, Math.round((1 - wordDistance(spokenWords, targetWords) / longest) * 100));
}
