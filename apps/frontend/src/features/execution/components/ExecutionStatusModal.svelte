<script lang="ts">
  import { Loader2 } from "@lucide/svelte";
  import type { Issue, IssueStatus, TeamMember } from "$lib/types";
  import ResponsiveDialog from "$lib/components/shared/ResponsiveDialog.svelte";
  import { Button } from "$lib/components/ui/button/index.js";
  import { Label } from "$lib/components/ui/label/index.js";

  interface Props {
    open?: boolean;
    issue: Issue | null;
    members: TeamMember[];
    onSave: (issueId: string, status: IssueStatus, assigneeId?: string) => Promise<void>;
  }

  let { open = $bindable(false), issue, members, onSave }: Props = $props();

  let nextStatus = $state<IssueStatus>("in_progress");
  let nextAssigneeId = $state("");
  let updating = $state(false);

  $effect(() => {
    if (open && issue) {
      nextStatus = issue.status;
      nextAssigneeId = issue.assigneeId ?? "";
    }
  });

  async function handleSave() {
    if (!issue) return;
    updating = true;
    try {
      await onSave(issue.id, nextStatus, nextAssigneeId || undefined);
      open = false;
    } finally {
      updating = false;
    }
  }
</script>

<ResponsiveDialog bind:open title="Ubah Status Eksekusi" description={issue?.title ?? ""}>
  <div class="space-y-4">
    <div class="space-y-1.5">
      <Label for="exec-status">Status Baru</Label>
      <select
        id="exec-status"
        bind:value={nextStatus}
        class="flex h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
      >
        <option value="todo">Perlu Dikerjakan</option>
        <option value="in_progress">Sedang Dikerjakan</option>
        <option value="in_review">Dalam Ulasan</option>
        <option value="bug">Bug / Terkendala</option>
        <option value="done">Selesai</option>
        <option value="cancelled">Dibatalkan</option>
      </select>
    </div>

    <div class="space-y-1.5">
      <Label for="exec-assignee">Penanggung Jawab</Label>
      <select
        id="exec-assignee"
        bind:value={nextAssigneeId}
        class="flex h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
      >
        <option value="">Belum ditugaskan</option>
        {#each members as member (member.id)}
          <option value={member.id}>{member.name}</option>
        {/each}
      </select>
    </div>
  </div>

  {#snippet footer()}
    <div class="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
      <Button variant="outline" class="min-h-11 sm:min-h-9" disabled={updating} onclick={() => (open = false)}>
        Batal
      </Button>
      <Button class="min-h-11 sm:min-h-9" disabled={updating} onclick={handleSave}>
        {#if updating}
          <Loader2 class="size-4 animate-spin" strokeWidth={1.75} />
          Menyimpan...
        {:else}
          Simpan Status
        {/if}
      </Button>
    </div>
  {/snippet}
</ResponsiveDialog>
