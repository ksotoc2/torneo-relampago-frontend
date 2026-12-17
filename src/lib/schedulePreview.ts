export function distributeMatchesAcrossDays(
  totalMatches: number,
  daysCount: number,
): number[] {
  if (daysCount <= 0) return [];
  const base = Math.floor(totalMatches / daysCount);
  const rem = totalMatches % daysCount;
  return Array.from({ length: daysCount }, (_, i) => base + (i < rem ? 1 : 0));
}

function parseMinutes(hhmm: string): number | null {
  const m = /^([0-2]\d):([0-5]\d)$/.exec(hhmm.trim());
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23) return null;
  return h * 60 + min;
}

function formatMinutes(total: number): string {
  const c = Math.max(0, Math.min(23 * 60 + 59, Math.round(total)));
  return `${String(Math.floor(c / 60)).padStart(2, '0')}:${String(c % 60).padStart(2, '0')}`;
}

export function previewPunctualTimes(
  startTime: string,
  endTime: string,
  matchCount: number,
): string[] {
  if (matchCount <= 0) return [];
  const startMin = parseMinutes(startTime);
  const endMin = parseMinutes(endTime);
  if (startMin === null || endMin === null || endMin <= startMin) return [];
  if (matchCount === 1) return [formatMinutes(startMin)];

  const windowMin = endMin - startMin;
  const rawStep = windowMin / matchCount;

  let grid = 15;
  if (rawStep % 30 === 0) grid = 30;
  else if (rawStep % 15 === 0) grid = 15;
  else if (rawStep % 10 === 0) grid = 10;
  else if (rawStep >= 45) grid = 15;
  else if (rawStep >= 20) grid = 10;
  else if (rawStep >= 10) grid = 5;
  else grid = 1;

  const times: number[] = [startMin];
  for (let i = 1; i < matchCount; i++) {
    const raw = startMin + i * rawStep;
    let snapped = Math.round(raw / grid) * grid;
    if (grid === 15) {
      const nearest30 = Math.round(raw / 30) * 30;
      if (Math.abs(nearest30 - raw) <= 5) snapped = nearest30;
    }
    const minAllowed = times[i - 1] + Math.max(grid, 5);
    if (snapped < minAllowed) {
      snapped = times[i - 1] + Math.max(Math.floor(rawStep), 5);
    }
    const maxAllowed = endMin - Math.max(5, Math.floor(rawStep * 0.5));
    if (snapped > maxAllowed && i === matchCount - 1) {
      snapped = Math.max(times[i - 1] + 5, Math.floor(maxAllowed / grid) * grid);
    }
    times.push(snapped);
  }
  return times.map(formatMinutes);
}
