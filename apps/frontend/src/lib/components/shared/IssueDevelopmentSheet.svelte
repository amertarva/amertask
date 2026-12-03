<script lang="ts">
  import { AlertCircle, RefreshCw } from "@lucide/svelte";
  import { MediaQuery } from "svelte/reactivity";
  import { integrationsApi } from "$lib/api";
  import type { Issue, IssueDevelopmentPanelData } from "$lib/types";
  import * as Alert from "$lib/components/ui/alert/index.js";
  import * as Drawer from "$lib/components/ui/drawer/index.js";
  import * as Sheet from "$lib/components/ui/sheet/index.js";
  import { Button } from "$lib/components/ui/button/index.js";
  import { Skeleton } from "$lib/components/ui/skeleton/index.js";
  import DevActivityList from "./DevActivityList.svelte";

  interface Props {
    open?: boolean;
    issue: Issue | null;
  }

  let { open = $bindable(false), issue }: Props = $props();

  const isDesktop = new MediaQuery("(min-width: 768px)");

  let loading = $state(false);
  let error = $state<string | null>(null);
  let data = $state<IssueDevelopmentPanelData | null>(null);

  async function loadPanel(issueId: string) {
    loading = true;
    error = null;
    try {
      data = await integrationsApi.getIssueDevelopment(issueId);
    } catch (err) {
      error =
        err instanceof Error
          ? err.message
          : "Gagal memuat aktivitas development GitHub.";
    } finally {
      loading = false;
    }
  }

  $effect(() => {
    if (open && issue) {
      void loadPanel(issue.id);
    }
  });
</script>

{#snippet panelBody()}
  {#if loading}
    <div class="space-y-3">
      <Skeleton class="h-24 w-full rounded-lg" />
      <Skeleton class="h-10 w-full rounded-lg" />
      <Skeleton class="h-20 w-full rounded-lg" />
      <Skeleton class="h-20 w-full rounded-lg" />
    </div>
  {:else if error}
    <Alert.Root variant="destructive">
      <AlertCircle class="size-4" strokeWidth={1.75} />
      <Alert.Description class="space-y-3">
        <p>{error}</p>
        {#if issue}
          <Button
            variant="outline"
            size="sm"
            class="min-h-10"
            onclick={() => issue && void loadPanel(issue.id)}
          >
            <RefreshCw class="size-3.5" strokeWidth={1.75} />
            Coba Lagi
          </Button>
        {/if}
      </Alert.Description>
    </Alert.Root>
  {:else if data}
    <DevActivityList {data} />
  {/if}
{/snippet}

{#if isDesktop.current}
  <Sheet.Root bind:open>
    <Sheet.Content side="right" class="w-full overflow-y-auto sm:max-w-xl">
      <Sheet.Header>
        <Sheet.Title>Panel Development Git</Sheet.Title>
        <Sheet.Description>
          {issue ? `TASK-${issue.number}: ${issue.title}` : "Riwayat commit, branch, dan Pull Request."}
        </Sheet.Description>
      </Sheet.Header>
      <div class="px-4 pb-6">
        {@render panelBody()}
      </div>
    </Sheet.Content>
  </Sheet.Root>
{:else}
  <Drawer.Root bind:open>
    <Drawer.Content class="max-h-[92vh]">
      <Drawer.Header class="text-left">
        <Drawer.Title>Panel Development Git</Drawer.Title>
        <Drawer.Description>
          {issue ? `TASK-${issue.number}: ${issue.title}` : "Riwayat commit, branch, dan Pull Request."}
        </Drawer.Description>
      </Drawer.Header>
      <div class="overflow-y-auto px-4 pb-6">
        {@render panelBody()}
      </div>
    </Drawer.Content>
  </Drawer.Root>
{/if}
