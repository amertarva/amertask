import type { ChartConfiguration } from "chart.js/auto";
import type { AnalyticsResponse } from "$lib/types";
import { readCssVar } from "$lib/utils/theme-vars";

export interface ChartPalette {
  text: string;
  grid: string;
  primary: string;
  accent: string;
  info: string;
  warn: string;
  danger: string;
  muted: string;
}

export function readChartPalette(): ChartPalette {
  return {
    text: readCssVar("--chart-text"),
    grid: readCssVar("--chart-grid"),
    primary: readCssVar("--chart-1"),
    accent: readCssVar("--chart-2"),
    info: readCssVar("--chart-3"),
    warn: readCssVar("--chart-4"),
    danger: readCssVar("--chart-5"),
    muted: readCssVar("--chart-muted"),
  };
}

export function buildStatusChartConfig(
  rows: AnalyticsResponse["byStatus"],
  palette: ChartPalette,
): ChartConfiguration {
  return {
    type: "doughnut",
    data: {
      labels: rows.map((r) => r.status.replaceAll("_", " ")),
      datasets: [
        {
          data: rows.map((r) => r.count),
          backgroundColor: [
            palette.primary,
            palette.accent,
            palette.info,
            palette.warn,
            palette.danger,
            palette.muted,
          ],
          borderWidth: 0,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: "bottom",
          labels: { color: palette.text, boxWidth: 12 },
        },
      },
    },
  };
}

export function buildPriorityChartConfig(
  rows: AnalyticsResponse["byPriority"],
  palette: ChartPalette,
): ChartConfiguration {
  return {
    type: "bar",
    data: {
      labels: rows.map((r) => r.priority.toUpperCase()),
      datasets: [
        {
          label: "Jumlah Isu",
          data: rows.map((r) => r.count),
          backgroundColor: [
            palette.danger,
            palette.warn,
            palette.accent,
            palette.primary,
          ],
          borderRadius: 6,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { ticks: { color: palette.text }, grid: { display: false } },
        y: {
          beginAtZero: true,
          ticks: { color: palette.text, precision: 0 },
          grid: { color: palette.grid },
        },
      },
    },
  };
}

export function buildTrendChartConfig(
  rows: AnalyticsResponse["completionTrend"],
  palette: ChartPalette,
): ChartConfiguration {
  return {
    type: "line",
    data: {
      labels: rows.map((r) => r.date.slice(5, 10)),
      datasets: [
        {
          label: "Selesai",
          data: rows.map((r) => r.completed),
          borderColor: palette.primary,
          backgroundColor: palette.primary,
          tension: 0.3,
        },
        {
          label: "Dibuat",
          data: rows.map((r) => r.created),
          borderColor: palette.accent,
          backgroundColor: palette.accent,
          tension: 0.3,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: "bottom",
          labels: { color: palette.text, boxWidth: 12 },
        },
      },
      scales: {
        x: { ticks: { color: palette.text }, grid: { display: false } },
        y: {
          beginAtZero: true,
          ticks: { color: palette.text, precision: 0 },
          grid: { color: palette.grid },
        },
      },
    },
  };
}
