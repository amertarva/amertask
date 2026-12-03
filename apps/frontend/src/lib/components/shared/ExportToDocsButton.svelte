<script lang="ts">
  import { Check, ExternalLink, FileSpreadsheet, Loader2 } from "@lucide/svelte";
  import { exportApi } from "$lib/api";
  import type { ExportType } from "$lib/types";
  import { Button } from "$lib/components/ui/button/index.js";

  interface Props {
    teamSlug: string;
    exportType: ExportType;
    label?: string;
    onFeedback?: (feedback: {
      type: "success" | "error";
      message: string;
      url?: string;
    }) => void;
  }

  let {
    teamSlug,
    exportType,
    label = "Export Docs",
    onFeedback,
  }: Props = $props();

  let exporting = $state(false);
  let lastUrl = $state<string | null>(null);

  async function handleExport() {
    exporting = true;
    lastUrl = null;
    try {
      const res = await exportApi.copyToDocs(teamSlug, exportType);
      lastUrl = res.documentUrl;
      onFeedback?.({
        type: "success",
        message: res.message || `Berhasil mengekspor ${res.totalItems} item ke Google Docs.`,
        url: res.documentUrl,
      });
    } catch (err) {
      onFeedback?.({
        type: "error",
        message:
          err instanceof Error
            ? err.message
            : "Gagal mengekspor ke Google Docs. Periksa URL di Pengaturan Proyek.",
      });
    } finally {
      exporting = false;
    }
  }
</script>

<div class="inline-flex items-center gap-1.5">
  <Button
    type="button"
    variant="outline"
    class="min-h-11 sm:min-h-9"
    disabled={exporting}
    onclick={handleExport}
  >
    {#if exporting}
      <Loader2 class="size-4 animate-spin" strokeWidth={1.75} />
      Mengekspor...
    {:else if lastUrl}
      <Check class="size-4 text-primary" strokeWidth={1.75} />
      Tersalin
    {:else}
      <FileSpreadsheet class="size-4" strokeWidth={1.75} />
      {label}
    {/if}
  </Button>

  {#if lastUrl}
    <a
      href={lastUrl}
      target="_blank"
      rel="noopener noreferrer"
      class="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md border border-border bg-card text-primary hover:bg-secondary sm:min-h-9 sm:min-w-9"
      aria-label="Buka dokumen Google Docs"
      title="Buka Google Docs"
    >
      <ExternalLink class="size-4" strokeWidth={1.75} />
    </a>
  {/if}
</div>
