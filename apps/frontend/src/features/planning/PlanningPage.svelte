<script lang="ts">
  import { AlertCircle, CalendarRange, CheckCircle2, Plus } from "@lucide/svelte";
  import type { StandalonePlanning } from "$lib/types";
  import PageHeader from "$lib/components/shared/PageHeader.svelte";
  import DataStateGuard from "$lib/components/shared/DataStateGuard.svelte";
  import ExportToDocsButton from "$lib/components/shared/ExportToDocsButton.svelte";
  import ResponsiveDialog from "$lib/components/shared/ResponsiveDialog.svelte";
  import * as Alert from "$lib/components/ui/alert/index.js";
  import { Button } from "$lib/components/ui/button/index.js";
  import { PlanningController } from "./logic/planning.svelte";
  import PlanningProgressCard from "./components/PlanningProgressCard.svelte";
  import PlanningListView from "./components/PlanningListView.svelte";
  import PlanningModal from "./components/PlanningModal.svelte";
  import PromoteConfirmModal from "./components/PromoteConfirmModal.svelte";

  interface Props {
    teamSlug: string;
  }

  let { teamSlug }: Props = $props();

  const controller = new PlanningController();
  let statusFilter = $state<"all" | "planned" | "in_execution" | "completed">("all");
  let modalOpen = $state(false);
  let editing = $state<StandalonePlanning | null>(null);
  let promoteOpen = $state(false);
  let promotingItem = $state<StandalonePlanning | null>(null);
  let deletingItem = $state<StandalonePlanning | null>(null);
  let deleteOpen = $state(false);
  let feedback = $state<{ type: "success" | "error"; message: string; url?: string } | null>(null);

  $effect(() => {
    const slug = teamSlug;
    void controller.load(slug);
  });

  const filteredPlannings = $derived(
    statusFilter === "all"
      ? controller.plannings
      : controller.plannings.filter((item) => item.status === statusFilter),
  );

  const filterChips = [
    { value: "all", label: "Semua" },
    { value: "planned", label: "Direncanakan" },
    { value: "in_execution", label: "Berjalan" },
    { value: "completed", label: "Selesai" },
  ] as const;

  async function handlePromoteConfirm(planningId: string) {
    const promoted = await controller.promote(teamSlug, planningId);
    feedback = {
      type: "success",
      message: `Rencana "${promoted.title}" berhasil dipromosikan ke Eksekusi (#${promoted.number}).`,
    };
  }

  async function handleDeleteConfirm() {
    if (!deletingItem) return;
    await controller.remove(teamSlug, deletingItem.id);
    deletingItem = null;
    deleteOpen = false;
  }
</script>

<PageHeader
  eyebrow={`Perencanaan ${teamSlug}`}
  title="Planning"
  description="Susun jadwal, estimasi jam, dan promosikan rencana yang sudah matang ke tahap Eksekusi."
>
  {#snippet actions()}
    <ExportToDocsButton {teamSlug} exportType="planning" onFeedback={(res) => (feedback = res)} />
    <Button
      class="min-h-11 sm:min-h-9 bg-accent text-accent-foreground hover:bg-accent/90 font-semibold"
      onclick={() => {
        editing = null;
        modalOpen = true;
      }}
    >
      <Plus class="size-4" strokeWidth={1.75} />
      Tambah Rencana
    </Button>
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

<PlanningProgressCard plannings={controller.plannings} progress={controller.progress} />

<div class="mb-4 flex items-center gap-1.5 overflow-x-auto pb-1">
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
  loading={controller.loading}
  error={controller.error}
  empty={filteredPlannings.length === 0}
  onRetry={() => void controller.load(teamSlug)}
  emptyIcon={CalendarRange}
  emptyTitle="Belum ada rencana kerja"
  emptyDescription="Buat rencana kerja lengkap dengan jadwal dan estimasi sebelum dipromosikan ke eksekusi."
>
  {#snippet emptyAction()}
    <Button
      class="min-h-11 bg-accent text-accent-foreground hover:bg-accent/90 font-semibold"
      onclick={() => {
        editing = null;
        modalOpen = true;
      }}
    >
      <Plus class="size-4" strokeWidth={1.75} />
      Tambah Rencana Pertama
    </Button>
  {/snippet}

  <PlanningListView
    items={filteredPlannings}
    onPromote={(item) => {
      promotingItem = item;
      promoteOpen = true;
    }}
    onEdit={(item) => {
      editing = item;
      modalOpen = true;
    }}
    onDelete={(item) => {
      deletingItem = item;
      deleteOpen = true;
    }}
  />
</DataStateGuard>

<PlanningModal
  bind:open={modalOpen}
  {editing}
  members={controller.members}
  onSubmit={(payload, id) => controller.save(teamSlug, payload, id)}
/>

<PromoteConfirmModal
  bind:open={promoteOpen}
  planning={promotingItem}
  onConfirm={handlePromoteConfirm}
/>

<ResponsiveDialog
  bind:open={deleteOpen}
  title="Hapus Rencana Kerja?"
  description={`Rencana "${deletingItem?.title ?? ""}" akan dihapus permanen.`}
>
  {#snippet footer()}
    <div class="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
      <Button variant="outline" class="min-h-11 sm:min-h-9" onclick={() => (deleteOpen = false)}>
        Batal
      </Button>
      <Button variant="destructive" class="min-h-11 sm:min-h-9" onclick={handleDeleteConfirm}>
        Hapus
      </Button>
    </div>
  {/snippet}
</ResponsiveDialog>
