<script lang="ts">
  import { AlertCircle, AlertTriangle, CheckCircle2, Loader2, Rocket } from "@lucide/svelte";
  import type { StandalonePlanning } from "$lib/types";
  import ResponsiveDialog from "$lib/components/shared/ResponsiveDialog.svelte";
  import * as Alert from "$lib/components/ui/alert/index.js";
  import { Button } from "$lib/components/ui/button/index.js";

  interface Props {
    open?: boolean;
    planning: StandalonePlanning | null;
    onConfirm: (planningId: string) => Promise<void>;
  }

  let { open = $bindable(false), planning, onConfirm }: Props = $props();

  let promoting = $state(false);
  let error = $state<string | null>(null);

  const warnings = $derived.by(() => {
    if (!planning) return [];
    const list: string[] = [];
    if (!planning.assignee_id) {
      list.push("Penanggung jawab belum ditentukan.");
    }
    if (!planning.start_date || !planning.due_date) {
      list.push("Tanggal mulai atau tenggat belum lengkap untuk Gantt Chart.");
    }
    if (!planning.estimated_hours) {
      list.push("Estimasi jam pengerjaan belum diisi.");
    }
    return list;
  });

  async function handlePromote() {
    if (!planning) return;
    promoting = true;
    error = null;
    try {
      await onConfirm(planning.id);
      open = false;
    } catch (err) {
      error =
        err instanceof Error
          ? err.message
          : "Gagal mempromosikan rencana ke eksekusi.";
    } finally {
      promoting = false;
    }
  }
</script>

<ResponsiveDialog
  bind:open
  title="Promosikan ke Eksekusi?"
  description="Rencana ini akan dibuatkan isu aktif di papan Eksekusi dan status rencananya menjadi Berjalan."
>
  {#if planning}
    <div class="space-y-4">
      {#if error}
        <Alert.Root variant="destructive">
          <AlertCircle class="size-4" strokeWidth={1.75} />
          <Alert.Description>{error}</Alert.Description>
        </Alert.Root>
      {/if}

      <div class="rounded-lg border border-border bg-secondary/40 p-3.5 text-sm space-y-1">
        <p class="font-semibold text-foreground">{planning.title}</p>
        <p class="text-xs text-muted-foreground">
          Jadwal: {planning.start_date?.slice(0, 10) ?? "-"} s.d. {planning.due_date?.slice(0, 10) ?? "-"}
          {#if planning.estimated_hours}
            · {planning.estimated_hours} jam
          {/if}
        </p>
      </div>

      {#if warnings.length > 0}
        <div class="rounded-lg border border-warning/40 bg-warning/10 p-3.5 space-y-1.5 text-xs">
          <p class="flex items-center gap-1.5 font-semibold text-foreground">
            <AlertTriangle class="size-4 text-warning" strokeWidth={1.75} />
            Catatan Kelengkapan
          </p>
          <ul class="list-disc pl-5 space-y-0.5 text-muted-foreground">
            {#each warnings as item (item)}
              <li>{item}</li>
            {/each}
          </ul>
        </div>
      {:else}
        <div class="flex items-center gap-2 rounded-lg border border-primary/30 bg-primary/10 p-3 text-xs text-foreground">
          <CheckCircle2 class="size-4 shrink-0 text-primary" strokeWidth={1.75} />
          <span>Semua prasyarat jadwal, estimasi, dan penanggung jawab sudah lengkap.</span>
        </div>
      {/if}
    </div>
  {/if}

  {#snippet footer()}
    <div class="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
      <Button
        variant="outline"
        class="min-h-11 sm:min-h-9"
        disabled={promoting}
        onclick={() => (open = false)}
      >
        Batal
      </Button>
      <Button
        class="min-h-11 sm:min-h-9 bg-accent text-accent-foreground hover:bg-accent/90 font-semibold"
        disabled={promoting}
        onclick={handlePromote}
      >
        {#if promoting}
          <Loader2 class="size-4 animate-spin" strokeWidth={1.75} />
          Mempromosikan...
        {:else}
          <Rocket class="size-4" strokeWidth={1.75} />
          Promosikan ke Eksekusi
        {/if}
      </Button>
    </div>
  {/snippet}
</ResponsiveDialog>
