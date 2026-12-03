<script lang="ts">
  import { UserPlus, Users } from "@lucide/svelte";
  import { teamsApi } from "$lib/api";
  import { authState } from "$lib/state/auth.svelte";
  import { teamsState } from "$lib/state/teams.svelte";
  import type { TeamMember } from "$lib/types";
  import PageHeader from "$lib/components/shared/PageHeader.svelte";
  import DataStateGuard from "$lib/components/shared/DataStateGuard.svelte";
  import { Button } from "$lib/components/ui/button/index.js";
  import MemberCard from "./MemberCard.svelte";
  import InviteMemberModal from "./InviteMemberModal.svelte";

  interface Props {
    teamSlug: string;
  }

  let { teamSlug }: Props = $props();

  let members = $state<TeamMember[]>([]);
  let loading = $state(true);
  let error = $state<string | null>(null);
  let inviteOpen = $state(false);

  const currentRole = $derived(
    (teamsState.getTeamBySlug(teamSlug)?.role ?? "member").toLowerCase(),
  );
  const canManageMembers = $derived(
    currentRole === "owner" || currentRole === "admin" || currentRole === "pm",
  );

  $effect(() => {
    const slug = teamSlug;
    void loadMembers(slug);
  });

  async function loadMembers(slug: string) {
    loading = true;
    error = null;
    try {
      const res = await teamsApi.getMembers(slug);
      members = res.members;
    } catch (err) {
      error =
        err instanceof Error ? err.message : "Gagal memuat daftar anggota tim.";
    } finally {
      loading = false;
    }
  }
</script>

<PageHeader
  eyebrow="Manajemen Tim"
  title="Tim & Anggota"
  description={`${members.length} anggota aktif pada proyek ${teamSlug}.`}
>
  {#snippet actions()}
    {#if canManageMembers}
      <Button
        class="min-h-11 w-full sm:w-auto bg-accent text-accent-foreground hover:bg-accent/90 font-semibold"
        onclick={() => (inviteOpen = true)}
      >
        <UserPlus class="size-4" strokeWidth={1.75} />
        Undang Anggota
      </Button>
    {/if}
  {/snippet}
</PageHeader>

<DataStateGuard
  {loading}
  {error}
  empty={members.length === 0}
  onRetry={() => void loadMembers(teamSlug)}
  emptyIcon={Users}
  emptyTitle="Belum ada anggota"
  emptyDescription="Undang rekan tim Anda agar dapat berkolaborasi di workspace ini."
>
  <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 lg:gap-4">
    {#each members as member (member.id)}
      <MemberCard
        {teamSlug}
        {member}
        isCurrentUser={member.id === authState.user?.id}
      />
    {/each}
  </div>
</DataStateGuard>

<InviteMemberModal {teamSlug} bind:open={inviteOpen} />
