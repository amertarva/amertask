<script lang="ts">
  import { AlertCircle, Loader2 } from "@lucide/svelte";
  import type {
    CreatePlanningPayload,
    StandalonePlanning,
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
    editing?: StandalonePlanning | null;
    members: TeamMember[];
    onSubmit: (
      payload: CreatePlanningPayload,
      editingId?: string,
    ) => Promise<void>;
  }

  let {
    open = $bindable(false),
    editing = null,
    members,
    onSubmit,
  }: Props = $props();

  let title = $state("");
  let description = $state("");
  let planInfo = $state("");
  let priority = $state("medium");
  let assigneeId = $state("");
  let startDate = $state("");
  let dueDate = $state("");
  let estimatedHours = $state("");
  let saving = $state(false);
  let error = $state<string | null>(null);

  $effect(() => {
    if (open) {
      title = editing?.title ?? "";
      description = editing?.description ?? "";
      planInfo = editing?.plan_info ?? "";
      priority = editing?.priority ?? "medium";
      assigneeId = editing?.assignee_id ?? "";
      startDate = editing?.start_date ? editing.start_date.slice(0, 10) : "";
      dueDate = editing?.due_date ? editing.due_date.slice(0, 10) : "";
      estimatedHours =
        editing?.estimated_hours !== undefined && editing.estimated_hours !== null
          ? String(editing.estimated_hours)
          : "";
      error = null;
    }
  });

  async function handleSubmit(event: SubmitEvent) {
    event.preventDefault();
    error = null;

    if (!title.trim()) {
      error = "Judul rencana kerja wajib diisi.";
      return;
    }
    if (startDate && dueDate && dueDate < startDate) {
      error = "Tanggal tenggat tidak boleh lebih awal dari tanggal mulai.";
      return;
    }

    const parsedHours = estimatedHours.trim() ? Number(estimatedHours) : undefined;
    if (parsedHours !== undefined && (Number.isNaN(parsedHours) || parsedHours < 0)) {
      error = "Estimasi jam harus berupa angka positif.";
      return;
    }

    saving = true;
    try {
      await onSubmit(
        {
          title: title.trim(),
          description: description.trim() || undefined,
          planInfo: planInfo.trim() || undefined,
          priority,
          assigneeId: assigneeId || undefined,
          startDate: startDate || undefined,
          dueDate: dueDate || undefined,
          estimatedHours: parsedHours,
        },
        editing?.id,
      );
      open = false;
    } catch (err) {
      error =
        err instanceof Error ? err.message : "Gagal menyimpan rencana kerja.";
    } finally {
      saving = false;
    }
  }
</script>

<ResponsiveDialog
  bind:open
  title={editing ? "Edit Rencana Kerja" : "Tambah Rencana Kerja"}
  description="Tentukan jadwal, estimasi jam, dan penanggung jawab sebelum dipromosikan ke eksekusi."
>
  <form id="planning-form" class="space-y-4" onsubmit={handleSubmit}>
    {#if error}
      <Alert.Root variant="destructive">
        <AlertCircle class="size-4" strokeWidth={1.75} />
        <Alert.Description>{error}</Alert.Description>
      </Alert.Root>
    {/if}

    <div class="space-y-1.5">
      <Label for="pl-title">Judul Rencana</Label>
      <Input
        id="pl-title"
        placeholder="Contoh: Implementasi API penjadwalan"
        class="h-11"
        bind:value={title}
        required
      />
    </div>

    <div class="grid gap-4 sm:grid-cols-2">
      <div class="space-y-1.5">
        <Label for="pl-priority">Prioritas</Label>
        <select
          id="pl-priority"
          bind:value={priority}
          class="flex h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
        >
          <option value="urgent">Mendesak</option>
          <option value="high">Tinggi</option>
          <option value="medium">Sedang</option>
          <option value="low">Rendah</option>
        </select>
      </div>

      <div class="space-y-1.5">
        <Label for="pl-assignee">Penanggung Jawab</Label>
        <select
          id="pl-assignee"
          bind:value={assigneeId}
          class="flex h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
        >
          <option value="">Belum ditugaskan</option>
          {#each members as member (member.id)}
            <option value={member.id}>{member.name}</option>
          {/each}
        </select>
      </div>
    </div>

    <div class="grid gap-4 sm:grid-cols-3">
      <div class="space-y-1.5">
        <Label for="pl-start">Tanggal Mulai</Label>
        <Input id="pl-start" type="date" class="h-11" bind:value={startDate} />
      </div>
      <div class="space-y-1.5">
        <Label for="pl-due">Tanggal Tenggat</Label>
        <Input id="pl-due" type="date" class="h-11" bind:value={dueDate} />
      </div>
      <div class="space-y-1.5">
        <Label for="pl-hours">Estimasi (Jam)</Label>
        <Input
          id="pl-hours"
          type="number"
          min="0"
          step="0.5"
          placeholder="8"
          class="h-11"
          bind:value={estimatedHours}
        />
      </div>
    </div>

    <div class="space-y-1.5">
      <Label for="pl-info">Output yang Diharapkan (Plan Info)</Label>
      <Input
        id="pl-info"
        placeholder="Contoh: Endpoint teruji dan dokumentasi diperbarui"
        class="h-11"
        bind:value={planInfo}
      />
    </div>

    <div class="space-y-1.5">
      <Label for="pl-desc">Deskripsi</Label>
      <Textarea
        id="pl-desc"
        rows={3}
        placeholder="Detail langkah kerja atau catatan teknis..."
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
        form="planning-form"
        class="min-h-11 sm:min-h-9"
        disabled={saving}
      >
        {#if saving}
          <Loader2 class="size-4 animate-spin" strokeWidth={1.75} />
          Menyimpan...
        {:else}
          {editing ? "Simpan Perubahan" : "Simpan Rencana"}
        {/if}
      </Button>
    </div>
  {/snippet}
</ResponsiveDialog>
