<script lang="ts">
  import { AlertCircle, Archive, CheckCircle2, Plus, Search } from "@lucide/svelte";
  import type { CreateIssuePayload, Issue } from "$lib/types";
  import { IssuesStore } from "@/features/issues/logic/issues.svelte";
  import PageHeader from "$lib/components/shared/PageHeader.svelte";
  import DataStateGuard from "$lib/components/shared/DataStateGuard.svelte";
  import ExportToDocsButton from "$lib/components/shared/ExportToDocsButton.svelte";
  import ResponsiveDialog from "$lib/components/shared/ResponsiveDialog.svelte";
  import * as Alert from "$lib/components/ui/alert/index.js";
  import { Button } from "$lib/components/ui/button/index.js";
  import { Input } from "$lib/components/ui/input/index.js";
  import BacklogListView from "./components/BacklogListView.svelte";
  import BacklogModal from "./components/BacklogModal.svelte";

  interface Props {
    teamSlug: string;
  }

  let { teamSlug }: Props = $props();

  const store = new IssuesStore();
  let search = $state("");
  let priorityFilter = $state<"all" | "urgent" | "high" | "medium" | "low">("all");
  let modalOpen = $state(false);
  let editingIssue = $state<Issue | null>(null);
  let deletingIssue = $state<Issue | null>(null);
  let deleteConfirmOpen = $state(false);
  let feedback = $state<{ type: "success" | "error"; message: string; url?: string } | null>(null);

  $effect(() => {
    const slug = teamSlug;
    void store.load(slug);
  });

  const backlogItems = $derived.by(() => {
    const q = search.trim().toLowerCase();
    return store.issues.filter((issue) => {
      if (issue.status !== "backlog") return false;
      if (priorityFilter !== "all" && issue.priority !== priorityFilter) return false;
      if (!q) return true;
      return (
        issue.title.toLowerCase().includes(q) ||
        (issue.description ?? "").toLowerCase().includes(q) ||
        (issue.reason ?? "").toLowerCase().includes(q)
      );
    });
  });

  const priorityTabs = [
    { value: "all", label: "Semua" },
    { value: "urgent", label: "Mendesak" },
    { value: "high", label: "Tinggi" },
    { value: "medium", label: "Sedang" },
    { value: "low", label: "Rendah" },
  ] as const;

  function openCreate() {
    editingIssue = null;
    modalOpen = true;
  }

  async function handleSave(payload: CreateIssuePayload, editingId?: string) {
    if (editingId) {
      await store.update(editingId, payload);
    } else {
      await store.create(teamSlug, { ...payload, status: "backlog" });
    }
  }

  async function handleDeleteConfirmed() {
    if (!deletingIssue) return;
    await store.remove(deletingIssue.id);
    deletingIssue = null;
    deleteConfirmOpen = false;
  }
</script>

<PageHeader
  eyebrow={`Priority Backlog ${teamSlug}`}
  title="Backlog"
  description="Susun dan prioritaskan daftar kebutuhan tugas sebelum masuk ke tahap perencanaan."
>
  {#snippet actions()}
    <ExportToDocsButton {teamSlug} exportType="backlog" onFeedback={(res) => (feedback = res)} />
    <Button
      class="min-h-11 sm:min-h-9 bg-accent text-accent-foreground hover:bg-accent/90 font-semibold"
      onclick={openCreate}
    >
      <Plus class="size-4" strokeWidth={1.75} />
      Tambah
    </Button>
  {/snippet}
</PageHeader>

{#if feedback}
  <Alert.Root variant={feedback.type === "error" ? "destructive" : "default"} class="mb-5">
    {#if feedback.type === "error"}
      <AlertCircle class="size-4" strokeWidth={1.75} />
    {:else}
      <CheckCircle2 class="size-4 text-primary" strokeWidth={1.75} />
    {/if}
    <Alert.Description>{feedback.message}</Alert.Description>
  </Alert.Root>
{/if}

<div class="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
  <div class="flex items-center gap-1.5 overflow-x-auto pb-1">
    {#each priorityTabs as tab (tab.value)}
      <button
        type="button"
        onclick={() => (priorityFilter = tab.value)}
        class={`min-h-10 shrink-0 rounded-lg border px-3 text-xs font-medium transition-colors ${
          priorityFilter === tab.value
            ? "border-primary bg-primary text-primary-foreground"
            : "border-border bg-card text-muted-foreground hover:bg-secondary"
        }`}
      >
        {tab.label}
      </button>
    {/each}
  </div>

  <div class="relative w-full sm:max-w-xs">
    <Search
      class="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
      strokeWidth={1.75}
    />
    <Input type="search" placeholder="Cari backlog..." class="h-11 pl-9 sm:h-10" bind:value={search} />
  </div>
</div>

<DataStateGuard
  loading={store.loading}
  error={store.error}
  empty={backlogItems.length === 0}
  onRetry={() => void store.load(teamSlug)}
  emptyIcon={Archive}
  emptyTitle="Belum ada item backlog"
  emptyDescription="Tambahkan tugas baru beserta prioritas dan alasannya untuk mulai merencanakan proyek."
>
  {#snippet emptyAction()}
    <Button
      class="min-h-11 bg-accent text-accent-foreground hover:bg-accent/90 font-semibold"
      onclick={openCreate}
    >
      <Plus class="size-4" strokeWidth={1.75} />
      Tambah Backlog Pertama
    </Button>
  {/snippet}

  <BacklogListView
    {teamSlug}
    items={backlogItems}
    onEdit={(issue) => {
      editingIssue = issue;
      modalOpen = true;
    }}
    onDelete={(issue) => {
      deletingIssue = issue;
      deleteConfirmOpen = true;
    }}
  />
</DataStateGuard>

<BacklogModal
  bind:open={modalOpen}
  {editingIssue}
  members={store.members}
  onSubmit={handleSave}
/>

<ResponsiveDialog
  bind:open={deleteConfirmOpen}
  title="Hapus Item Backlog?"
  description={`Item "${deletingIssue?.title ?? ""}" akan dihapus permanen.`}
>
  {#snippet footer()}
    <div class="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
      <Button variant="outline" class="min-h-11 sm:min-h-9" onclick={() => (deleteConfirmOpen = false)}>
        Batal
      </Button>
      <Button variant="destructive" class="min-h-11 sm:min-h-9" onclick={handleDeleteConfirmed}>
        Hapus
      </Button>
    </div>
  {/snippet}
</ResponsiveDialog>
