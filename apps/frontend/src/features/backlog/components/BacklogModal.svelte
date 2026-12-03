<script lang="ts">
  import { AlertCircle, Loader2 } from "@lucide/svelte";
  import type {
    CreateIssuePayload,
    Issue,
    IssueLabel,
    IssuePriority,
    TeamMember,
  } from "$lib/types";
  import ResponsiveDialog from "$lib/components/shared/ResponsiveDialog.svelte";
  import * as Alert from "$lib/components/ui/alert/index.js";
  import { Button } from "$lib/components/ui/button/index.js";
  import { Input } from "$lib/components/ui/input/index.js";
  import { Label } from "$lib/components/ui/label/index.js";
  import { Textarea } from "$lib/components/ui/textarea/index.js";

  interface Props {
    open?: boolean;
    editingIssue?: Issue | null;
    members: TeamMember[];
    onSubmit: (payload: CreateIssuePayload, editingId?: string) => Promise<void>;
  }

  const AVAILABLE_LABELS: IssueLabel[] = [
    "Frontend",
    "Backend",
    "Design",
    "Bug",
    "Feature",
    "Enhancement",
    "Integrations",
    "Other",
  ];

  let {
    open = $bindable(false),
    editingIssue = null,
    members,
    onSubmit,
  }: Props = $props();

  let title = $state("");
  let description = $state("");
  let priority = $state<IssuePriority>("medium");
  let assigneeId = $state("");
  let reason = $state("");
  let selectedLabels = $state<IssueLabel[]>([]);
  let saving = $state(false);
  let error = $state<string | null>(null);

  $effect(() => {
    if (open) {
      title = editingIssue?.title ?? "";
      description = editingIssue?.description ?? "";
      priority = editingIssue?.priority ?? "medium";
      assigneeId = editingIssue?.assigneeId ?? "";
      reason = editingIssue?.reason ?? "";
      selectedLabels = editingIssue?.labels ? [...editingIssue.labels] : [];
      error = null;
    }
  });

  function toggleLabel(label: IssueLabel) {
    if (selectedLabels.includes(label)) {
      selectedLabels = selectedLabels.filter((item) => item !== label);
    } else {
      selectedLabels = [...selectedLabels, label];
    }
  }

  async function handleSubmit(event: SubmitEvent) {
    event.preventDefault();
    error = null;

    if (!title.trim()) {
      error = "Judul item backlog wajib diisi.";
      return;
    }

    saving = true;
    try {
      await onSubmit(
        {
          title: title.trim(),
          description: description.trim() || undefined,
          status: editingIssue?.status ?? "backlog",
          priority,
          assigneeId: assigneeId || undefined,
          labels: selectedLabels,
          reason: reason.trim() || undefined,
        },
        editingIssue?.id,
      );
      open = false;
    } catch (err) {
      error =
        err instanceof Error ? err.message : "Gagal menyimpan item backlog.";
    } finally {
      saving = false;
    }
  }
</script>

<ResponsiveDialog
  bind:open
  title={editingIssue ? "Edit Item Backlog" : "Tambah Item Backlog"}
  description="Catat prioritas tugas beserta alasan pentingnya untuk tim."
>
  <form id="backlog-form" class="space-y-4" onsubmit={handleSubmit}>
    {#if error}
      <Alert.Root variant="destructive">
        <AlertCircle class="size-4" strokeWidth={1.75} />
        <Alert.Description>{error}</Alert.Description>
      </Alert.Root>
    {/if}

    <div class="space-y-1.5">
      <Label for="bl-title">Judul Tugas</Label>
      <Input
        id="bl-title"
        placeholder="Contoh: Integrasi login SSO kampus"
        class="h-11"
        bind:value={title}
        required
      />
    </div>

    <div class="grid gap-4 sm:grid-cols-2">
      <div class="space-y-1.5">
        <Label for="bl-priority">Prioritas</Label>
        <select
          id="bl-priority"
          bind:value={priority}
          class="flex h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <option value="urgent">Mendesak</option>
          <option value="high">Tinggi</option>
          <option value="medium">Sedang</option>
          <option value="low">Rendah</option>
        </select>
      </div>

      <div class="space-y-1.5">
        <Label for="bl-assignee">Penanggung Jawab</Label>
        <select
          id="bl-assignee"
          bind:value={assigneeId}
          class="flex h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <option value="">Belum ditugaskan</option>
          {#each members as member (member.id)}
            <option value={member.id}>{member.name}</option>
          {/each}
        </select>
      </div>
    </div>

    <div class="space-y-1.5">
      <Label for="bl-reason">Alasan Prioritas</Label>
      <Input
        id="bl-reason"
        placeholder="Mengapa tugas ini penting dikerjakan?"
        class="h-11"
        bind:value={reason}
      />
    </div>

    <div class="space-y-1.5">
      <Label>Label</Label>
      <div class="flex flex-wrap gap-1.5">
        {#each AVAILABLE_LABELS as label (label)}
          {@const active = selectedLabels.includes(label)}
          <button
            type="button"
            onclick={() => toggleLabel(label)}
            class={`min-h-9 rounded-md border px-2.5 text-xs font-medium transition-colors ${
              active
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-background text-muted-foreground hover:bg-secondary"
            }`}
          >
            {label}
          </button>
        {/each}
      </div>
    </div>

    <div class="space-y-1.5">
      <Label for="bl-desc">Deskripsi</Label>
      <Textarea
        id="bl-desc"
        rows={3}
        placeholder="Detail cakupan atau catatan tambahan..."
        bind:value={description}
      />
    </div>
  </form>

  {#snippet footer()}
    <div class="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
      <Button
        type="button"
        variant="outline"
        class="min-h-11 sm:min-h-9"
        disabled={saving}
        onclick={() => (open = false)}
      >
        Batal
      </Button>
      <Button
        type="submit"
        form="backlog-form"
        class="min-h-11 sm:min-h-9"
        disabled={saving}
      >
        {#if saving}
          <Loader2 class="size-4 animate-spin" strokeWidth={1.75} />
          Menyimpan...
        {:else}
          {editingIssue ? "Simpan Perubahan" : "Tambah Backlog"}
        {/if}
      </Button>
    </div>
  {/snippet}
</ResponsiveDialog>
