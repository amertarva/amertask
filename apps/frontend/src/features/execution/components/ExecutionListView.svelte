<script lang="ts">
  import { AlertTriangle, GitBranch, RefreshCw } from "@lucide/svelte";
  import type { Issue } from "$lib/types";
  import {
    formatIssueNumber,
    formatRelativeDate,
    PRIORITY_CONFIG,
  } from "$lib/utils/constants";
  import * as Table from "$lib/components/ui/table/index.js";
  import { Badge } from "$lib/components/ui/badge/index.js";
  import { Button } from "$lib/components/ui/button/index.js";
  import StatusBadge from "./StatusBadge.svelte";

  interface Props {
    teamSlug: string;
    items: Issue[];
    onOpenStatus: (issue: Issue) => void;
    onOpenBlocked: (issue: Issue) => void;
    onOpenDev?: (issue: Issue) => void;
  }

  let { teamSlug, items, onOpenStatus, onOpenBlocked, onOpenDev }: Props =
    $props();
</script>

<div class="space-y-3 md:hidden">
  {#each items as issue (issue.id)}
    <article class="rounded-xl border border-border bg-card p-4 space-y-2.5">
      <div class="flex items-center justify-between gap-2">
        <span class="font-mono text-xs text-muted-foreground">
          {formatIssueNumber(teamSlug, issue.number)}
        </span>
        <StatusBadge status={issue.status} />
      </div>
      <h3 class="text-sm font-semibold text-foreground">{issue.title}</h3>
      <div class="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>{issue.assignee?.name ?? "Belum ditugaskan"}</span>
        <span>Diperbarui {formatRelativeDate(issue.updatedAt)}</span>
      </div>
      <div class="grid grid-cols-3 gap-2 pt-2 border-t border-border">
        <Button variant="outline" size="sm" class="min-h-11" onclick={() => onOpenStatus(issue)}>
          <RefreshCw class="size-3.5" strokeWidth={1.75} />
          Status
        </Button>
        {#if onOpenDev}
          <Button variant="outline" size="sm" class="min-h-11" onclick={() => onOpenDev(issue)}>
            <GitBranch class="size-3.5" strokeWidth={1.75} />
            Git
          </Button>
        {/if}
        <Button
          variant="outline"
          size="sm"
          class="min-h-11 border-destructive/40 text-destructive hover:bg-destructive/10"
          onclick={() => onOpenBlocked(issue)}
        >
          <AlertTriangle class="size-3.5" strokeWidth={1.75} />
          Hambatan
        </Button>
      </div>
    </article>
  {/each}
</div>

<div class="hidden overflow-hidden rounded-xl border border-border bg-card md:block">
  <Table.Root>
    <Table.Header>
      <Table.Row>
        <Table.Head class="w-24">Kode</Table.Head>
        <Table.Head>Tugas</Table.Head>
        <Table.Head class="w-40">Status</Table.Head>
        <Table.Head class="w-28">Prioritas</Table.Head>
        <Table.Head class="w-36">Assignee</Table.Head>
        <Table.Head class="w-32">Diperbarui</Table.Head>
        <Table.Head class="w-48 text-right">Aksi</Table.Head>
      </Table.Row>
    </Table.Header>
    <Table.Body>
      {#each items as issue (issue.id)}
        {@const prio = PRIORITY_CONFIG[issue.priority]}
        <Table.Row>
          <Table.Cell class="font-mono text-xs text-muted-foreground">
            {formatIssueNumber(teamSlug, issue.number)}
          </Table.Cell>
          <Table.Cell>
            <p class="font-medium text-foreground">{issue.title}</p>
          </Table.Cell>
          <Table.Cell><StatusBadge status={issue.status} /></Table.Cell>
          <Table.Cell>
            <Badge variant="outline" class="text-xs">{prio?.label ?? issue.priority}</Badge>
          </Table.Cell>
          <Table.Cell class="text-sm text-muted-foreground">{issue.assignee?.name ?? "-"}</Table.Cell>
          <Table.Cell class="text-xs text-muted-foreground">{formatRelativeDate(issue.updatedAt)}</Table.Cell>
          <Table.Cell class="text-right">
            <div class="inline-flex items-center gap-1.5">
              {#if onOpenDev}
                <Button size="sm" variant="outline" class="h-8 text-xs" onclick={() => onOpenDev(issue)}>
                  <GitBranch class="size-3.5" strokeWidth={1.75} />
                  Git
                </Button>
              {/if}
              <Button size="sm" variant="secondary" class="h-8 text-xs" onclick={() => onOpenStatus(issue)}>
                Status
              </Button>
              <Button
                size="sm"
                variant="outline"
                class="h-8 text-xs border-destructive/40 text-destructive hover:bg-destructive/10"
                onclick={() => onOpenBlocked(issue)}
              >
                Hambatan
              </Button>
            </div>
          </Table.Cell>
        </Table.Row>
      {/each}
    </Table.Body>
  </Table.Root>
</div>
