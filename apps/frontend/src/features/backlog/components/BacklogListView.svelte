<script lang="ts">
  import { Pencil, Trash2 } from "@lucide/svelte";
  import type { Issue } from "$lib/types";
  import { formatIssueNumber, PRIORITY_CONFIG } from "$lib/utils/constants";
  import * as Table from "$lib/components/ui/table/index.js";
  import { Badge } from "$lib/components/ui/badge/index.js";
  import { Button } from "$lib/components/ui/button/index.js";

  interface Props {
    teamSlug: string;
    items: Issue[];
    onEdit: (issue: Issue) => void;
    onDelete: (issue: Issue) => void;
  }

  let { teamSlug, items, onEdit, onDelete }: Props = $props();
</script>

<div class="space-y-3 md:hidden">
  {#each items as issue (issue.id)}
    {@const prio = PRIORITY_CONFIG[issue.priority]}
    <div class="rounded-xl border border-border bg-card p-4 space-y-2.5">
      <div class="flex items-center justify-between gap-2">
        <span class="font-mono text-xs text-muted-foreground">
          {formatIssueNumber(teamSlug, issue.number)}
        </span>
        <Badge variant="outline" class="text-[11px]">{prio?.label ?? issue.priority}</Badge>
      </div>
      <h3 class="text-sm font-semibold text-foreground">{issue.title}</h3>
      {#if issue.reason}
        <p class="text-xs text-muted-foreground">{issue.reason}</p>
      {/if}
      <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border">
        <span class="text-xs text-muted-foreground">{issue.assignee?.name ?? "Belum ditugaskan"}</span>
        <div class="flex items-center gap-1">
          <Button variant="ghost" size="icon" class="min-h-11 min-w-11" aria-label="Edit item" onclick={() => onEdit(issue)}>
            <Pencil class="size-4" strokeWidth={1.75} />
          </Button>
          <Button variant="ghost" size="icon" class="min-h-11 min-w-11 text-destructive" aria-label="Hapus item" onclick={() => onDelete(issue)}>
            <Trash2 class="size-4" strokeWidth={1.75} />
          </Button>
        </div>
      </div>
    </div>
  {/each}
</div>

<div class="hidden overflow-hidden rounded-xl border border-border bg-card md:block">
  <Table.Root>
    <Table.Header>
      <Table.Row>
        <Table.Head class="w-24">Kode</Table.Head>
        <Table.Head>Judul & Alasan</Table.Head>
        <Table.Head class="w-28">Prioritas</Table.Head>
        <Table.Head class="w-40">Assignee</Table.Head>
        <Table.Head class="w-24 text-right">Aksi</Table.Head>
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
            {#if issue.reason || issue.description}
              <p class="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
                {issue.reason || issue.description}
              </p>
            {/if}
          </Table.Cell>
          <Table.Cell>
            <Badge variant="outline" class="text-xs">{prio?.label ?? issue.priority}</Badge>
          </Table.Cell>
          <Table.Cell class="text-sm text-muted-foreground">{issue.assignee?.name ?? "-"}</Table.Cell>
          <Table.Cell class="text-right">
            <div class="inline-flex items-center gap-1">
              <Button variant="ghost" size="icon" class="size-8" aria-label="Edit item" onclick={() => onEdit(issue)}>
                <Pencil class="size-4" strokeWidth={1.75} />
              </Button>
              <Button variant="ghost" size="icon" class="size-8 text-destructive" aria-label="Hapus item" onclick={() => onDelete(issue)}>
                <Trash2 class="size-4" strokeWidth={1.75} />
              </Button>
            </div>
          </Table.Cell>
        </Table.Row>
      {/each}
    </Table.Body>
  </Table.Root>
</div>
