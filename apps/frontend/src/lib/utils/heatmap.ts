export type HeatmapRange = "12m" | "6m" | "3m";

export interface HeatmapCell {
  dateStr: string;
  dateLabel: string;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
  isToday: boolean;
  isFuture: boolean;
}

export interface HeatmapMonthLabel {
  label: string;
  weekIndex: number;
}

export interface HeatmapGrid {
  weeks: HeatmapCell[][];
  monthLabels: HeatmapMonthLabel[];
  totalInRange: number;
  activeDaysInRange: number;
  maxCount: number;
}

function toIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getIntensityLevel(count: number, maxCount: number): 0 | 1 | 2 | 3 | 4 {
  if (count <= 0) return 0;
  if (maxCount <= 4) {
    if (count === 1) return 1;
    if (count === 2) return 2;
    if (count === 3) return 3;
    return 4;
  }
  const ratio = count / maxCount;
  if (ratio <= 0.25) return 1;
  if (ratio <= 0.5) return 2;
  if (ratio <= 0.75) return 3;
  return 4;
}

export function getWeekCountForRange(range: HeatmapRange): number {
  if (range === "3m") return 14;
  if (range === "6m") return 26;
  return 52;
}

export function buildHeatmapGrid(
  activities: Array<{ date: string; count: number }>,
  weekCount: number,
): HeatmapGrid {
  const activityMap = new Map<string, number>();
  for (const item of activities) {
    const key = item.date.slice(0, 10);
    activityMap.set(key, (activityMap.get(key) ?? 0) + item.count);
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayIso = toIsoDate(today);

  // Align grid end to the Saturday of the current week so columns stay Mon-Sun / Sun-Sat crisp
  const endSundayOffset = 6 - today.getDay();
  const gridEnd = new Date(today);
  gridEnd.setDate(today.getDate() + endSundayOffset);

  const gridStart = new Date(gridEnd);
  gridStart.setDate(gridEnd.getDate() - (weekCount * 7 - 1));

  const rawCounts: number[] = [];
  const tempWeeks: Array<Array<{ date: Date; dateStr: string; count: number; isFuture: boolean }>> = [];

  for (let w = 0; w < weekCount; w++) {
    const week: Array<{ date: Date; dateStr: string; count: number; isFuture: boolean }> = [];
    for (let d = 0; d < 7; d++) {
      const cellDate = new Date(gridStart);
      cellDate.setDate(gridStart.getDate() + w * 7 + d);
      const dateStr = toIsoDate(cellDate);
      const isFuture = cellDate.getTime() > today.getTime();
      const count = isFuture ? 0 : (activityMap.get(dateStr) ?? 0);
      if (count > 0) rawCounts.push(count);
      week.push({ date: cellDate, dateStr, count, isFuture });
    }
    tempWeeks.push(week);
  }

  const maxCount = rawCounts.length > 0 ? Math.max(...rawCounts) : 0;
  let totalInRange = 0;
  let activeDaysInRange = 0;

  const weeks: HeatmapCell[][] = tempWeeks.map((week) =>
    week.map((item) => {
      if (item.count > 0) {
        totalInRange += item.count;
        activeDaysInRange += 1;
      }
      return {
        dateStr: item.dateStr,
        dateLabel: item.date.toLocaleDateString("id-ID", {
          weekday: "short",
          day: "numeric",
          month: "short",
          year: "numeric",
        }),
        count: item.count,
        level: item.isFuture ? 0 : getIntensityLevel(item.count, maxCount),
        isToday: item.dateStr === todayIso,
        isFuture: item.isFuture,
      };
    }),
  );

  // Place month labels at the first week containing a new month (with >= 3 cols gap)
  const monthLabels: HeatmapMonthLabel[] = [];
  let lastMonth = -1;
  let lastLabelWeek = -4;

  tempWeeks.forEach((week, weekIndex) => {
    const firstValidDay = week.find((d) => d.date.getDate() <= 7) ?? week[0];
    const month = firstValidDay.date.getMonth();
    if (month !== lastMonth && weekIndex - lastLabelWeek >= 3) {
      monthLabels.push({
        label: firstValidDay.date.toLocaleDateString("id-ID", { month: "short" }),
        weekIndex,
      });
      lastMonth = month;
      lastLabelWeek = weekIndex;
    }
  });

  return {
    weeks,
    monthLabels,
    totalInRange,
    activeDaysInRange,
    maxCount,
  };
}
