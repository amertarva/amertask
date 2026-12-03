<script lang="ts">
  import {
    AlertCircle,
    ArrowLeft,
    Loader2,
    LogOut,
    Trash2,
  } from "@lucide/svelte";
  import { issuesApi, teamsApi } from "$lib/api";
  import Link from "$lib/router/Link.svelte";
  import { router } from "$lib/router/router.svelte";
  import { authState } from "$lib/state/auth.svelte";
  import { teamsState } from "$lib/state/teams.svelte";
  import type { Issue, TeamMember } from "$lib/types";
  import {
    formatIssueNumber,
    getInitials,
    STATUS_CONFIG,
  } from "$lib/utils/constants";
  import DataStateGuard from "$lib/components/shared/DataStateGuard.svelte";
  import ResponsiveDialog from "$lib/components/shared/ResponsiveDialog.svelte";
  import * as Alert from "$lib/components/ui/alert/index.js";
  import * as Avatar from "$lib/components/ui/avatar/index.js";
  import * as Card from "$lib/components/ui/card/index.js";
  import { Badge } from "$lib/components/ui/badge/index.js";
  import { Button } from "$lib/components/ui/button/index.js";

  interface Props {
    teamSlug: string;
    memberId: string;
  }

  let { teamSlug, memberId }: Props = $props();

  let member = $state<TeamMember | null>(null);
  let assignedIssues = $state<Issue[]>([]);
  let loading = $state(true);
  let error = $state<string | null>(null);
  let confirmOpen = $state(false);
  let actionLoading = $state(false);
  let actionError = $state<string | null>(null);

  const currentRole = $derived(
    (teamsState.getTeamBySlug(teamSlug)?.role ?? "member").toLowerCase(),
  );
  const isSelf = $derived(member?.id === authState.user?.id);
  const canLeave = $derived(isSelf && member?.role !== "owner");
  const canRemove = $derived(
    !isSelf &&
      member?.role !== "owner" &&
      (currentRole === "owner" || currentRole === "admin" || currentRole === "pm"),
  );

  $effect(() => {
    const slug = teamSlug;
    const id = memberId;
    void loadDetail(slug, id);
  });

  async function loadDetail(slug: string, id: string) {
    loading = true;
    error = null;
    try {
      const [memberRes, issuesRes] = await Promise.all([
        teamsApi.getMemberDetail(slug, id),
        issuesApi.list(slug, { assigneeId: id, limit: 30 }).catch(() => ({
          issues: [],
          pagination: { page: 1, limit: 30, total: 0, totalPages: 1 },
        })),
      ]);
      member = memberRes.member;
      assignedIssues = issuesRes.issues;
    } catch (err) {
      error =
        err instanceof Error ? err.message : "Gagal memuat profil anggota.";
    } finally {
      loading = false;
    }
  }

  async function handleConfirmAction() {
    if (!member) return;
    actionLoading = true;
    actionError = null;
    try {
      if (canLeave) {
        await teamsApi.leaveTeam(teamSlug);
        teamsState.invalidate();
        await teamsState.fetchTeams(true);
        confirmOpen = false;
        router.replace("/home");
      } else if (canRemove) {
        await teamsApi.removeMember(teamSlug, member.id);
        confirmOpen = false;
        router.replace(`/projects/${teamSlug}/team`);
      }
    } catch (err) {
      actionError =
        err instanceof Error ? err.message : "Gagal memproses aksi keanggotaan.";
    } finally {
      actionLoading = false;
    }
  }
</script>

<div class="mb-5">
  <Link
    href={`/projects/${teamSlug}/team`}
    class="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
  >
    <ArrowLeft class="size-4" strokeWidth={1.75} />
    Kembali ke Daftar Tim
  </Link>
</div>

<DataStateGuard
  {loading}
  {error}
  empty={!member}
  onRetry={() => void loadDetail(teamSlug, memberId)}
  emptyTitle="Anggota tidak ditemukan"
  emptyDescription="Data anggota mungkin sudah dihapus dari proyek ini."
>
  {#if member}
    <div class="grid gap-5 lg:grid-cols-3">
      <Card.Root class="h-fit">
        <Card.Content class="p-6 text-center space-y-4">
          <Avatar.Root class="mx-auto size-16">
            {#if member.avatar}
              <Avatar.Image src={member.avatar} alt={member.name} />
            {/if}
            <Avatar.Fallback class="bg-primary/15 text-primary text-lg font-bold">
              {member.initials || getInitials(member.name)}
            </Avatar.Fallback>
          </Avatar.Root>
          <div>
            <h1 class="text-lg font-bold text-foreground">{member.name}</h1>
            <p class="text-sm text-muted-foreground">{member.email}</p>
          </div>
          <div class="flex items-center justify-center gap-2">
            <Badge variant="secondary" class="uppercase">{member.role}</Badge>
            {#if isSelf}
              <Badge variant="outline">Anda</Badge>
            {/if}
          </div>
          <p class="text-xs text-muted-foreground">
            Bergabung {new Date(member.joinedAt).toLocaleDateString("id-ID", {
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </p>

          {#if canLeave || canRemove}
            <div class="pt-3 border-t border-border">
              <Button
                variant="destructive"
                class="min-h-11 w-full"
                onclick={() => (confirmOpen = true)}
              >
                {#if canLeave}
                  <LogOut class="size-4" strokeWidth={1.75} />
                  Keluar dari Tim
                {:else}
                  <Trash2 class="size-4" strokeWidth={1.75} />
                  Keluarkan Anggota
                {/if}
              </Button>
            </div>
          {/if}
        </Card.Content>
      </Card.Root>

      <Card.Root class="lg:col-span-2">
        <Card.Header>
          <Card.Title class="text-base">
            Isu yang Ditugaskan ({assignedIssues.length})
          </Card.Title>
          <Card.Description>
            Daftar tugas aktif dan selesai yang menjadi tanggung jawab {member.name}.
          </Card.Description>
        </Card.Header>
        <Card.Content>
          {#if assignedIssues.length === 0}
            <p class="text-sm text-muted-foreground">
              Belum ada isu yang ditugaskan kepada anggota ini.
            </p>
          {:else}
            <div class="divide-y divide-border">
              {#each assignedIssues as issue (issue.id)}
                {@const statusMeta = STATUS_CONFIG[issue.status]}
                <div class="flex flex-col gap-1.5 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div class="min-w-0">
                    <span class="font-mono text-xs text-muted-foreground">
                      {formatIssueNumber(teamSlug, issue.number)}
                    </span>
                    <p class="truncate text-sm font-medium text-foreground">
                      {issue.title}
                    </p>
                  </div>
                  <Badge variant="outline" class="w-fit text-xs">
                    {statusMeta?.label ?? issue.status}
                  </Badge>
                </div>
              {/each}
            </div>
          {/if}
        </Card.Content>
      </Card.Root>
    </div>
  {/if}
</DataStateGuard>

<ResponsiveDialog
  bind:open={confirmOpen}
  title={canLeave ? "Keluar dari Proyek?" : "Keluarkan Anggota?"}
  description={canLeave
    ? `Anda akan kehilangan akses ke proyek ${teamSlug} hingga diundang kembali.`
    : `${member?.name ?? "Anggota ini"} akan dihapus dari proyek ${teamSlug}.`}
>
  {#if actionError}
    <Alert.Root variant="destructive" class="mb-3">
      <AlertCircle class="size-4" strokeWidth={1.75} />
      <Alert.Description>{actionError}</Alert.Description>
    </Alert.Root>
  {/if}
  {#snippet footer()}
    <div class="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
      <Button
        variant="outline"
        class="min-h-11 sm:min-h-9"
        disabled={actionLoading}
        onclick={() => (confirmOpen = false)}
      >
        Batal
      </Button>
      <Button
        variant="destructive"
        class="min-h-11 sm:min-h-9"
        disabled={actionLoading}
        onclick={handleConfirmAction}
      >
        {#if actionLoading}
          <Loader2 class="size-4 animate-spin" strokeWidth={1.75} />
          Memproses...
        {:else if canLeave}
          Ya, Keluar
        {:else}
          Ya, Keluarkan
        {/if}
      </Button>
    </div>
  {/snippet}
</ResponsiveDialog>
