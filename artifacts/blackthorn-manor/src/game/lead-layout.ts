/** Six description lines maximum, and titles are never borrowed or hidden. */
export function allocateLeadLines(fullLineCounts: number[], active: number | null, count: number): number[] {
  const allocated = Array.from({ length: count }, () => 2);
  if (active === null || active >= count || (fullLineCounts[active] ?? 2) <= 2) return allocated;
  // Spare slots can supply lines without moving the map beyond the three-Lead maximum.
  let needed = fullLineCounts[active] - 2;
  const spare = Math.min(Math.max(0, 3 - count) * 2, needed);
  allocated[active] += spare;
  needed -= spare;
  const donors = active === 2 ? [1] : active === 1 ? [2] : [2, 1];
  for (const donor of donors.filter(index => index < count)) {
    const borrowed = Math.min(allocated[donor], needed);
    allocated[donor] -= borrowed;
    allocated[active] += borrowed;
    needed -= borrowed;
  }
  return allocated;
}
