<script lang="ts">
  import { AlertCircle, Check, Cpu, Loader2 } from "@lucide/svelte";
  import { requirementsApi } from "$lib/api";
  import type { Issue } from "$lib/types";
  import ResponsiveDialog from "$lib/components/shared/ResponsiveDialog.svelte";
  import * as Alert from "$lib/components/ui/alert/index.js";
  import { Button } from "$lib/components/ui/button/index.js";
  import { Input } from "$lib/components/ui/input/index.js";
  import { Label } from "$lib/components/ui/label/index.js";
  import { Textarea } from "$lib/components/ui/textarea/index.js";
  import {
    normalizeReqPriority,
    type RequirementDraftItem,
  } from "../logic/requirements.svelte";
  import AiDraftList from "./AiDraftList.svelte";

  interface Props {
    teamSlug: string;
    issues: Issue[];
    open?: boolean;
    onSaved: () => Promise<void>;
  }

  let { teamSlug, issues, open = $bindable(false), onSaved }: Props = $props();

  let selectedIssueId = $state("");
  let issueTitle = $state("");
  let issueDescription = $state("");
  let targetRole = $state("");
  let generating = $state(false);
  let saving = $state(false);
  let error = $state<string | null>(null);
  let drafts = $state<RequirementDraftItem[]>([]);

  $effect(() => {
    if (open) {
      error = null;
      drafts = [];
    }
  });

  function handleIssueSelect(event: Event) {
    const id = (event.currentTarget as HTMLSelectElement).value;
    selectedIssueId = id;
    const found = issues.find((item) => item.id === id);
    if (found) {
      issueTitle = found.title;
      issueDescription = found.description ?? "";
    }
  }

  async function handleGenerate(event: SubmitEvent) {
    event.preventDefault();
    error = null;
    if (!issueTitle.trim()) {
      error = "Judul fitur atau isu sumber wajib diisi.";
      return;
    }

    generating = true;
    try {
      const res = await requirementsApi.aiGenerate(teamSlug, {
        issueTitle: issueTitle.trim(),
        issueDescription: issueDescription.trim() || undefined,
        role: targetRole.trim() || undefined,
      });

      drafts = [
        ...res.fr.map((item, idx) => ({
          key: `fr-${idx}`,
          selected: true,
          type: "FR" as const,
          description: item.description,
          priority: normalizeReqPriority(item.priority),
          acceptanceCriteria: item.acceptanceCriteria,
        })),
        ...res.nfr.map((item, idx) => ({
          key: `nfr-${idx}`,
          selected: true,
          type: "NFR" as const,
          description: item.description,
          priority: normalizeReqPriority(item.priority),
          nfrCategory: item.nfrCategory,
          acceptanceCriteria: item.acceptanceCriteria,
        })),
      ];
    } catch (err) {
      error =
        err instanceof Error
          ? err.message
          : "Gagal menghasilkan draft requirements dari AI.";
    } finally {
      generating = false;
    }
  }

  const selectedCount = $derived(drafts.filter((d) => d.selected).length);

  async function handleSaveSelected() {
    const chosen = drafts.filter((d) => d.selected && d.description.trim());
    if (chosen.length === 0) return;

    saving = true;
    error = null;
    try {
      for (const item of chosen) {
        await requirementsApi.create(teamSlug, {
          type: item.type,
          description: item.description.trim(),
          priority: item.priority,
          nfrCategory: item.nfrCategory,
          acceptanceCriteria: item.acceptanceCriteria.trim() || undefined,
          issueId: selectedIssueId || undefined,
        });
      }
      await onSaved();
      open = false;
    } catch (err) {
      error = err instanceof Error ? err.message : "Gagal menyimpan draft terpilih.";
    } finally {
      saving = false;
    }
  }
</script>

<ResponsiveDialog
  bind:open
  contentClass="sm:max-w-2xl"
  title="Generate Requirements dengan AI"
  description="Pilih isu backlog atau tulis konteks fitur untuk menyusun draft FR dan NFR."
>
  <div class="space-y-4">
    {#if error}
      <Alert.Root variant="destructive">
        <AlertCircle class="size-4" strokeWidth={1.75} />
        <Alert.Description>{error}</Alert.Description>
      </Alert.Root>
    {/if}

    {#if drafts.length === 0}
      <form id="ai-req-form" class="space-y-4" onsubmit={handleGenerate}>
        {#if issues.length > 0}
          <div class="space-y-1.5">
            <Label for="ai-issue-src">Ambil dari Isu Proyek (Opsional)</Label>
            <select
              id="ai-issue-src"
              value={selectedIssueId}
              onchange={handleIssueSelect}
              class="flex h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
            >
              <option value="">Tulis manual tanpa memilih isu</option>
              {#each issues as issue (issue.id)}
                <option value={issue.id}>#{issue.number} - {issue.title}</option>
              {/each}
            </select>
          </div>
        {/if}

        <div class="space-y-1.5">
          <Label for="ai-req-title">Judul Fitur / Konteks</Label>
          <Input
            id="ai-req-title"
            placeholder="Contoh: Manajemen persetujuan cuti karyawan"
            class="h-11"
            bind:value={issueTitle}
            required
          />
        </div>

        <div class="space-y-1.5">
          <Label for="ai-req-role">Pengguna Target (Opsional)</Label>
          <Input id="ai-req-role" placeholder="Contoh: Admin HR, Karyawan" class="h-11" bind:value={targetRole} />
        </div>

        <div class="space-y-1.5">
          <Label for="ai-req-desc">Deskripsi Tambahan (Opsional)</Label>
          <Textarea
            id="ai-req-desc"
            rows={3}
            placeholder="Jelaskan alur singkat atau batasan teknis yang dibutuhkan..."
            bind:value={issueDescription}
          />
        </div>
      </form>
    {:else}
      <AiDraftList bind:drafts {selectedCount} onReset={() => (drafts = [])} />
    {/if}
  </div>

  {#snippet footer()}
    <div class="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
      <Button
        type="button"
        variant="outline"
        class="min-h-11 sm:min-h-9"
        disabled={generating || saving}
        onclick={() => (open = false)}
      >
        Batal
      </Button>
      {#if drafts.length === 0}
        <Button type="submit" form="ai-req-form" class="min-h-11 sm:min-h-9" disabled={generating}>
          {#if generating}
            <Loader2 class="size-4 animate-spin" strokeWidth={1.75} />
            Menyusun Draft...
          {:else}
            <Cpu class="size-4" strokeWidth={1.75} />
            Buat Draft
          {/if}
        </Button>
      {:else}
        <Button
          type="button"
          class="min-h-11 sm:min-h-9 bg-accent text-accent-foreground hover:bg-accent/90 font-semibold"
          disabled={saving || selectedCount === 0}
          onclick={handleSaveSelected}
        >
          {#if saving}
            <Loader2 class="size-4 animate-spin" strokeWidth={1.75} />
            Menyimpan...
          {:else}
            <Check class="size-4" strokeWidth={1.75} />
            Simpan Terpilih ({selectedCount})
          {/if}
        </Button>
      {/if}
    </div>
  {/snippet}
</ResponsiveDialog>
