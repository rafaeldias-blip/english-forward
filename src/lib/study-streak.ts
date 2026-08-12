function toDayNumber(value: string) {
  return Math.floor(Date.parse(`${value}T00:00:00Z`) / 86_400_000);
}

export function calculateStudyStreak(studyDates: string[], today = new Date()) {
  const uniqueDays = [...new Set(studyDates)].sort((a, b) => toDayNumber(b) - toDayNumber(a));
  if (uniqueDays.length === 0) return { current: 0, longest: 0 };

  let longest = 1;
  let run = 1;
  for (let index = 1; index < uniqueDays.length; index += 1) {
    if (toDayNumber(uniqueDays[index - 1]) - toDayNumber(uniqueDays[index]) === 1) run += 1;
    else run = 1;
    longest = Math.max(longest, run);
  }

  const todayText = today.toISOString().slice(0, 10);
  const newestGap = toDayNumber(todayText) - toDayNumber(uniqueDays[0]);
  if (newestGap > 1) return { current: 0, longest };

  let current = 1;
  for (let index = 1; index < uniqueDays.length; index += 1) {
    if (toDayNumber(uniqueDays[index - 1]) - toDayNumber(uniqueDays[index]) !== 1) break;
    current += 1;
  }
  return { current, longest };
}
