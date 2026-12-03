import type { Component } from "svelte";
import {
  AlertTriangle,
  Archive,
  BarChart3,
  BookOpen,
  CalendarRange,
  FileText,
  GanttChart,
  GitBranch,
  LayoutDashboard,
  ListTodo,
  PlayCircle,
  Settings,
  Users,
} from "@lucide/svelte";

export interface ProjectNavItem {
  href: string;
  label: string;
  icon: Component<{ class?: string; strokeWidth?: number }>;
  exact?: boolean;
}

export interface ProjectNavGroup {
  title: string;
  items: ProjectNavItem[];
}

export function getProjectNavGroups(teamSlug: string): ProjectNavGroup[] {
  return [
    {
      title: "Inti",
      items: [
        { href: `/projects/${teamSlug}`, label: "Ringkasan", icon: LayoutDashboard, exact: true },
        { href: `/projects/${teamSlug}/backlog`, label: "Backlog", icon: Archive },
        { href: `/projects/${teamSlug}/triage`, label: "Triage", icon: AlertTriangle },
        { href: `/projects/${teamSlug}/planning`, label: "Planning", icon: CalendarRange },
        { href: `/projects/${teamSlug}/execution`, label: "Eksekusi", icon: PlayCircle },
        { href: `/projects/${teamSlug}/issues`, label: "Semua Isu", icon: ListTodo },
      ],
    },
    {
      title: "Jadwal & Visual",
      items: [
        { href: `/projects/${teamSlug}/graph`, label: "Dependency Graph", icon: GitBranch },
        { href: `/projects/${teamSlug}/gantt`, label: "Gantt Chart", icon: GanttChart },
      ],
    },
    {
      title: "Dokumentasi",
      items: [
        { href: `/projects/${teamSlug}/requirements`, label: "Requirements", icon: FileText },
        { href: `/projects/${teamSlug}/srs`, label: "Dokumen SRS", icon: BookOpen },
      ],
    },
    {
      title: "Manajemen",
      items: [
        { href: `/projects/${teamSlug}/analytics`, label: "Analitik", icon: BarChart3 },
        { href: `/projects/${teamSlug}/team`, label: "Tim & Anggota", icon: Users },
        { href: `/projects/${teamSlug}/settings`, label: "Pengaturan Proyek", icon: Settings },
      ],
    },
  ];
}

export function getProjectMobileTabs(teamSlug: string): ProjectNavItem[] {
  return [
    { href: `/projects/${teamSlug}`, label: "Ringkas", icon: LayoutDashboard, exact: true },
    { href: `/projects/${teamSlug}/execution`, label: "Kerja", icon: PlayCircle, exact: false },
    { href: `/projects/${teamSlug}/planning`, label: "Rencana", icon: CalendarRange, exact: false },
    { href: `/projects/${teamSlug}/issues`, label: "Isu", icon: ListTodo, exact: false },
  ];
}
