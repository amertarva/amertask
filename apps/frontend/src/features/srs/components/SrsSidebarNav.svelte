<script lang="ts">
  import { Check } from "@lucide/svelte";
  import { Badge } from "$lib/components/ui/badge/index.js";
  import { Input } from "$lib/components/ui/input/index.js";
  import { Label } from "$lib/components/ui/label/index.js";
  import { SRS_GROUPS, type SrsGroupId } from "../utils/srs-sections";
  import type { SrsController } from "../logic/srs.svelte";

  interface Props {
    controller: SrsController;
    activeGroup: SrsGroupId;
    mode: "mobile" | "desktop";
  }

  let { controller, activeGroup = $bindable("intro"), mode }: Props = $props();
</script>

{#if mode === "mobile"}
  <div class="mb-5 flex items-center gap-1.5 overflow-x-auto pb-1 lg:hidden">
    {#each SRS_GROUPS as group (group.id)}
      <button
        type="button"
        onclick={() => (activeGroup = group.id)}
        class={`min-h-10 shrink-0 rounded-lg border px-3 text-xs font-medium transition-colors ${
          activeGroup === group.id
            ? "border-primary bg-primary text-primary-foreground"
            : "border-border bg-card text-muted-foreground"
        }`}
      >
        {group.number}. {group.title}
      </button>
    {/each}
    <button
      type="button"
      onclick={() => (activeGroup = "requirements")}
      class={`min-h-10 shrink-0 rounded-lg border px-3 text-xs font-medium transition-colors ${
        activeGroup === "requirements"
          ? "border-primary bg-primary text-primary-foreground"
          : "border-border bg-card text-muted-foreground"
      }`}
    >
      4. Requirements ({controller.frList.length + controller.nfrList.length})
    </button>
  </div>
{:else}
  <aside class="hidden w-60 shrink-0 space-y-4 lg:sticky lg:top-20 lg:block">
    <div class="rounded-xl border border-border bg-card p-3 space-y-2">
      <Label for="srs-ver" class="text-xs text-muted-foreground">Versi Dokumen</Label>
      <Input
        id="srs-ver"
        class="h-9 font-mono text-sm"
        bind:value={controller.version}
        oninput={() => (controller.isDirty = true)}
      />
    </div>

    <nav aria-label="Daftar isi SRS" class="space-y-1">
      {#each SRS_GROUPS as group (group.id)}
        {@const groupFilled = group.fields.filter((f) => controller.isFieldFilled(f.key)).length}
        <button
          type="button"
          onclick={() => (activeGroup = group.id)}
          class={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors ${
            activeGroup === group.id
              ? "bg-secondary text-foreground"
              : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
          }`}
        >
          <span>{group.number}. {group.title}</span>
          <span class="flex items-center gap-1 text-xs tabular-nums">
            {#if groupFilled === group.fields.length}
              <Check class="size-3.5 text-primary" strokeWidth={2} />
            {/if}
            {groupFilled}/{group.fields.length}
          </span>
        </button>
      {/each}
      <button
        type="button"
        onclick={() => (activeGroup = "requirements")}
        class={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors ${
          activeGroup === "requirements"
            ? "bg-secondary text-foreground"
            : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
        }`}
      >
        <span>4. Requirements</span>
        <Badge variant="outline" class="text-[11px] tabular-nums">
          {controller.frList.length + controller.nfrList.length}
        </Badge>
      </button>
    </nav>
  </aside>
{/if}
