<script lang="ts">
  import { Check, CheckCircle2, X } from "@lucide/svelte";
  import { router } from "$lib/router/router.svelte";
  import type { Issue } from "$lib/types";
  import { formatIssueNumber, formatRelativeDate } from "$lib/utils/constants";
  import PageHeader from "$lib/components/shared/PageHeader.svelte";
  import DataStateGuard from "$lib/components/shared/DataStateGuard.svelte";
  import { Badge } from "$lib/components/ui/badge/index.js";
  import { Button } from "$lib/components/ui/button/index.js";
  import { TriageController } from "./logic/triage.svelte";
  import TriageActionModals from "./components/TriageActionModals.svelte";

  interface Props {
    teamSlug: string;
  }

  let { teamSlug }: Props = $props();

  const controller = new TriageController();
  let selectedIssue = $state<Issue | null>(null);
  let acceptOpen = $state(false);
  let declineOpen = $state(false);

  $effect(() => {
    const slug = teamSlug;
    void controller.load(slug);
  });
</script>

<PageHeader
  eyebrow={`Antrean Triage ${teamSlug}`}
  title="Triage"
  description="Tinjau laporan masuk dan kendala yang perlu diputuskan sebelum masuk backlog atau eksekusi."
/>

<DataStateGuard
  loading={controller.loading}
  error={controller.error}
  empty={controller.issues.length === 0}
  onRetry={() => void controller.load(teamSlug)}
  emptyIcon={CheckCircle2}
  emptyTitle="Semua laporan sudah ditinjau"
  emptyDescription="Antrean triage bersih. Tidak ada isu yang menunggu keputusan saat ini."
>
  {#snippet emptyAction()}
    <Button
      variant="outline"
      class="min-h-11"
      onclick={() => router.navigate(`/projects/${teamSlug}/backlog`)}
    >
      Buka Backlog
    </Button>
  {/snippet}

  <div class="max-w-4xl space-y-3">
    {#each controller.issues as issue (issue.id)}
      <article class="rounded-xl border border-border bg-card p-4 sm:p-5 space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-2">
            <span class="font-mono text-xs text-muted-foreground">
              {formatIssueNumber(teamSlug, issue.number)}
            </span>
            <Badge variant="secondary" class="text-[11px] uppercase">
              {issue.source ?? "manual"}
            </Badge>
          </div>
          <span class="text-xs text-muted-foreground">{formatRelativeDate(issue.createdAt)}</span>
        </div>

        <div class="space-y-1">
          <h3 class="text-base font-semibold text-foreground">{issue.title}</h3>
          {#if issue.triageReason}
            <p class="rounded-md bg-destructive/10 px-3 py-2 text-xs text-destructive">
              Kendala: {issue.triageReason}
            </p>
          {/if}
          {#if issue.description}
            <p class="text-sm text-muted-foreground">{issue.description}</p>
          {/if}
        </div>

        <div class="flex flex-col gap-2 pt-2 border-t border-border sm:flex-row sm:items-center sm:justify-between">
          <p class="text-xs text-muted-foreground">
            Pelapor: <span class="font-medium text-foreground">{issue.createdBy?.name ?? "Tim"}</span>
          </p>
          <div class="grid grid-cols-2 gap-2 sm:flex">
            <Button
              variant="outline"
              class="min-h-11 sm:min-h-9 border-destructive/40 text-destructive hover:bg-destructive/10"
              onclick={() => {
                selectedIssue = issue;
                declineOpen = true;
              }}
            >
              <X class="size-4" strokeWidth={1.75} />
              Tolak
            </Button>
            <Button
              class="min-h-11 sm:min-h-9"
              onclick={() => {
                selectedIssue = issue;
                acceptOpen = true;
              }}
            >
              <Check class="size-4" strokeWidth={1.75} />
              Terima
            </Button>
          </div>
        </div>
      </article>
    {/each}
  </div>
</DataStateGuard>

<TriageActionModals
  {selectedIssue}
  members={controller.members}
  bind:acceptOpen
  bind:declineOpen
  onAccept={(id, payload) => controller.accept(id, payload)}
  onDecline={(id, reason) => controller.decline(id, reason)}
/>
