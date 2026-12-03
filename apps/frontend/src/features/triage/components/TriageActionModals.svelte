<script lang="ts">
  import { AlertCircle, Loader2 } from "@lucide/svelte";
  import type { Issue, IssuePriority, TeamMember } from "$lib/types";
  import ResponsiveDialog from "$lib/components/shared/ResponsiveDialog.svelte";
  import * as Alert from "$lib/components/ui/alert/index.js";
  import { Button } from "$lib/components/ui/button/index.js";
  import { Label } from "$lib/components/ui/label/index.js";
  import { Textarea } from "$lib/components/ui/textarea/index.js";

  interface Props {
    selectedIssue: Issue | null;
    members: TeamMember[];
    acceptOpen?: boolean;
    declineOpen?: boolean;
    onAccept: (
      issueId: string,
      payload: { priority: IssuePriority; assigneeId?: string },
    ) => Promise<void>;
    onDecline: (issueId: string, reason?: string) => Promise<void>;
  }

  let {
    selectedIssue,
    members,
    acceptOpen = $bindable(false),
    declineOpen = $bindable(false),
    onAccept,
    onDecline,
  }: Props = $props();

  let acceptPriority = $state<IssuePriority>("medium");
  let acceptAssigneeId = $state("");
  let declineReason = $state("");
  let submitting = $state(false);
  let actionError = $state<string | null>(null);

  $effect(() => {
    if (acceptOpen && selectedIssue) {
      acceptPriority = selectedIssue.priority ?? "medium";
      acceptAssigneeId = selectedIssue.assigneeId ?? "";
      actionError = null;
    }
  });

  $effect(() => {
    if (declineOpen) {
      declineReason = "";
      actionError = null;
    }
  });

  async function handleAccept() {
    if (!selectedIssue) return;
    submitting = true;
    actionError = null;
    try {
      await onAccept(selectedIssue.id, {
        priority: acceptPriority,
        assigneeId: acceptAssigneeId || undefined,
      });
      acceptOpen = false;
    } catch (err) {
      actionError =
        err instanceof Error ? err.message : "Gagal menerima laporan triage.";
    } finally {
      submitting = false;
    }
  }

  async function handleDecline() {
    if (!selectedIssue) return;
    submitting = true;
    actionError = null;
    try {
      await onDecline(selectedIssue.id, declineReason.trim() || undefined);
      declineOpen = false;
    } catch (err) {
      actionError =
        err instanceof Error ? err.message : "Gagal menolak laporan triage.";
    } finally {
      submitting = false;
    }
  }
</script>

<ResponsiveDialog
  bind:open={acceptOpen}
  title="Terima Laporan Triage"
  description={`Tentukan prioritas dan penanggung jawab untuk "${selectedIssue?.title ?? ""}".`}
>
  <div class="space-y-4">
    {#if actionError}
      <Alert.Root variant="destructive">
        <AlertCircle class="size-4" strokeWidth={1.75} />
        <Alert.Description>{actionError}</Alert.Description>
      </Alert.Root>
    {/if}

    <div class="space-y-1.5">
      <Label for="tr-prio">Prioritas</Label>
      <select
        id="tr-prio"
        bind:value={acceptPriority}
        class="flex h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
      >
        <option value="urgent">Mendesak</option>
        <option value="high">Tinggi</option>
        <option value="medium">Sedang</option>
        <option value="low">Rendah</option>
      </select>
    </div>

    <div class="space-y-1.5">
      <Label for="tr-assignee">Penanggung Jawab (Opsional)</Label>
      <select
        id="tr-assignee"
        bind:value={acceptAssigneeId}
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
      <Button variant="outline" class="min-h-11 sm:min-h-9" disabled={submitting} onclick={() => (acceptOpen = false)}>
        Batal
      </Button>
      <Button class="min-h-11 sm:min-h-9" disabled={submitting} onclick={handleAccept}>
        {#if submitting}
          <Loader2 class="size-4 animate-spin" strokeWidth={1.75} />
          Memproses...
        {:else}
          Konfirmasi Terima
        {/if}
      </Button>
    </div>
  {/snippet}
</ResponsiveDialog>

<ResponsiveDialog
  bind:open={declineOpen}
  title="Tolak Laporan Triage"
  description={`Berikan alasan penolakan untuk "${selectedIssue?.title ?? ""}".`}
>
  <div class="space-y-4">
    {#if actionError}
      <Alert.Root variant="destructive">
        <AlertCircle class="size-4" strokeWidth={1.75} />
        <Alert.Description>{actionError}</Alert.Description>
      </Alert.Root>
    {/if}

    <div class="space-y-1.5">
      <Label for="tr-decline-reason">Alasan Penolakan (Opsional)</Label>
      <Textarea
        id="tr-decline-reason"
        rows={3}
        placeholder="Contoh: Duplikat dengan isu sebelumnya atau di luar cakupan..."
        bind:value={declineReason}
      />
    </div>
  </div>

  {#snippet footer()}
    <div class="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
      <Button variant="outline" class="min-h-11 sm:min-h-9" disabled={submitting} onclick={() => (declineOpen = false)}>
        Batal
      </Button>
      <Button variant="destructive" class="min-h-11 sm:min-h-9" disabled={submitting} onclick={handleDecline}>
        {#if submitting}
          <Loader2 class="size-4 animate-spin" strokeWidth={1.75} />
          Menolak...
        {:else}
          Konfirmasi Tolak
        {/if}
      </Button>
    </div>
  {/snippet}
</ResponsiveDialog>
