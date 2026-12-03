import type { GraphEdge, GraphNode } from "$lib/types";

export type GanttScale = "day" | "week" | "month";

export interface GanttTopGroup {
  label: string;
  leftPx: number;
  widthPx: number;
}

export interface GanttColumnTick {
  key: string;
  label: string;
  subLabel?: string;
  leftPx: number;
  widthPx: number;
  isWeekend: boolean;
  isToday: boolean;
}

export interface GanttBarItem {
  task: GraphNode;
  rowIndex: number;
  startMs: number;
  endMs: number;
  durationDays: number;
  leftPx: number;
  widthPx: number;
  progress: number;
  isCritical: boolean;
}

export interface GanttConnector {
  id: string;
  path: string;
  isCritical: boolean;
}

export interface GanttTimeline {
  minMs: number;
  maxMs: number;
  totalDays: number;
  totalWidthPx: number;
  dayWidthPx: number;
  rowHeightPx: number;
  todayOffsetPx: number | null;
  topGroups: GanttTopGroup[];
  ticks: GanttColumnTick[];
  bars: GanttBarItem[];
  connectors: GanttConnector[];
}

const DAY_MS = 1000 * 60 * 60 * 24;
export const GANTT_ROW_HEIGHT = 58;

export function getDayWidth(scale: GanttScale): number {
  if (scale === "day") return 42;
  if (scale === "week") return 22;
  return 10;
}

export function getTaskProgress(status: string): number {
  switch (status) {
    case "done":
      return 100;
    case "in_review":
      return 78;
    case "in_progress":
      return 48;
    case "bug":
      return 35;
    default:
      return 0;
  }
}

function startOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function buildGanttTimeline(
  tasks: GraphNode[],
  edges: GraphEdge[],
  criticalSet: Set<string>,
  scale: GanttScale,
): GanttTimeline {
  const dayWidthPx = getDayWidth(scale);
  const today = startOfDay(new Date());
  const todayMs = today.getTime();

  const normalized = tasks.map((task) => {
    const start = task.start_date ? startOfDay(new Date(task.start_date)) : today;
    const defaultDays = Math.max(1, Math.ceil((task.estimated_hours || 8) / 8));
    const end = task.due_date
      ? startOfDay(new Date(task.due_date))
      : new Date(start.getTime() + (defaultDays - 1) * DAY_MS);
    const startMs = start.getTime();
    const endMs = Math.max(startMs, end.getTime()) + DAY_MS;
    const durationDays = Math.max(1, Math.round((endMs - startMs) / DAY_MS));
    return { task, startMs, endMs, durationDays };
  });

  if (normalized.length === 0) {
    return {
      minMs: todayMs,
      maxMs: todayMs + 14 * DAY_MS,
      totalDays: 14,
      totalWidthPx: 14 * dayWidthPx,
      dayWidthPx,
      rowHeightPx: GANTT_ROW_HEIGHT,
      todayOffsetPx: 0,
      topGroups: [],
      ticks: [],
      bars: [],
      connectors: [],
    };
  }

  const padBefore = scale === "day" ? 3 : scale === "week" ? 7 : 14;
  const padAfter = scale === "day" ? 6 : scale === "week" ? 14 : 28;
  const minMs = Math.min(...normalized.map((item) => item.startMs)) - padBefore * DAY_MS;
  let maxMs = Math.max(...normalized.map((item) => item.endMs)) + padAfter * DAY_MS;
  const minTotalDays = scale === "day" ? 18 : scale === "week" ? 35 : 90;
  const totalDays = Math.max(minTotalDays, Math.ceil((maxMs - minMs) / DAY_MS));
  maxMs = minMs + totalDays * DAY_MS;
  const totalWidthPx = totalDays * dayWidthPx;

  const todayOffsetPx =
    todayMs >= minMs && todayMs <= maxMs
      ? Math.round(((todayMs - minMs) / DAY_MS) * dayWidthPx + dayWidthPx / 2)
      : null;

  // Build top-tier month/year grouping spans
  const topGroups: GanttTopGroup[] = [];
  for (let d = 0; d < totalDays; d++) {
    const cur = new Date(minMs + d * DAY_MS);
    const label =
      scale === "month"
        ? String(cur.getFullYear())
        : cur.toLocaleDateString("id-ID", { month: "long", year: "numeric" });
    const last = topGroups[topGroups.length - 1];
    if (last && last.label === label) {
      last.widthPx += dayWidthPx;
    } else {
      topGroups.push({
        label,
        leftPx: d * dayWidthPx,
        widthPx: dayWidthPx,
      });
    }
  }

  // Build bottom-tier ticks
  const ticks: GanttColumnTick[] = [];
  if (scale === "day") {
    for (let d = 0; d < totalDays; d++) {
      const cur = new Date(minMs + d * DAY_MS);
      const dow = cur.getDay();
      ticks.push({
        key: `d-${d}`,
        label: String(cur.getDate()),
        subLabel: cur.toLocaleDateString("id-ID", { weekday: "short" }).slice(0, 2),
        leftPx: d * dayWidthPx,
        widthPx: dayWidthPx,
        isWeekend: dow === 0 || dow === 6,
        isToday: cur.getTime() === todayMs,
      });
    }
  } else if (scale === "week") {
    for (let d = 0; d < totalDays; d += 7) {
      const span = Math.min(7, totalDays - d);
      const startDate = new Date(minMs + d * DAY_MS);
      const endDate = new Date(minMs + (d + span - 1) * DAY_MS);
      ticks.push({
        key: `w-${d}`,
        label: `${startDate.getDate()} - ${endDate.getDate()} ${endDate.toLocaleDateString("id-ID", { month: "short" })}`,
        leftPx: d * dayWidthPx,
        widthPx: span * dayWidthPx,
        isWeekend: false,
        isToday: todayMs >= startDate.getTime() && todayMs <= endDate.getTime(),
      });
    }
  } else {
    let cursor = 0;
    while (cursor < totalDays) {
      const cur = new Date(minMs + cursor * DAY_MS);
      const month = cur.getMonth();
      const year = cur.getFullYear();
      let span = 1;
      while (cursor + span < totalDays) {
        const next = new Date(minMs + (cursor + span) * DAY_MS);
        if (next.getMonth() !== month || next.getFullYear() !== year) break;
        span++;
      }
      ticks.push({
        key: `m-${year}-${month}`,
        label: cur.toLocaleDateString("id-ID", { month: "short" }),
        leftPx: cursor * dayWidthPx,
        widthPx: span * dayWidthPx,
        isWeekend: false,
        isToday: today.getMonth() === month && today.getFullYear() === year,
      });
      cursor += span;
    }
  }

  const bars: GanttBarItem[] = normalized.map(
    ({ task, startMs, endMs, durationDays }, rowIndex) => {
      const offsetDays = (startMs - minMs) / DAY_MS;
      return {
        task,
        rowIndex,
        startMs,
        endMs,
        durationDays,
        leftPx: Math.round(offsetDays * dayWidthPx),
        widthPx: Math.max(36, Math.round(durationDays * dayWidthPx)),
        progress: getTaskProgress(task.status),
        isCritical: criticalSet.has(task.id),
      };
    },
  );

  // Build orthogonal SVG dependency connectors between visible bars
  const barById = new Map(bars.map((b) => [b.task.id, b]));
  const connectors: GanttConnector[] = [];
  for (const edge of edges) {
    const src = barById.get(edge.depends_on);
    const dst = barById.get(edge.issue_id);
    if (!src || !dst) continue;

    const x1 = src.leftPx + src.widthPx;
    const y1 = src.rowIndex * GANTT_ROW_HEIGHT + GANTT_ROW_HEIGHT / 2;
    const x2 = dst.leftPx;
    const y2 = dst.rowIndex * GANTT_ROW_HEIGHT + GANTT_ROW_HEIGHT / 2;

    let path: string;
    const elbow = 12;
    if (x2 >= x1 + elbow * 2) {
      const midX = Math.round(x1 + (x2 - x1) / 2);
      path = `M ${x1} ${y1} H ${midX} V ${y2} H ${x2}`;
    } else {
      const midY = y1 < y2 ? y1 + GANTT_ROW_HEIGHT / 2 : y1 - GANTT_ROW_HEIGHT / 2;
      path = `M ${x1} ${y1} H ${x1 + elbow} V ${midY} H ${x2 - elbow} V ${y2} H ${x2}`;
    }

    connectors.push({
      id: `${edge.depends_on}->${edge.issue_id}`,
      path,
      isCritical: src.isCritical && dst.isCritical,
    });
  }

  return {
    minMs,
    maxMs,
    totalDays,
    totalWidthPx,
    dayWidthPx,
    rowHeightPx: GANTT_ROW_HEIGHT,
    todayOffsetPx,
    topGroups,
    ticks,
    bars,
    connectors,
  };
}
