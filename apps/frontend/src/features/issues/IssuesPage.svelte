<script lang="ts">
  import { GitCommitHorizontal, ListTodo, Plus, Search } from "@lucide/svelte";
  import type { CreateIssuePayload, Issue, IssueStatus } from "$lib/types";
  import PageHeader from "$lib/components/shared/PageHeader.svelte";
  import DataStateGuard from "$lib/components/shared/DataStateGuard.svelte";
  import ResponsiveDialog from "$lib/components/shared/ResponsiveDialog.svelte";
  import GithubSyncModal from "$lib/components/shared/GithubSyncModal.svelte";
  import IssueDevelopmentSheet from "$lib/components/shared/IssueDevelopmentSheet.svelte";
  import { Button } from "$lib/components/ui/button/index.js";
  import { Input } from "$lib/components/ui/input/index.js";
  import { IssuesStore } from "./logic/issues.svelte";
  import IssuesBoardView from "./components/IssuesBoardView.svelte";
  import IssueFormModal from "./components/IssueFormModal.svelte";

  interface Props {
    teamSlug: string;
  }

  let { teamSlug }: Props = $props();

  const BOARD_COLUMNS: IssueStatus[] = [
    "backlog",
    "todo",
    "in_progress",
    "in_review",
    "bug",
    "done",
  ];

  const store = new IssuesStore();
  let search = $state("");
  let mobileActiveStatus = $state<IssueStatus>("todo");
  let modalOpen = $state(false);
  let editing = $state<Issue | null>(null);
  let defaultStatus = $state<IssueStatus>("todo");
  let deleting = $state<Issue | null>(null);
  let deleteOpen = $state(false);
  let syncOpen = $state(false);
  let devIssue = $state<Issue | null>(null);
  let devOpen = $state(false);

  $effect(() => {
    const slug = teamSlug;
    void store.load(slug);
  });

  const filteredIssues = $derived.by(() => {
    const q = search.trim().toLowerCase();
    if (!q) return store.issues;
    return store.issues.filter(
      (issue) =>
        issue.title.toLowerCase().includes(q) ||
        (issue.description ?? "").toLowerCase().includes(q) ||
        String(issue.number).includes(q) ||
        `task-${issue.number}`.includes(q),
    );
  });

  const groupedByStatus = $derived.by(() => {
    const map: Record<IssueStatus, Issue[]> = {
      backlog: [],
      todo: [],
      in_progress: [],
      in_review: [],
      bug: [],
      done: [],
      cancelled: [],
    };
    for (const issue of filteredIssues) {
      if (map[issue.status]) map[issue.status].push(issue);
    }
    return map;
  });

  function openCreate(status: IssueStatus = "todo") {
    editing = null;
    defaultStatus = status;
    modalOpen = true;
  }

  function openEdit(issue: Issue) {
    editing = issue;
    defaultStatus = issue.status;
    modalOpen = true;
  }

  function openDevPanel(issue: Issue) {
    devIssue = issue;
    devOpen = true;
  }

  async function handleSave(payload: CreateIssuePayload, editingId?: string) {
    if (editingId) {
      await store.update(editingId, payload);
    } else {
      await store.create(teamSlug, payload);
    }
  }

  async function handleConfirmDelete() {
    if (!deleting) return;
    await store.remove(deleting.id);
    deleting = null;
    deleteOpen = false;
  }
</script>

<PageHeader
  eyebrow={`Papan Isu ${teamSlug}`}
  title="Semua Isu"
  description="Pantau status seluruh isu proyek, sinkronkan commit GitHub, dan buka Panel Development per tugas."
>
  {#snippet actions()}
    <div class="flex flex-wrap gap-2">
      <Button
        variant="outline"
        class="min-h-11 sm:min-h-9"
        onclick={() => (syncOpen = true)}
      >
        <GitCommitHorizontal class="size-4" strokeWidth={1.75} />
        Sinkron GitHub
      </Button>
      <Button
        class="min-h-11 sm:min-h-9 bg-accent text-accent-foreground hover:bg-accent/90 font-semibold"
        onclick={() => openCreate("todo")}
      >
        <Plus class="size-4" strokeWidth={1.75} />
        Tambah Isu
      </Button>
    </div>
  {/snippet}
</PageHeader>

<div class="relative mb-5 max-w-md">
  <Search
    class="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
    strokeWidth={1.75}
  />
  <Input
    type="search"
    placeholder="Cari judul atau kode TASK-xx..."
    class="h-11 pl-9 sm:h-10"
    bind:value={search}
  />
</div>

<DataStateGuard
  loading={store.loading}
  error={store.error}
  empty={store.issues.length === 0}
  onRetry={() => void store.load(teamSlug)}
  emptyIcon={ListTodo}
  emptyTitle="Belum ada isu di proyek ini"
  emptyDescription="Buat isu pertama atau tarik pekerjaan langsung dari riwayat commit GitHub tim Anda."
>
  {#snippet emptyAction()}
    <div class="flex flex-wrap justify-center gap-2">
      <Button
        variant="outline"
        class="min-h-11"
        onclick={() => (syncOpen = true)}
      >
        <GitCommitHorizontal class="size-4" strokeWidth={1.75} />
        Sinkron GitHub
      </Button>
      <Button
        class="min-h-11 bg-accent text-accent-foreground hover:bg-accent/90 font-semibold"
        onclick={() => openCreate("todo")}
      >
        <Plus class="size-4" strokeWidth={1.75} />
        Buat Isu Pertama
      </Button>
    </div>
  {/snippet}

  <IssuesBoardView
    {teamSlug}
    columns={BOARD_COLUMNS}
    {groupedByStatus}
    {mobileActiveStatus}
    onSelectMobileStatus={(st) => (mobileActiveStatus = st)}
    onCreateInStatus={openCreate}
    onChangeStatus={(i, st) => void store.update(i.id, { status: st })}
    onEdit={openEdit}
    onDelete={(i) => {
      deleting = i;
      deleteOpen = true;
    }}
    onOpenDev={openDevPanel}
  />
</DataStateGuard>

<IssueFormModal
  bind:open={modalOpen}
  {editing}
  {defaultStatus}
  columns={BOARD_COLUMNS}
  members={store.members}
  onSubmit={handleSave}
/>

<IssueDevelopmentSheet bind:open={devOpen} issue={devIssue} />

<GithubSyncModal
  bind:open={syncOpen}
  {teamSlug}
  issues={store.issues}
  onSynced={() => void store.load(teamSlug)}
/>

<ResponsiveDialog
  bind:open={deleteOpen}
  title="Hapus Isu?"
  description={`Isu "${deleting?.title ?? ""}" akan dihapus permanen.`}
>
  {#snippet footer()}
    <div class="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
      <Button
        variant="outline"
        class="min-h-11 sm:min-h-9"
        onclick={() => (deleteOpen = false)}
      >
        Batal
      </Button>
      <Button
        variant="destructive"
        class="min-h-11 sm:min-h-9"
        onclick={handleConfirmDelete}
      >
        Hapus
      </Button>
    </div>
  {/snippet}
</ResponsiveDialog>
