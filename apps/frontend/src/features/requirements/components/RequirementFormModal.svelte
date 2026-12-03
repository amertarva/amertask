<script lang="ts">
  import { AlertCircle, Loader2 } from "@lucide/svelte";
  import type {
    Requirement,
    RequirementPriority,
    RequirementType,
  } from "$lib/types";
  import ResponsiveDialog from "$lib/components/shared/ResponsiveDialog.svelte";
  import * as Alert from "$lib/components/ui/alert/index.js";
  import { Button } from "$lib/components/ui/button/index.js";
  import { Input } from "$lib/components/ui/input/index.js";
  import { Label } from "$lib/components/ui/label/index.js";
  import { Textarea } from "$lib/components/ui/textarea/index.js";

  interface Props {
    open?: boolean;
    editing: Requirement | null;
    defaultType?: RequirementType;
    onSave: (
      payload: {
        type: RequirementType;
        description: string;
        priority: RequirementPriority;
        nfrCategory?: string;
        acceptanceCriteria?: string;
      },
      editingId?: string,
    ) => Promise<void>;
  }

  let {
    open = $bindable(false),
    editing,
    defaultType = "FR",
    onSave,
  }: Props = $props();

  let formType = $state<RequirementType>("FR");
  let formDescription = $state("");
  let formPriority = $state<RequirementPriority>("MUST");
  let formCategory = $state("");
  let formCriteria = $state("");
  let saving = $state(false);
  let formError = $state<string | null>(null);

  $effect(() => {
    if (open) {
      formType = editing?.type ?? defaultType;
      formDescription = editing?.description ?? "";
      formPriority = editing?.priority ?? "MUST";
      formCategory = editing?.nfrCategory ?? "";
      formCriteria = editing?.acceptanceCriteria ?? "";
      formError = null;
    }
  });

  async function handleSubmit(event: SubmitEvent) {
    event.preventDefault();
    formError = null;
    if (!formDescription.trim()) {
      formError = "Deskripsi requirement wajib diisi.";
      return;
    }
    saving = true;
    try {
      await onSave(
        {
          type: formType,
          description: formDescription.trim(),
          priority: formPriority,
          nfrCategory: formType === "NFR" ? formCategory.trim() || undefined : undefined,
          acceptanceCriteria: formCriteria.trim() || undefined,
        },
        editing?.id,
      );
      open = false;
    } catch (err) {
      formError = err instanceof Error ? err.message : "Gagal menyimpan requirement.";
    } finally {
      saving = false;
    }
  }
</script>

<ResponsiveDialog
  bind:open
  title={editing ? `Edit ${editing.code}` : "Tambah Requirement"}
  description="Definisikan kebutuhan sistem secara jelas dan terukur."
>
  <form id="req-manual-form" class="space-y-4" onsubmit={handleSubmit}>
    {#if formError}
      <Alert.Root variant="destructive">
        <AlertCircle class="size-4" strokeWidth={1.75} />
        <Alert.Description>{formError}</Alert.Description>
      </Alert.Root>
    {/if}

    <div class="grid gap-4 sm:grid-cols-2">
      <div class="space-y-1.5">
        <Label for="req-type">Jenis</Label>
        <select
          id="req-type"
          bind:value={formType}
          disabled={Boolean(editing)}
          class="flex h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground disabled:opacity-60"
        >
          <option value="FR">Functional (FR)</option>
          <option value="NFR">Non-Functional (NFR)</option>
        </select>
      </div>

      <div class="space-y-1.5">
        <Label for="req-prio">Prioritas (MoSCoW)</Label>
        <select
          id="req-prio"
          bind:value={formPriority}
          class="flex h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
        >
          <option value="MUST">MUST</option>
          <option value="SHOULD">SHOULD</option>
          <option value="COULD">COULD</option>
          <option value="WONT">WONT</option>
        </select>
      </div>
    </div>

    {#if formType === "NFR"}
      <div class="space-y-1.5">
        <Label for="req-cat">Kategori NFR</Label>
        <Input id="req-cat" placeholder="Contoh: Keamanan, Performa, Usabilitas" class="h-11" bind:value={formCategory} />
      </div>
    {/if}

    <div class="space-y-1.5">
      <Label for="req-desc">Deskripsi Kebutuhan</Label>
      <Textarea id="req-desc" rows={3} placeholder="Sistem harus dapat..." bind:value={formDescription} required />
    </div>

    <div class="space-y-1.5">
      <Label for="req-ac">Kriteria Penerimaan (Opsional)</Label>
      <Textarea
        id="req-ac"
        rows={2}
        placeholder="Kondisi terukur agar kebutuhan dinyatakan terpenuhi..."
        bind:value={formCriteria}
      />
    </div>
  </form>

  {#snippet footer()}
    <div class="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
      <Button type="button" variant="outline" class="min-h-11 sm:min-h-9" disabled={saving} onclick={() => (open = false)}>
        Batal
      </Button>
      <Button type="submit" form="req-manual-form" class="min-h-11 sm:min-h-9" disabled={saving}>
        {#if saving}
          <Loader2 class="size-4 animate-spin" strokeWidth={1.75} />
          Menyimpan...
        {:else}
          Simpan
        {/if}
      </Button>
    </div>
  {/snippet}
</ResponsiveDialog>
