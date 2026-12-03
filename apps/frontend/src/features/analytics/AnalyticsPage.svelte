<script lang="ts">
  import { BarChart3, CheckCircle2, ListTodo, Percent, PlayCircle } from "@lucide/svelte";
  import { analyticsApi } from "$lib/api";
  import { themeState } from "$lib/state/theme.svelte";
  import type { AnalyticsResponse } from "$lib/types";
  import PageHeader from "$lib/components/shared/PageHeader.svelte";
  import DataStateGuard from "$lib/components/shared/DataStateGuard.svelte";
  import StatCard from "@/features/overview/StatCard.svelte";
  import * as Card from "$lib/components/ui/card/index.js";
  import * as ToggleGroup from "$lib/components/ui/toggle-group/index.js";
  import { Input } from "$lib/components/ui/input/index.js";
  import {
    buildPriorityChartConfig,
    buildStatusChartConfig,
    buildTrendChartConfig,
    readChartPalette,
  } from "./utils/chart-configs";
  import ChartCanvas from "./components/ChartCanvas.svelte";
  import ContributorWorkloadCard from "./components/ContributorWorkloadCard.svelte";

  interface Props {
    teamSlug: string;
  }

  let { teamSlug }: Props = $props();

  type RangePreset = "7d" | "30d" | "90d" | "custom";
  let preset = $state<RangePreset>("30d");
  let customFrom = $state("");
  let customTo = $state("");
  let data = $state<AnalyticsResponse | null>(null);
  let loading = $state(true);
  let error = $state<string | null>(null);

  function computeRange(currentPreset: RangePreset): { from?: string; to?: string } {
    if (currentPreset === "custom") {
      return { from: customFrom || undefined, to: customTo || undefined };
    }
    const days = currentPreset === "7d" ? 7 : currentPreset === "30d" ? 30 : 90;
    const to = new Date();
    const from = new Date(to.getTime() - days * 24 * 60 * 60 * 1000);
    return { from: from.toISOString().slice(0, 10), to: to.toISOString().slice(0, 10) };
  }

  function handlePresetChange(next: string) {
    if (next === "7d" || next === "30d" || next === "90d" || next === "custom") {
      preset = next;
    }
  }

  $effect(() => {
    const slug = teamSlug;
    const range = computeRange(preset);
    if (preset === "custom" && !range.from && !range.to) return;
    void loadAnalytics(slug, range);
  });

  async function loadAnalytics(slug: string, params: { from?: string; to?: string }) {
    loading = true;
    error = null;
    try {
      data = await analyticsApi.get(slug, params);
    } catch (err) {
      error = err instanceof Error ? err.message : "Gagal memuat analitik proyek.";
    } finally {
      loading = false;
    }
  }

  const completionRate = $derived.by(() => {
    if (!data) return 0;
    const active = Math.max(0, data.summary.totalIssues - (data.summary.cancelled ?? 0));
    return active === 0 ? 0 : Math.round((data.summary.completed / active) * 100);
  });

  // Re-read CSS variables whenever Light/Dark mode or visual theme switches
  const palette = $derived.by(() => {
    void themeState.resolvedMode;
    void themeState.visualTheme;
    return readChartPalette();
  });

  const statusChartConfig = $derived(buildStatusChartConfig(data?.byStatus ?? [], palette));
  const priorityChartConfig = $derived(buildPriorityChartConfig(data?.byPriority ?? [], palette));
  const trendChartConfig = $derived(buildTrendChartConfig(data?.completionTrend ?? [], palette));
</script>

<PageHeader
  eyebrow={`Analitik ${teamSlug}`}
  title="Analitik Proyek"
  description="Pantau ringkasan penyelesaian, distribusi prioritas, tren harian, dan kontribusi anggota tim."
>
  {#snippet actions()}
    <ToggleGroup.Root
      type="single"
      variant="outline"
      size="sm"
      value={preset}
      onValueChange={handlePresetChange}
      aria-label="Rentang waktu analitik"
    >
      <ToggleGroup.Item value="7d" class="min-h-9 px-2.5 text-xs">7 Hari</ToggleGroup.Item>
      <ToggleGroup.Item value="30d" class="min-h-9 px-2.5 text-xs">30 Hari</ToggleGroup.Item>
      <ToggleGroup.Item value="90d" class="min-h-9 px-2.5 text-xs">90 Hari</ToggleGroup.Item>
      <ToggleGroup.Item value="custom" class="min-h-9 px-2.5 text-xs">Kustom</ToggleGroup.Item>
    </ToggleGroup.Root>
  {/snippet}
</PageHeader>

{#if preset === "custom"}
  <div class="mb-5 grid max-w-md grid-cols-2 gap-3">
    <Input type="date" class="h-11" aria-label="Dari tanggal" bind:value={customFrom} />
    <Input type="date" class="h-11" aria-label="Sampai tanggal" bind:value={customTo} />
  </div>
{/if}

<DataStateGuard
  {loading}
  {error}
  empty={!data || data.summary.totalIssues === 0}
  onRetry={() => void loadAnalytics(teamSlug, computeRange(preset))}
  emptyIcon={BarChart3}
  emptyTitle="Belum ada data issue pada rentang waktu ini"
  emptyDescription="Tambahkan atau selesaikan isu proyek, atau perluas rentang tanggal filter untuk melihat grafik analitik."
>
  {#if data}
    <div class="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
      <StatCard label="Total Isu" value={data.summary.totalIssues} hint={`${data.summary.openIssues} terbuka`} icon={ListTodo} />
      <StatCard label="Sedang Dikerjakan" value={data.summary.inProgress} hint="Dalam eksekusi" icon={PlayCircle} />
      <StatCard label="Selesai" value={data.summary.completed} hint="Tuntas pada periode" icon={CheckCircle2} />
      <StatCard label="Penyelesaian" value={`${completionRate}%`} hint="Rasio selesai" icon={Percent} />
    </div>

    <div class="mt-6 grid gap-4 lg:grid-cols-2">
      <Card.Root>
        <Card.Header class="pb-2">
          <Card.Title class="text-base">Distribusi Status</Card.Title>
        </Card.Header>
        <Card.Content>
          <ChartCanvas config={statusChartConfig} ariaLabel="Grafik distribusi status isu" />
        </Card.Content>
      </Card.Root>

      <Card.Root>
        <Card.Header class="pb-2">
          <Card.Title class="text-base">Distribusi Prioritas</Card.Title>
        </Card.Header>
        <Card.Content>
          <ChartCanvas config={priorityChartConfig} ariaLabel="Grafik distribusi prioritas isu" />
        </Card.Content>
      </Card.Root>

      <Card.Root>
        <Card.Header class="pb-2">
          <Card.Title class="text-base">Tren Pembuatan & Penyelesaian</Card.Title>
        </Card.Header>
        <Card.Content>
          <ChartCanvas config={trendChartConfig} ariaLabel="Grafik tren penyelesaian isu" />
        </Card.Content>
      </Card.Root>

      <ContributorWorkloadCard contributors={data.byAssignee} />
    </div>
  {/if}
</DataStateGuard>
