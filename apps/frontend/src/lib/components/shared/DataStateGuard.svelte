<script lang="ts">
  import type { Component, Snippet } from "svelte";
  import { AlertCircle, RefreshCw } from "@lucide/svelte";
  import * as Alert from "$lib/components/ui/alert/index.js";
  import { Button } from "$lib/components/ui/button/index.js";
  import { Skeleton } from "$lib/components/ui/skeleton/index.js";
  import EmptyState from "./EmptyState.svelte";

  interface Props {
    loading: boolean;
    error: string | null;
    empty?: boolean;
    onRetry?: () => void;
    emptyTitle?: string;
    emptyDescription?: string;
    emptyIcon?: Component<{ class?: string; strokeWidth?: number }>;
    emptyAction?: Snippet;
    skeletonCount?: number;
    children?: Snippet;
  }

  let {
    loading,
    error,
    empty = false,
    onRetry,
    emptyTitle = "Belum ada data",
    emptyDescription = "Data akan tampil di sini setelah ditambahkan.",
    emptyIcon,
    emptyAction,
    skeletonCount = 3,
    children,
  }: Props = $props();
</script>

{#if loading}
  <div class="space-y-3" aria-busy="true" aria-label="Memuat data">
    {#each Array.from({ length: skeletonCount }) as _, idx (idx)}
      <div class="rounded-xl border border-border bg-card p-4 space-y-2.5">
        <Skeleton class="h-4 w-1/3" />
        <Skeleton class="h-3.5 w-2/3" />
        <div class="flex items-center gap-2 pt-1">
          <Skeleton class="h-5 w-16 rounded-full" />
          <Skeleton class="h-5 w-20 rounded-full" />
        </div>
      </div>
    {/each}
  </div>
{:else if error}
  <Alert.Root variant="destructive" class="my-2">
    <AlertCircle class="size-4" strokeWidth={1.75} />
    <Alert.Title>Gagal memuat data</Alert.Title>
    <Alert.Description class="mt-1 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <span>{error}</span>
      {#if onRetry}
        <Button
          variant="outline"
          size="sm"
          class="min-h-11 sm:min-h-9 shrink-0"
          onclick={onRetry}
        >
          <RefreshCw class="size-4" strokeWidth={1.75} />
          Coba Lagi
        </Button>
      {/if}
    </Alert.Description>
  </Alert.Root>
{:else if empty}
  <EmptyState
    title={emptyTitle}
    description={emptyDescription}
    icon={emptyIcon}
    action={emptyAction}
  />
{:else}
  {@render children?.()}
{/if}
