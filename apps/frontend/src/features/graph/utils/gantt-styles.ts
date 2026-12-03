import type { GanttBarItem } from "./gantt-geometry";

export const GANTT_STATUS_LEGEND = [
  { key: "todo", label: "Perlu Dikerjakan", dot: "bg-status-todo" },
  { key: "in_progress", label: "Dikerjakan", dot: "bg-status-in-progress" },
  { key: "in_review", label: "Ulasan", dot: "bg-status-in-review" },
  { key: "done", label: "Selesai", dot: "bg-status-done" },
  { key: "bug", label: "Terkendala", dot: "bg-status-bug" },
] as const;

export function getStatusDotClass(status: string): string {
  switch (status) {
    case "done":
      return "bg-status-done";
    case "in_progress":
      return "bg-status-in-progress";
    case "in_review":
      return "bg-status-in-review";
    case "bug":
      return "bg-status-bug";
    default:
      return "bg-status-todo";
  }
}

export function getGanttBarClasses(bar: GanttBarItem): string {
  if (bar.isCritical) {
    return "bg-accent text-accent-foreground border border-warning/40";
  }
  switch (bar.task.status) {
    case "done":
      return "bg-status-done text-status-done-foreground border border-status-done/40";
    case "in_progress":
      return "bg-status-in-progress text-status-in-progress-foreground border border-status-in-progress/40";
    case "in_review":
      return "bg-status-in-review text-status-in-review-foreground border border-status-in-review/40";
    case "bug":
      return "bg-status-bug text-status-bug-foreground border border-status-bug/40";
    default:
      return "bg-status-todo text-status-todo-foreground border border-status-todo/40";
  }
}
