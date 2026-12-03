<script lang="ts">
  import { AlertCircle, Loader2 } from "@lucide/svelte";
  import type {
    CreateIssuePayload,
    Issue,
    IssuePriority,
    IssueStatus,
    TeamMember,
  } from "$lib/types";
  import { STATUS_CONFIG } from "$lib/utils/constants";
  import ResponsiveDialog from "$lib/components/shared/ResponsiveDialog.svelte";
  import * as Alert from "$lib/components/ui/alert/index.js";
  import { Button } from "$lib/components/ui/button/index.js";
  import { Input } from "$lib/components/ui/input/index.js";
  import { Label } from "$lib/components/ui/label/index.js";
  import { Textarea } from "$lib/components/ui/textarea/index.js";

  interface Props {
    open?: boolean;
    editing: Issue | null;
    defaultStatus?: IssueStatus;
    columns: IssueStatus[];
    members: TeamMember[];
    onSubmit: (payload: CreateIssuePayload, editingId?: string) => Promise<void>;
  }

  let {
    open = $bindable(false),
    editing,
    defaultStatus = "todo",
    columns,
    members,
    onSubmit,
  }: Props = $props();

  let title = $state("");
  let description = $state("");
  let status = $state<IssueStatus>("todo");
  let priority = $state<IssuePriority>("medium");
  let assigneeId = $state("");
  let saving = $state(false);
  let error = $state<string | null>(null);

  $effect(() => {
    if (open) {
      title = editing?.title ?? "";
      description = editing?.description ?? "";
      status = editing?.status ?? defaultStatus;
      priority = editing?.priority ?? "medium";
      assigneeId = editing?.assigneeId ?? "";
      error = null;
    }
  });

  async function handleSubmit(event: SubmitEvent) {
    event.preventDefault();
    error = null;
    if (!title.trim()) {
      error = "Judul isu wajib diisi.";
      return;
    }
    saving = true;
    try {
      await onSubmit(
        {
          title: title.trim(),
          description: description.trim() || undefined,
          status,
          priority,
          assigneeId: assigneeId || undefined,
        },
        editing?.id,
      );
      open = false;
    } catch (err) {
      error = err instanceof Error ? err.message : "Gagal menyimpan isu.";
    } finally {
      saving = false;
    }
  }
</script>

<ResponsiveDialog
  bind:open
  title={editing ? "Edit Isu" : "Tambah Isu Baru"}
  description="Atur detail, status, prioritas, dan penanggung jawab isu."
>
  <form id="issue-board-form" class="space-y-4" onsubmit={handleSubmit}>
    {#if error}
      <Alert.Root variant="destructive">
        <AlertCircle class="size-4" strokeWidth={1.75} />
        <Alert.Description>{error}</Alert.Description>
      </Alert.Root>
    {/if}

    <div class="space-y-1.5">
      <Label for="iss-title">Judul Isu</Label>
      <Input id="iss-title" class="h-11" bind:value={title} required />
    </div>

    <div class="grid gap-4 sm:grid-cols-2">
      <div class="space-y-1.5">
        <Label for="iss-status">Status</Label>
        <select
          id="iss-status"
          bind:value={status}
          class="flex h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
        >
          {#each columns as col (col)}
            <option value={col}>{STATUS_CONFIG[col].label}</option>
          {/each}
        </select>
      </div>

      <div class="space-y-1.5">
        <Label for="iss-priority">Prioritas</Label>
        <select
          id="iss-priority"
          bind:value={priority}
          class="flex h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
        >
          <option value="urgent">Mendesak</option>
          <option value="high">Tinggi</option>
          <option value="medium">Sedang</option>
          <option value="low">Rendah</option>
        </select>
      </div>
    </div>

    <div class="space-y-1.5">
      <Label for="iss-assignee">Penanggung Jawab</Label>
      <select
        id="iss-assignee"
        bind:value={assigneeId}
        class="flex h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
      >
        <option value="">Belum ditugaskan</option>
        {#each members as member (member.id)}
          <option value={member.id}>{member.name}</option>
        {/each}
      </select>
    </div>

    <div class="space-y-1.5">
      <Label for="iss-desc">Deskripsi</Label>
      <Textarea id="iss-desc" rows={3} bind:value={description} />
    </div>
  </form>

  {#snippet footer()}
    <div class="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
      <Button type="button" variant="outline" class="min-h-11 sm:min-h-9" disabled={saving} onclick={() => (open = false)}>
        Batal
      </Button>
      <Button type="submit" form="issue-board-form" class="min-h-11 sm:min-h-9" disabled={saving}>
        {#if saving}
          <Loader2 class="size-4 animate-spin" strokeWidth={1.75} />
          Menyimpan...
        {:else}
          {editing ? "Simpan Perubahan" : "Simpan Isu"}
        {/if}
      </Button>
    </div>
  {/snippet}
</ResponsiveDialog>
