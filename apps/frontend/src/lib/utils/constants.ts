import {
  AlertTriangle,
  Archive,
  ArrowDown,
  ArrowUp,
  Ban,
  CheckCircle2,
  Circle,
  GitPullRequest,
  Minus,
  Timer,
} from "@lucide/svelte";

export const STATUS_CONFIG = {
  backlog: {
    label: "Backlog",
    color: "status-backlog",
    icon: Archive,
  },
  todo: {
    label: "Perlu Dikerjakan",
    color: "status-todo",
    icon: Circle,
  },
  in_progress: {
    label: "Sedang Dikerjakan",
    color: "status-in-progress",
    icon: Timer,
  },
  in_review: {
    label: "Dalam Ulasan",
    color: "status-in-review",
    icon: GitPullRequest,
  },
  bug: {
    label: "Bug",
    color: "priority-urgent",
    icon: AlertTriangle,
  },
  done: {
    label: "Selesai",
    color: "status-done",
    icon: CheckCircle2,
  },
  cancelled: {
    label: "Dibatalkan",
    color: "status-cancelled",
    icon: Ban,
  },
} as const;

export const PRIORITY_CONFIG = {
  urgent: {
    label: "Mendesak",
    color: "priority-urgent",
    icon: AlertTriangle,
  },
  high: {
    label: "Tinggi",
    color: "priority-high",
    icon: ArrowUp,
  },
  medium: {
    label: "Sedang",
    color: "priority-medium",
    icon: Minus,
  },
  low: {
    label: "Rendah",
    color: "priority-low",
    icon: ArrowDown,
  },
} as const;

export const SORT_OPTIONS = [
  { value: "priority", label: "Prioritas" },
  { value: "status", label: "Status" },
  { value: "updated_at", label: "Terakhir Diperbarui" },
  { value: "created_at", label: "Tanggal Dibuat" },
  { value: "title", label: "Judul" },
] as const;

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) {
    return parts[0].substring(0, 2).toUpperCase();
  }
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function formatRelativeDate(date: string): string {
  const d = new Date(date);
  const now = new Date();
  const diff = now.getTime() - d.getTime();
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));

  if (days <= 0) return "Hari ini";
  if (days === 1) return "Kemarin";
  if (days < 7) return `${days} hari lalu`;
  if (days < 30) return `${Math.floor(days / 7)} minggu lalu`;
  if (days < 365) return `${Math.floor(days / 30)} bulan lalu`;
  return `${Math.floor(days / 365)} tahun lalu`;
}

export function formatIssueNumber(teamSlug: string, number: number): string {
  return `${teamSlug}-${number}`;
}
