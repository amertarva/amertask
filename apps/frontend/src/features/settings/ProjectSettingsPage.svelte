<script lang="ts">
  import {
    AlertCircle,
    CheckCircle2,
    Info,
    Link2,
    Loader2,
    Save,
    Shield,
    SlidersHorizontal,
  } from "@lucide/svelte";
  import { teamsState } from "$lib/state/teams.svelte";
  import PageHeader from "$lib/components/shared/PageHeader.svelte";
  import DataStateGuard from "$lib/components/shared/DataStateGuard.svelte";
  import * as Alert from "$lib/components/ui/alert/index.js";
  import * as Tabs from "$lib/components/ui/tabs/index.js";
  import { Button } from "$lib/components/ui/button/index.js";
  import { Skeleton } from "$lib/components/ui/skeleton/index.js";
  import { ProjectSettingsController } from "./logic/settings.svelte";
  import { ProjectIntegrationsController } from "./logic/project-integrations.svelte";
  import ProjectInfoSection from "./components/ProjectInfoSection.svelte";
  import ProjectIntegrationsSection from "./components/ProjectIntegrationsSection.svelte";
  import ProjectGithubCard from "./components/ProjectGithubCard.svelte";
  import ProjectDiscordCard from "./components/ProjectDiscordCard.svelte";
  import ProjectAccessSection from "./components/ProjectAccessSection.svelte";

  interface Props {
    teamSlug: string;
  }

  let { teamSlug }: Props = $props();

  const initialQuery =
    typeof window !== "undefined"
      ? new URLSearchParams(window.location.search)
      : new URLSearchParams();

  const controller = new ProjectSettingsController();
  const integrations = new ProjectIntegrationsController();

  let activeTab = $state<"info" | "integrations" | "access">(
    initialQuery.get("tab") === "integrations" ? "integrations" : "info",
  );
  const oauthConnected = $state<string | null>(initialQuery.get("connected"));
  const oauthError = $state<string | null>(initialQuery.get("oauth_error"));

  const userRole = $derived(
    (teamsState.getTeamBySlug(teamSlug)?.role ?? "member").toLowerCase(),
  );
  const canEdit = $derived(
    userRole === "owner" || userRole === "admin" || userRole === "pm",
  );

  $effect(() => {
    const slug = teamSlug;
    void controller.load(slug);
    void integrations.load(slug);
  });
</script>

<PageHeader
  eyebrow={`Pengaturan ${teamSlug}`}
  title="Pengaturan Proyek"
  description="Kelola profil proyek, integrasi GitHub, Discord, Google Docs, serta hak akses tim."
/>

<DataStateGuard
  loading={controller.loading}
  error={controller.error}
  empty={!controller.settings}
  onRetry={() => void controller.load(teamSlug)}
  emptyTitle="Pengaturan tidak ditemukan"
  emptyDescription="Gagal membaca konfigurasi untuk proyek ini."
>
  {#if !canEdit}
    <Alert.Root class="mb-5">
      <Info class="size-4 text-primary" strokeWidth={1.75} />
      <Alert.Title>Mode Baca Saja</Alert.Title>
      <Alert.Description>
        Peran Anda saat ini adalah <strong class="uppercase">{userRole}</strong>. Hanya Owner, PM, atau Admin yang dapat mengubah pengaturan proyek.
      </Alert.Description>
    </Alert.Root>
  {/if}

  {#if controller.saveSuccess || integrations.notice || oauthConnected}
    <Alert.Root class="mb-5">
      <CheckCircle2 class="size-4 text-primary" strokeWidth={1.75} />
      <Alert.Description>
        {controller.saveSuccess ||
          integrations.notice ||
          `Channel ${oauthConnected} berhasil dihubungkan ke proyek ini.`}
      </Alert.Description>
    </Alert.Root>
  {/if}

  {#if integrations.warning}
    <Alert.Root class="mb-5">
      <Info class="size-4 text-primary" strokeWidth={1.75} />
      <Alert.Description>{integrations.warning}</Alert.Description>
    </Alert.Root>
  {/if}

  {#if controller.saveError || integrations.error || oauthError}
    <Alert.Root variant="destructive" class="mb-5">
      <AlertCircle class="size-4" strokeWidth={1.75} />
      <Alert.Description>
        {controller.saveError || integrations.error || oauthError}
      </Alert.Description>
    </Alert.Root>
  {/if}

  <div class="mb-5 md:hidden">
    <Tabs.Root bind:value={activeTab}>
      <Tabs.List class="grid w-full grid-cols-3">
        <Tabs.Trigger value="info" class="min-h-10">Info</Tabs.Trigger>
        <Tabs.Trigger value="integrations" class="min-h-10">Integrasi</Tabs.Trigger>
        <Tabs.Trigger value="access" class="min-h-10">Akses</Tabs.Trigger>
      </Tabs.List>
    </Tabs.Root>
  </div>

  <div class="md:flex md:items-start md:gap-8">
    <nav aria-label="Menu pengaturan proyek" class="hidden w-56 shrink-0 space-y-1 md:block">
      <button
        type="button"
        onclick={() => (activeTab = "info")}
        class={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors ${
          activeTab === "info"
            ? "bg-secondary text-foreground"
            : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
        }`}
      >
        <SlidersHorizontal class="size-4" strokeWidth={1.75} />
        Informasi Proyek
      </button>
      <button
        type="button"
        onclick={() => (activeTab = "integrations")}
        class={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors ${
          activeTab === "integrations"
            ? "bg-secondary text-foreground"
            : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
        }`}
      >
        <Link2 class="size-4" strokeWidth={1.75} />
        Integrasi Proyek
      </button>
      <button
        type="button"
        onclick={() => (activeTab = "access")}
        class={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors ${
          activeTab === "access"
            ? "bg-secondary text-foreground"
            : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
        }`}
      >
        <Shield class="size-4" strokeWidth={1.75} />
        Akses & Bahaya
      </button>
    </nav>

    <div class="min-w-0 flex-1 max-w-2xl space-y-5">
      {#if activeTab === "info"}
        <ProjectInfoSection
          bind:name={controller.name}
          bind:type={controller.type}
          bind:description={controller.description}
          bind:company={controller.company}
          bind:workArea={controller.workArea}
          bind:startDate={controller.startDate}
          bind:endDate={controller.endDate}
          bind:githubRepo={controller.githubRepo}
          disabled={!canEdit}
          onChange={() => controller.markDirty()}
        />
      {:else if activeTab === "integrations"}
        {#if integrations.loading}
          <Skeleton class="h-44 w-full rounded-xl" />
          <Skeleton class="h-44 w-full rounded-xl" />
        {:else if integrations.overview}
          <ProjectGithubCard
            {teamSlug}
            overview={integrations.overview}
            repos={integrations.repos}
            loadingRepos={integrations.loadingRepos}
            busy={integrations.busy}
            disabled={!canEdit}
            onLoadRepos={() => void integrations.loadRepos(teamSlug)}
            onConnectRepo={(repo) => void integrations.connectRepo(teamSlug, repo)}
            onDisconnect={() => void integrations.disconnect(teamSlug, "github")}
          />
          <ProjectDiscordCard
            overview={integrations.overview}
            busy={integrations.busy}
            disabled={!canEdit}
            onConnectDiscord={() => void integrations.connectDiscord(teamSlug)}
            onUpdateFlags={(flags) =>
              void integrations.updateDiscordFlags(teamSlug, flags)}
            onSendTest={() => void integrations.sendTestDiscord(teamSlug)}
            onDisconnect={() => void integrations.disconnect(teamSlug, "discord")}
          />
        {/if}

        <ProjectIntegrationsSection
          bind:googleDocsUrl={controller.googleDocsUrl}
          bind:separateDocsEnabled={controller.separateDocsEnabled}
          bind:backlogDocs={controller.backlogDocs}
          bind:planningDocs={controller.planningDocs}
          bind:executionDocs={controller.executionDocs}
          bind:rDocs={controller.rDocs}
          bind:srsDocs={controller.srsDocs}
          disabled={!canEdit}
          onChange={() => controller.markDirty()}
        />
      {:else}
        <ProjectAccessSection
          {teamSlug}
          teamName={controller.settings?.name ?? teamSlug}
          {userRole}
        />
      {/if}

      {#if activeTab !== "access" && canEdit}
        <div
          class="sticky bottom-16 z-20 -mx-4 border-t border-border bg-background/95 px-4 py-3 backdrop-blur-sm md:static md:mx-0 md:border-0 md:bg-transparent md:px-0"
        >
          <Button
            type="button"
            class="min-h-11 w-full sm:w-auto"
            disabled={!controller.isDirty || controller.saving}
            onclick={() => void controller.save(teamSlug)}
          >
            {#if controller.saving}
              <Loader2 class="size-4 animate-spin" strokeWidth={1.75} />
              Menyimpan...
            {:else}
              <Save class="size-4" strokeWidth={1.75} />
              Simpan Perubahan
            {/if}
          </Button>
        </div>
      {/if}
    </div>
  </div>
</DataStateGuard>
