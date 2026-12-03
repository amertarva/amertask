<script lang="ts">
  import type { Snippet } from "svelte";
  import { authState } from "$lib/state/auth.svelte";
  import { router } from "$lib/router/router.svelte";
  import { Skeleton } from "$lib/components/ui/skeleton/index.js";

  interface Props {
    children?: Snippet;
  }

  let { children }: Props = $props();

  $effect(() => {
    void authState.init();
  });

  $effect(() => {
    if (authState.isInitialized && !authState.isLoading && !authState.isAuthenticated) {
      const target = router.fullPath;
      const loginUrl =
        target && target !== "/"
          ? `/auth/login?redirect=${encodeURIComponent(target)}`
          : "/auth/login";
      router.replace(loginUrl);
    }
  });
</script>

{#if !authState.isInitialized || authState.isLoading}
  <div class="flex min-h-screen flex-col bg-background p-4 md:p-8">
    <div class="mx-auto w-full max-w-5xl space-y-6">
      <div class="flex items-center justify-between">
        <Skeleton class="h-8 w-40" />
        <Skeleton class="h-9 w-9 rounded-full" />
      </div>
      <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Skeleton class="h-32 rounded-xl" />
        <Skeleton class="h-32 rounded-xl" />
        <Skeleton class="h-32 rounded-xl" />
      </div>
    </div>
  </div>
{:else if authState.isAuthenticated}
  {@render children?.()}
{/if}
