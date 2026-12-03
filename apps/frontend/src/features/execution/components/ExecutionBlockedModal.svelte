<script lang="ts">
  import { AlertCircle, Loader2 } from "@lucide/svelte";
  import type { Issue } from "$lib/types";
  import ResponsiveDialog from "$lib/components/shared/ResponsiveDialog.svelte";
  import * as Alert from "$lib/components/ui/alert/index.js";
  import { Button } from "$lib/components/ui/button/index.js";
  import { Label } from "$lib/components/ui/label/index.js";
  import { Textarea } from "$lib/components/ui/textarea/index.js";

  interface Props {
    open?: boolean;
    issue: Issue | null;
    onSubmit: (issueId: string, reason: string) => Promise<void>;
  }

  let { open = $bindable(false), issue, onSubmit }: Props = $props();

  let reason = $state("");
  let saving = $state(false);
  let error = $state<string | null>(null);

  $effect(() => {
    if (open) {
      reason = issue?.triageReason ?? "";
      error = null;
    }
  });

  async function handleSubmit(event: SubmitEvent) {
    event.preventDefault();
    if (!issue) return;
    if (!reason.trim()) {
      error = "Alasan hambatan wajib diisi agar tim dapat menindaklanjuti.";
      return;
    }

    saving = true;
    error = null;
    try {
      await onSubmit(issue.id, reason.trim());
      open = false;
    } catch (err) {
      error =
        err instanceof Error ? err.message : "Gagal melaporkan hambatan tugas.";
    } finally {
      saving = false;
    }
  }
</script>

<ResponsiveDialog
  bind:open
  title="Laporkan Hambatan Tugas"
  description={`Tugas "${issue?.title ?? ""}" akan ditandai terkendala dan masuk ke antrean Triage.`}
>
  <form id="blocked-form" class="space-y-4" onsubmit={handleSubmit}>
    {#if error}
      <Alert.Root variant="destructive">
        <AlertCircle class="size-4" strokeWidth={1.75} />
        <Alert.Description>{error}</Alert.Description>
      </Alert.Root>
    {/if}

    <div class="space-y-1.5">
      <Label for="blocked-reason">Detail Hambatan</Label>
      <Textarea
        id="blocked-reason"
        rows={4}
        placeholder="Jelaskan kendala teknis, ketergantungan, atau hal yang menghambat pengerjaan..."
        bind:value={reason}
        required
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
        form="blocked-form"
        variant="destructive"
        class="min-h-11 sm:min-h-9"
        disabled={saving}
      >
        {#if saving}
          <Loader2 class="size-4 animate-spin" strokeWidth={1.75} />
          Mengirim...
        {:else}
          Kirim Laporan Hambatan
        {/if}
      </Button>
    </div>
  {/snippet}
</ResponsiveDialog>
