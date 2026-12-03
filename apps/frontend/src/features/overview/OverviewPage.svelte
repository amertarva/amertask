<script lang="ts">
  import {
    Archive,
    BookOpen,
    CalendarRange,
    CheckCircle2,
    ListTodo,
    PlayCircle,
    Users,
  } from "@lucide/svelte";
  import { teamsApi, usersApi } from "$lib/api";
  import Link from "$lib/router/Link.svelte";
  import type { TeamDetail, TeamMember, UserActivity } from "$lib/types";
  import PageHeader from "$lib/components/shared/PageHeader.svelte";
  import DataStateGuard from "$lib/components/shared/DataStateGuard.svelte";
  import ContributionHeatmap from "$lib/components/shared/ContributionHeatmap.svelte";
  import * as Card from "$lib/components/ui/card/index.js";
  import { Badge } from "$lib/components/ui/badge/index.js";
  import { Progress } from "$lib/components/ui/progress/index.js";
  import StatCard from "./StatCard.svelte";

  interface Props {
    teamSlug: string;
  }

  let { teamSlug }: Props = $props();

  let team = $state<TeamDetail | null>(null);
  let members = $state<TeamMember[]>([]);
  let activity = $state<UserActivity | null>(null);
  let loading = $state(true);
  let error = $state<string | null>(null);

  $effect(() => {
    const slug = teamSlug;
    void loadOverview(slug);
  });

  async function loadOverview(slug: string) {
    loading = true;
    error = null;
    try {
      const [teamRes, membersRes, activityRes] = await Promise.all([
        teamsApi.getBySlug(slug),
        teamsApi.getMembers(slug).catch(() => ({ members: [] })),
        usersApi.getUserActivity().catch(() => null),
      ]);
      team = teamRes;
      members = membersRes.members;
      activity = activityRes;
    } catch (err) {
      error =
        err instanceof Error ? err.message : "Gagal memuat ringkasan proyek.";
    } finally {
      loading = false;
    }
  }

  const completionPercent = $derived.by(() => {
    if (!team) return 0;
    const activeTotal = Math.max(0, team.stats.totalIssues - (team.stats.cancelled ?? 0));
    if (activeTotal === 0) return 0;
    return Math.round((team.stats.completed / activeTotal) * 100);
  });

  const quickActions = $derived([
    {
      href: `/projects/${teamSlug}/backlog`,
      label: "Buka Backlog",
      desc: "Prioritaskan tugas baru",
      icon: Archive,
    },
    {
      href: `/projects/${teamSlug}/planning`,
      label: "Buka Planning",
      desc: "Jadwal & promosi eksekusi",
      icon: CalendarRange,
    },
    {
      href: `/projects/${teamSlug}/issues`,
      label: "Lihat Board",
      desc: "Pantau status semua isu",
      icon: ListTodo,
    },
    {
      href: `/projects/${teamSlug}/srs`,
      label: "Dokumen SRS",
      desc: "Susun spesifikasi & ekspor",
      icon: BookOpen,
    },
  ]);

  function formatType(type?: string): string {
    const map: Record<string, string> = {
      it: "Proyek IT",
      konstruksi: "Konstruksi",
      tugas: "Tugas / Akademik",
    };
    return map[(type ?? "").toLowerCase()] ?? (type || "Proyek");
  }
</script>

<PageHeader
  eyebrow={`Workspace ${teamSlug}`}
  title={team?.name ?? teamSlug}
  description="Ringkasan progres isu, akses cepat modul utama, dan peta kontribusi aktivitas."
>
  {#snippet actions()}
    {#if team}
      <div class="flex flex-wrap items-center gap-2">
        <Badge variant="secondary">{formatType(team.type)}</Badge>
        {#if team.startDate || team.endDate}
          <Badge variant="outline" class="font-mono text-xs">
            {team.startDate || "-"} s.d. {team.endDate || "-"}
          </Badge>
        {/if}
      </div>
    {/if}
  {/snippet}
</PageHeader>

<DataStateGuard
  {loading}
  {error}
  empty={!team}
  onRetry={() => void loadOverview(teamSlug)}
  emptyTitle="Proyek tidak ditemukan"
  emptyDescription="Pastikan Anda memiliki akses ke proyek ini."
>
  {#if team}
    <div class="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
      <StatCard
        label="Total Isu"
        value={team.stats.totalIssues}
        hint={`${team.stats.openIssues} terbuka`}
        icon={ListTodo}
      />
      <StatCard
        label="Dikerjakan"
        value={team.stats.inProgress}
        hint="Sedang berjalan"
        icon={PlayCircle}
      />
      <StatCard
        label="Selesai"
        value={team.stats.completed}
        hint={`${completionPercent}% tuntas`}
        icon={CheckCircle2}
      />
      <StatCard
        label="Anggota Tim"
        value={members.length}
        hint="Aktif di workspace"
        icon={Users}
      />
    </div>

    <div class="mt-6 grid gap-5 lg:grid-cols-3">
      <div class="space-y-5 lg:col-span-2">
        <Card.Root>
          <Card.Header class="pb-3">
            <div class="flex items-center justify-between gap-2">
              <Card.Title class="text-base">Progres Penyelesaian Proyek</Card.Title>
              <span class="font-mono text-sm font-bold tabular-nums text-primary">
                {completionPercent}%
              </span>
            </div>
            <Card.Description>
              {team.stats.completed} dari {Math.max(0, team.stats.totalIssues - (team.stats.cancelled ?? 0))} isu aktif telah selesai.
            </Card.Description>
          </Card.Header>
          <Card.Content>
            <Progress value={completionPercent} class="h-2.5" />
          </Card.Content>
        </Card.Root>

        <div class="space-y-3">
          <h2 class="text-sm font-semibold text-foreground">Aksi Cepat</h2>
          <div class="grid grid-cols-2 gap-3">
            {#each quickActions as item (item.href)}
              {@const Icon = item.icon}
              <Link
                href={item.href}
                class="flex min-h-20 flex-col justify-between rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/50 hover:bg-card/80"
              >
                <div class="flex size-9 items-center justify-center rounded-lg bg-secondary text-primary">
                  <Icon class="size-4" strokeWidth={1.75} />
                </div>
                <div class="mt-3">
                  <p class="text-sm font-semibold text-foreground">{item.label}</p>
                  <p class="text-xs text-muted-foreground">{item.desc}</p>
                </div>
              </Link>
            {/each}
          </div>
        </div>
      </div>

      <div class="h-fit">
        <ContributionHeatmap
          {activity}
          compact
          title="Peta Aktivitas Anda"
        />
      </div>
    </div>
  {/if}
</DataStateGuard>
