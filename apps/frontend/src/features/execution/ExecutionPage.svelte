<script lang="ts">
  import {
    AlertCircle,
    CheckCircle2,
    GitCommitHorizontal,
    PlayCircle,
  } from "@lucide/svelte";
  import type { Issue, IssueStatus } from "$lib/types";
  import { IssuesStore } from "@/features/issues/logic/issues.svelte";
  import PageHeader from "$lib/components/shared/PageHeader.svelte";
  import DataStateGuard from "$lib/components/shared/DataStateGuard.svelte";
  import ExportToDocsButton from "$lib/components/shared/ExportToDocsButton.svelte";
  import GithubSyncModal from "$lib/components/shared/GithubSyncModal.svelte";
  import IssueDevelopmentSheet from "$lib/components/shared/IssueDevelopmentSheet.svelte";
  import * as Alert from "$lib/components/ui/alert/index.js";
  import { Button } from "$lib/components/ui/button/index.js";
  import ExecutionListView from "./components/ExecutionListView.svelte";
  import ExecutionStatusModal from "./components/ExecutionStatusModal.svelte";
  import ExecutionBlockedModal from "./components/ExecutionBlockedModal.svelte";

  interface Props {
    teamSlug: string;
  }

  let { teamSlug }: Props = $props();

  const store = new IssuesStore();
  let statusFilter = $state<"all" | IssueStatus>("all");
  let statusModalOpen = $state(false);
  let blockedModalOpen = $state(false);
  let devSheetOpen = $state(false);
  let syncModalOpen = $state(false);
  let selectedIssue = $state<Issue | null>(null);
  let feedback = $state<{ type: "success" | "error"; message: string; url?: string } | null>(null);

  $effect(() => {
    const slug = teamSlug;
    void store.load(slug);
  });

  const executionIssues = $derived.by(() =>
    store.issues.filter((issue) => {
      if (issue.status === "backlog") return false;
      if (statusFilter !== "all" && issue.status !== statusFilter) return false;
      return true;
    }),
  );

  const filterChips: Array<{ value: "all" | IssueStatus; label: string }> = [
    { value: "all", label: "Semua" },
    { value: "todo", label: "Todo" },
    { value: "in_progress", label: "Dikerjakan" },
    { value: "in_review", label: "Review" },
    { value: "bug", label: "Bug" },
    { value: "done", label: "Selesai" },
  ];

  async function handleReportBlocked(issueId: string, reason: string) {
    await store.update(issueId, {
      status: "bug",
      isTriaged: false,
      triageReason: reason,
    });
    feedback = {
      type: "success",
      message: "Hambatan berhasil dilaporkan dan dikirim ke antrean Triage.",
    };
  }
</script>

<PageHeader
  eyebrow={`Eksekusi ${teamSlug}`}
  title="Eksekusi"
  description="Perbarui status pengerjaan harian tim dan laporkan hambatan agar segera ditindaklanjuti."
>
  {#snippet actions()}
    <div class="flex flex-wrap gap-2">
      <Button
        variant="outline"
        class="min-h-11 sm:min-h-9"
        onclick={() => (syncModalOpen = true)}
      >
        <GitCommitHorizontal class="size-4" strokeWidth={1.75} />
        Sinkron GitHub
      </Button>
      <ExportToDocsButton {teamSlug} exportType="execution" onFeedback={(res) => (feedback = res)} />
    </div>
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

<div class="mb-5 flex items-center gap-1.5 overflow-x-auto pb-1">
  {#each filterChips as chip (chip.value)}
    <button
      type="button"
      onclick={() => (statusFilter = chip.value)}
      class={`min-h-10 shrink-0 rounded-lg border px-3 text-xs font-medium transition-colors ${
        statusFilter === chip.value
          ? "border-primary bg-primary text-primary-foreground"
          : "border-border bg-card text-muted-foreground hover:bg-secondary"
      }`}
    >
      {chip.label}
    </button>
  {/each}
</div>

<DataStateGuard
  loading={store.loading}
  error={store.error}
  empty={executionIssues.length === 0}
  onRetry={() => void store.load(teamSlug)}
  emptyIcon={PlayCircle}
  emptyTitle="Belum ada tugas di tahap eksekusi"
  emptyDescription="Promosikan rencana dari modul Planning atau ubah status isu agar tampil di sini."
>
  <ExecutionListView
    {teamSlug}
    items={executionIssues}
    onOpenStatus={(issue) => {
      selectedIssue = issue;
      statusModalOpen = true;
    }}
    onOpenBlocked={(issue) => {
      selectedIssue = issue;
      blockedModalOpen = true;
    }}
    onOpenDev={(issue) => {
      selectedIssue = issue;
      devSheetOpen = true;
    }}
  />
</DataStateGuard>

<IssueDevelopmentSheet bind:open={devSheetOpen} issue={selectedIssue} />

<GithubSyncModal
  bind:open={syncModalOpen}
  {teamSlug}
  issues={store.issues}
  onSynced={() => void store.load(teamSlug)}
/>

<ExecutionStatusModal
  bind:open={statusModalOpen}
  issue={selectedIssue}
  members={store.members}
  onSave={async (id, status, assigneeId) => {
    await store.update(id, { status, assigneeId });
  }}
/>

<ExecutionBlockedModal
  bind:open={blockedModalOpen}
  issue={selectedIssue}
  onSubmit={handleReportBlocked}
/>
