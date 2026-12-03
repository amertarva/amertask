<script lang="ts">
  import { ArrowRight, Check } from "@lucide/svelte";
  import { router } from "$lib/router/router.svelte";
  import { Badge } from "$lib/components/ui/badge/index.js";
  import { Button } from "$lib/components/ui/button/index.js";
  import { WORKFLOW_STAGES } from "../utils/preview-data";

  interface Props {
    primaryCtaHref: string;
  }

  let { primaryCtaHref }: Props = $props();
  let activeStageId = $state(WORKFLOW_STAGES[0].id);

  const activeStage = $derived(
    WORKFLOW_STAGES.find((stage) => stage.id === activeStageId) ?? WORKFLOW_STAGES[0],
  );
</script>

<section id="alur-kerja" class="border-t border-border bg-secondary/35 py-16 md:py-24">
  <div class="mx-auto max-w-6xl px-4 md:px-8">
    <div class="max-w-2xl space-y-2">
      <p class="text-xs font-semibold uppercase tracking-wider text-primary">
        Alur Kerja Proyek
      </p>
      <h2 class="text-2xl font-bold tracking-tight sm:text-3xl">
        Empat tahap terhubung dari masukan awal sampai dokumentasi akhir
      </h2>
    </div>

    <div class="mt-8 grid gap-6 lg:grid-cols-12">
      <div class="grid gap-2 sm:grid-cols-2 lg:col-span-5 lg:grid-cols-1">
        {#each WORKFLOW_STAGES as stage (stage.id)}
          <button
            type="button"
            onclick={() => (activeStageId = stage.id)}
            class={`flex min-h-14 items-start gap-3 rounded-xl border p-4 text-left transition-colors ${
              activeStageId === stage.id
                ? "border-primary bg-card shadow-xs"
                : "border-border bg-card/50 hover:bg-card"
            }`}
          >
            <span
              class={`mt-0.5 font-mono text-xs font-bold ${
                activeStageId === stage.id ? "text-primary" : "text-muted-foreground"
              }`}
            >
              {stage.step}
            </span>
            <div class="min-w-0">
              <p class="text-sm font-semibold text-foreground">{stage.title}</p>
              <p class="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                {stage.summary}
              </p>
            </div>
          </button>
        {/each}
      </div>

      <div class="lg:col-span-7">
        <div class="flex h-full flex-col justify-between rounded-2xl border border-border bg-card p-6 md:p-8">
          <div class="space-y-4">
            <Badge variant="outline" class="font-mono text-xs">Tahap {activeStage.step}</Badge>
            <h3 class="text-xl font-bold text-foreground sm:text-2xl">{activeStage.title}</h3>
            <p class="text-sm leading-relaxed text-muted-foreground sm:text-base">
              {activeStage.summary}
            </p>
            <ul class="space-y-3 pt-2">
              {#each activeStage.highlights as point (point)}
                <li class="flex items-start gap-2.5 text-sm text-foreground">
                  <span
                    class="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary"
                  >
                    <Check class="size-3.5" strokeWidth={2} />
                  </span>
                  <span>{point}</span>
                </li>
              {/each}
            </ul>
          </div>

          <div class="mt-8 border-t border-border pt-5">
            <Button
              variant="outline"
              class="min-h-11"
              onclick={() => router.navigate(primaryCtaHref)}
            >
              Coba Alur Ini di Workspace
              <ArrowRight class="size-4" strokeWidth={1.75} />
            </Button>
          </div>
        </div>
      </div>
    </div>
  </div>
</section>
