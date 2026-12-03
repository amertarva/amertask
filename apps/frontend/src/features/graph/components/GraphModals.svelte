<script lang="ts">
  import { AlertCircle, CalendarClock, GitBranch, Loader2, Trash2 } from "@lucide/svelte";
  import type { GraphEdge, GraphNode } from "$lib/types";
  import { formatIssueNumber } from "$lib/utils/constants";
  import ResponsiveDialog from "$lib/components/shared/ResponsiveDialog.svelte";
  import * as Alert from "$lib/components/ui/alert/index.js";
  import { Badge } from "$lib/components/ui/badge/index.js";
  import { Button } from "$lib/components/ui/button/index.js";
  import { Input } from "$lib/components/ui/input/index.js";
  import { Label } from "$lib/components/ui/label/index.js";

  interface Props {
    teamSlug: string;
    graphNodes: GraphNode[];
    graphEdges: GraphEdge[];
    addDepOpen?: boolean;
    detailOpen?: boolean;
    selectedTask: GraphNode | null;
    onAddDependency: (payload: {
      dependsOnId: string;
      issueId: string;
      lagDays: number;
    }) => Promise<void>;
    onRemoveDependency: (issueId: string, dependsOnId: string) => Promise<void>;
    onReschedule: (payload: {
      taskId: string;
      startDate: string;
      dueDate: string;
    }) => Promise<void>;
  }

  let {
    teamSlug,
    graphNodes,
    graphEdges,
    addDepOpen = $bindable(false),
    detailOpen = $bindable(false),
    selectedTask,
    onAddDependency,
    onRemoveDependency,
    onReschedule,
  }: Props = $props();

  let depSourceId = $state("");
  let depTargetId = $state("");
  let depLagDays = $state("0");
  let rescheduleStart = $state("");
  let rescheduleDue = $state("");
  let submitting = $state(false);
  let error = $state<string | null>(null);

  $effect(() => {
    if (addDepOpen) {
      depSourceId = graphNodes[0]?.id ?? "";
      depTargetId = graphNodes[1]?.id ?? "";
      depLagDays = "0";
      error = null;
    }
  });

  $effect(() => {
    if (detailOpen && selectedTask) {
      rescheduleStart = selectedTask.start_date ? selectedTask.start_date.slice(0, 10) : "";
      rescheduleDue = selectedTask.due_date ? selectedTask.due_date.slice(0, 10) : "";
      error = null;
    }
  });

  const selectedDependencies = $derived.by(() => {
    if (!selectedTask) return [];
    return graphEdges.filter(
      (e) => e.issue_id === selectedTask?.id || e.depends_on === selectedTask?.id,
    );
  });

  function findTaskTitle(id: string): string {
    const found = graphNodes.find((n) => n.id === id);
    return found ? `${formatIssueNumber(teamSlug, found.number)} ${found.title}` : id;
  }

  async function handleAddSubmit(event: SubmitEvent) {
    event.preventDefault();
    error = null;
    if (!depSourceId || !depTargetId || depSourceId === depTargetId) {
      error = "Pilih dua tugas berbeda untuk dihubungkan.";
      return;
    }
    submitting = true;
    try {
      await onAddDependency({
        dependsOnId: depSourceId,
        issueId: depTargetId,
        lagDays: Number(depLagDays) || 0,
      });
      addDepOpen = false;
    } catch (err) {
      error = err instanceof Error ? err.message : "Gagal menyimpan dependensi.";
    } finally {
      submitting = false;
    }
  }

  async function handleRemove(issueId: string, dependsOnId: string) {
    submitting = true;
    error = null;
    try {
      await onRemoveDependency(issueId, dependsOnId);
    } catch (err) {
      error = err instanceof Error ? err.message : "Gagal menghapus dependensi.";
    } finally {
      submitting = false;
    }
  }

  async function handleRescheduleSubmit(event: SubmitEvent) {
    event.preventDefault();
    if (!selectedTask || !rescheduleStart || !rescheduleDue) {
      error = "Tanggal mulai dan tenggat wajib diisi.";
      return;
    }
    submitting = true;
    error = null;
    try {
      await onReschedule({
        taskId: selectedTask.id,
        startDate: rescheduleStart,
        dueDate: rescheduleDue,
      });
      detailOpen = false;
    } catch (err) {
      error = err instanceof Error ? err.message : "Gagal menjadwalkan ulang tugas.";
    } finally {
      submitting = false;
    }
  }
</script>

<ResponsiveDialog
  bind:open={addDepOpen}
  title="Tambah Dependensi Tugas"
  description="Pilih tugas pendahulu dan tugas lanjutan yang bergantung padanya."
>
  <form id="add-dep-form" class="space-y-4" onsubmit={handleAddSubmit}>
    {#if error}
      <Alert.Root variant="destructive">
        <AlertCircle class="size-4" strokeWidth={1.75} />
        <Alert.Description>{error}</Alert.Description>
      </Alert.Root>
    {/if}

    <div class="space-y-1.5">
      <Label for="dep-src">Tugas Pendahulu</Label>
      <select
        id="dep-src"
        bind:value={depSourceId}
        class="flex h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
      >
        {#each graphNodes as item (item.id)}
          <option value={item.id}>
            {formatIssueNumber(teamSlug, item.number)} - {item.title}
          </option>
        {/each}
      </select>
    </div>

    <div class="space-y-1.5">
      <Label for="dep-dst">Tugas Lanjutan (Bergantung)</Label>
      <select
        id="dep-dst"
        bind:value={depTargetId}
        class="flex h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
      >
        {#each graphNodes as item (item.id)}
          <option value={item.id}>
            {formatIssueNumber(teamSlug, item.number)} - {item.title}
          </option>
        {/each}
      </select>
    </div>

    <div class="space-y-1.5">
      <Label for="dep-lag">Jeda Hari (Lag Days)</Label>
      <Input id="dep-lag" type="number" min="0" class="h-11" bind:value={depLagDays} />
    </div>
  </form>

  {#snippet footer()}
    <div class="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
      <Button type="button" variant="outline" class="min-h-11 sm:min-h-9" onclick={() => (addDepOpen = false)}>
        Batal
      </Button>
      <Button type="submit" form="add-dep-form" class="min-h-11 sm:min-h-9" disabled={submitting}>
        {#if submitting}
          <Loader2 class="size-4 animate-spin" strokeWidth={1.75} />
          Menyimpan...
        {:else}
          Hubungkan
        {/if}
      </Button>
    </div>
  {/snippet}
</ResponsiveDialog>

<ResponsiveDialog
  bind:open={detailOpen}
  title={selectedTask
    ? `${formatIssueNumber(teamSlug, selectedTask.number)} ${selectedTask.title}`
    : "Detail Tugas"}
  description="Perbarui jadwal untuk menghitung ulang dependensi (CPM) atau kelola relasi tugas."
>
  {#if selectedTask}
    <div class="space-y-5">
      {#if error}
        <Alert.Root variant="destructive">
          <AlertCircle class="size-4" strokeWidth={1.75} />
          <Alert.Description>{error}</Alert.Description>
        </Alert.Root>
      {/if}

      <div class="flex flex-wrap items-center gap-2">
        <Badge variant="secondary" class="uppercase">{selectedTask.status}</Badge>
        <Badge variant="outline" class="uppercase">{selectedTask.priority}</Badge>
        {#if selectedTask.estimated_hours}
          <Badge variant="outline">{selectedTask.estimated_hours} jam</Badge>
        {/if}
      </div>

      <form id="reschedule-form" class="space-y-3" onsubmit={handleRescheduleSubmit}>
        <p class="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          <CalendarClock class="size-3.5" strokeWidth={1.75} />
          Jadwalkan Ulang dari Tugas Ini
        </p>
        <div class="grid grid-cols-2 gap-3">
          <div class="space-y-1">
            <Label for="rs-start">Tanggal Mulai</Label>
            <Input id="rs-start" type="date" class="h-11" bind:value={rescheduleStart} required />
          </div>
          <div class="space-y-1">
            <Label for="rs-due">Tanggal Tenggat</Label>
            <Input id="rs-due" type="date" class="h-11" bind:value={rescheduleDue} required />
          </div>
        </div>
        <Button type="submit" class="min-h-11 w-full" disabled={submitting}>
          {#if submitting}
            <Loader2 class="size-4 animate-spin" strokeWidth={1.75} />
            Menghitung Ulang...
          {:else}
            Jalankan Auto-Reschedule (CPM)
          {/if}
        </Button>
      </form>

      <div class="space-y-2 border-t border-border pt-4">
        <p class="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          <GitBranch class="size-3.5" strokeWidth={1.75} />
          Relasi Dependensi ({selectedDependencies.length})
        </p>
        {#if selectedDependencies.length === 0}
          <p class="text-xs text-muted-foreground">Belum ada dependensi terhubung.</p>
        {:else}
          <ul class="space-y-2">
            {#each selectedDependencies as dep (`${dep.depends_on}-${dep.issue_id}`)}
              <li class="flex items-center justify-between gap-2 rounded-lg border border-border bg-secondary/35 p-2.5 text-xs">
                <span class="min-w-0 truncate">
                  {findTaskTitle(dep.depends_on)} -> {findTaskTitle(dep.issue_id)}
                </span>
                <Button
                  variant="ghost"
                  size="icon"
                  class="size-8 shrink-0 text-destructive"
                  aria-label="Hapus dependensi"
                  disabled={submitting}
                  onclick={() => void handleRemove(dep.issue_id, dep.depends_on)}
                >
                  <Trash2 class="size-3.5" strokeWidth={1.75} />
                </Button>
              </li>
            {/each}
          </ul>
        {/if}
      </div>
    </div>
  {/if}
</ResponsiveDialog>
