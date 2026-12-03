<script lang="ts">
  import { AlertCircle, ArrowLeft, ArrowRight, Check, Loader2 } from "@lucide/svelte";
  import PageHeader from "$lib/components/shared/PageHeader.svelte";
  import * as Alert from "$lib/components/ui/alert/index.js";
  import * as Card from "$lib/components/ui/card/index.js";
  import { Button } from "$lib/components/ui/button/index.js";
  import { Progress } from "$lib/components/ui/progress/index.js";
  import { NewProjectWizard } from "./logic/new-project.svelte";
  import NewProjectStepFields from "./components/NewProjectStepFields.svelte";

  const wizard = new NewProjectWizard();

  const stepLabels = [
    { num: 1, label: "Identitas" },
    { num: 2, label: "Konteks & Jadwal" },
    { num: 3, label: "Integrasi & Konfirmasi" },
  ] as const;
</script>

<div class="mx-auto max-w-2xl">
  <PageHeader
    eyebrow="Wizard Proyek Baru"
    title="Buat Workspace Proyek"
    description="Siapkan ruang kerja tim Anda dalam 3 langkah singkat."
  />

  <div class="mb-6 space-y-3">
    <div class="flex items-center justify-between text-xs font-medium text-muted-foreground sm:hidden">
      <span>Langkah {wizard.step} dari 3</span>
      <span class="text-foreground">{stepLabels[wizard.step - 1].label}</span>
    </div>
    <Progress value={wizard.progressValue} class="h-2 sm:hidden" />

    <ol class="hidden grid-cols-3 gap-3 sm:grid">
      {#each stepLabels as item (item.num)}
        <li
          class={`flex items-center gap-2.5 rounded-lg border px-3 py-2.5 text-sm ${
            wizard.step === item.num
              ? "border-primary bg-primary/10 font-semibold text-foreground"
              : wizard.step > item.num
                ? "border-border bg-card text-foreground"
                : "border-border bg-card/40 text-muted-foreground"
          }`}
        >
          <span
            class={`flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
              wizard.step >= item.num
                ? "bg-primary text-primary-foreground"
                : "bg-secondary text-muted-foreground"
            }`}
          >
            {#if wizard.step > item.num}
              <Check class="size-3.5" strokeWidth={2} />
            {:else}
              {item.num}
            {/if}
          </span>
          <span class="truncate">{item.label}</span>
        </li>
      {/each}
    </ol>
  </div>

  {#if wizard.errorMessage}
    <Alert.Root variant="destructive" class="mb-5">
      <AlertCircle class="size-4" strokeWidth={1.75} />
      <Alert.Description>{wizard.errorMessage}</Alert.Description>
    </Alert.Root>
  {/if}

  <Card.Root>
    <Card.Content class="p-5 sm:p-6">
      <NewProjectStepFields {wizard} />
    </Card.Content>
  </Card.Root>

  <div
    class="sticky bottom-16 z-20 -mx-4 mt-5 flex items-center justify-between gap-3 border-t border-border bg-background/95 px-4 py-3 backdrop-blur-sm md:static md:mx-0 md:border-0 md:bg-transparent md:px-0"
  >
    <Button
      type="button"
      variant="outline"
      class="min-h-11"
      disabled={wizard.submitting}
      onclick={() => wizard.prevStep()}
    >
      <ArrowLeft class="size-4" strokeWidth={1.75} />
      {wizard.step === 1 ? "Batal" : "Kembali"}
    </Button>

    {#if wizard.step < 3}
      <Button type="button" class="min-h-11" onclick={() => wizard.nextStep()}>
        Lanjut
        <ArrowRight class="size-4" strokeWidth={1.75} />
      </Button>
    {:else}
      <Button
        type="button"
        class="min-h-11 bg-accent text-accent-foreground hover:bg-accent/90 font-semibold"
        disabled={wizard.submitting}
        onclick={() => void wizard.submit()}
      >
        {#if wizard.submitting}
          <Loader2 class="size-4 animate-spin" strokeWidth={1.75} />
          Membuat Proyek...
        {:else}
          Buat Proyek
        {/if}
      </Button>
    {/if}
  </div>
</div>
