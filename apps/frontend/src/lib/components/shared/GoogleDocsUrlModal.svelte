<script lang="ts">
  import { AlertCircle, CheckCircle2, ExternalLink, Loader2 } from "@lucide/svelte";
  import ResponsiveDialog from "./ResponsiveDialog.svelte";
  import * as Alert from "$lib/components/ui/alert/index.js";
  import { Button } from "$lib/components/ui/button/index.js";
  import { Input } from "$lib/components/ui/input/index.js";
  import { Label } from "$lib/components/ui/label/index.js";

  interface Props {
    open?: boolean;
    title: string;
    description: string;
    initialUrl?: string | null;
    onConfirm: (url?: string) => Promise<{ googleDocsUrl: string; message?: string }>;
  }

  let {
    open = $bindable(false),
    title,
    description,
    initialUrl = "",
    onConfirm,
  }: Props = $props();

  let url = $state("");
  let submitting = $state(false);
  let error = $state<string | null>(null);
  let resultUrl = $state<string | null>(null);

  $effect(() => {
    if (open) {
      url = initialUrl ?? "";
      error = null;
      resultUrl = null;
    }
  });

  async function handleSubmit(event: SubmitEvent) {
    event.preventDefault();
    error = null;
    if (!url.trim()) {
      error = "URL Google Docs wajib diisi.";
      return;
    }
    submitting = true;
    try {
      const res = await onConfirm(url.trim());
      resultUrl = res.googleDocsUrl;
    } catch (err) {
      error =
        err instanceof Error ? err.message : "Gagal menyalin ke Google Docs.";
    } finally {
      submitting = false;
    }
  }
</script>

<ResponsiveDialog bind:open {title} {description}>
  <form id="gdocs-url-form" class="space-y-4" onsubmit={handleSubmit}>
    {#if error}
      <Alert.Root variant="destructive">
        <AlertCircle class="size-4" strokeWidth={1.75} />
        <Alert.Description>{error}</Alert.Description>
      </Alert.Root>
    {/if}

    {#if resultUrl}
      <Alert.Root>
        <CheckCircle2 class="size-4 text-primary" strokeWidth={1.75} />
        <Alert.Description class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <span>Berhasil disalin ke Google Docs.</span>
          <a
            href={resultUrl}
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex items-center gap-1 font-semibold text-primary underline"
          >
            Buka Dokumen
            <ExternalLink class="size-3.5" strokeWidth={1.75} />
          </a>
        </Alert.Description>
      </Alert.Root>
    {/if}

    <div class="space-y-1.5">
      <Label for="gdocs-input-url">URL Google Docs</Label>
      <Input
        id="gdocs-input-url"
        type="url"
        placeholder="https://docs.google.com/document/d/..."
        class="h-11"
        bind:value={url}
        required
      />
      <p class="text-xs text-muted-foreground">
        Pastikan dokumen sudah dibagikan dengan izin Editor ke service account Amertask.
      </p>
    </div>
  </form>

  {#snippet footer()}
    <div class="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
      <Button
        type="button"
        variant="outline"
        class="min-h-11 sm:min-h-9"
        disabled={submitting}
        onclick={() => (open = false)}
      >
        Tutup
      </Button>
      <Button
        type="submit"
        form="gdocs-url-form"
        class="min-h-11 sm:min-h-9"
        disabled={submitting}
      >
        {#if submitting}
          <Loader2 class="size-4 animate-spin" strokeWidth={1.75} />
          Menyalin...
        {:else}
          Salin ke Google Docs
        {/if}
      </Button>
    </div>
  {/snippet}
</ResponsiveDialog>
