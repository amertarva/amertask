<script lang="ts">
  import { FolderKanban, FolderPlus, Search } from "@lucide/svelte";
  import { usersApi } from "$lib/api";
  import { router } from "$lib/router/router.svelte";
  import { authState } from "$lib/state/auth.svelte";
  import { teamsState } from "$lib/state/teams.svelte";
  import type { UserActivity } from "$lib/types";
  import PageHeader from "$lib/components/shared/PageHeader.svelte";
  import DataStateGuard from "$lib/components/shared/DataStateGuard.svelte";
  import ContributionHeatmap from "$lib/components/shared/ContributionHeatmap.svelte";
  import { Button } from "$lib/components/ui/button/index.js";
  import { Input } from "$lib/components/ui/input/index.js";
  import ProjectCard from "./components/ProjectCard.svelte";

  let searchQuery = $state("");
  let activity = $state<UserActivity | null>(null);
  let loadingActivity = $state(true);

  $effect(() => {
    void teamsState.fetchTeams();
    void loadActivity();
  });

  async function loadActivity() {
    loadingActivity = true;
    try {
      activity = await usersApi.getUserActivity();
    } catch {
      activity = null;
    } finally {
      loadingActivity = false;
    }
  }

  const firstName = $derived(
    (authState.user?.name ?? "Pengguna").split(/\s+/)[0],
  );

  const filteredTeams = $derived.by(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return teamsState.teams;
    return teamsState.teams.filter(
      (team) =>
        team.name.toLowerCase().includes(q) ||
        team.slug.toLowerCase().includes(q) ||
        (team.type ?? "").toLowerCase().includes(q),
    );
  });
</script>

<PageHeader
  eyebrow="Beranda Workspace"
  title={`Halo, ${firstName}`}
  description="Pilih proyek aktif untuk melanjutkan pekerjaan atau buat workspace baru bersama tim Anda."
>
  {#snippet actions()}
    <Button
      class="min-h-11 w-full sm:w-auto bg-accent text-accent-foreground hover:bg-accent/90 font-semibold"
      onclick={() => router.navigate("/home/new-project")}
    >
      <FolderPlus class="size-4" strokeWidth={1.75} />
      Buat Proyek Baru
    </Button>
  {/snippet}
</PageHeader>

{#if teamsState.teams.length > 4}
  <div class="relative mb-5 max-w-md">
    <Search
      class="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
      strokeWidth={1.75}
    />
    <Input
      type="search"
      placeholder="Cari nama proyek, kode slug, atau jenis..."
      class="h-11 pl-10"
      bind:value={searchQuery}
    />
  </div>
{/if}

<DataStateGuard
  loading={teamsState.isLoading && !teamsState.hasLoaded}
  error={teamsState.error}
  empty={teamsState.hasLoaded && filteredTeams.length === 0}
  onRetry={() => void teamsState.fetchTeams(true)}
  emptyIcon={FolderKanban}
  emptyTitle={teamsState.teams.length === 0
    ? "Belum ada proyek di akun Anda"
    : "Tidak ada proyek yang cocok"}
  emptyDescription={teamsState.teams.length === 0
    ? "Buat proyek pertama Anda untuk mulai menyusun backlog, jadwal, dan dokumentasi tim."
    : "Coba ubah kata kunci pencarian untuk menemukan proyek Anda."}
>
  {#snippet emptyAction()}
    {#if teamsState.teams.length === 0}
      <Button
        class="min-h-11 bg-accent text-accent-foreground hover:bg-accent/90 font-semibold"
        onclick={() => router.navigate("/home/new-project")}
      >
        <FolderPlus class="size-4" strokeWidth={1.75} />
        Buat Proyek Pertama
      </Button>
    {:else}
      <Button
        variant="outline"
        class="min-h-11"
        onclick={() => (searchQuery = "")}
      >
        Reset Pencarian
      </Button>
    {/if}
  {/snippet}

  <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 lg:gap-4">
    {#each filteredTeams as team (team.id)}
      <ProjectCard {team} />
    {/each}
  </div>
</DataStateGuard>

<section class="mt-8">
  <ContributionHeatmap
    {activity}
    loading={loadingActivity}
    title="Riwayat Kontribusi Anda"
  />
</section>
