<script lang="ts">
  import { Cpu, FileSpreadsheet, FileText, Plus } from "@lucide/svelte";
  import { requirementsApi } from "$lib/api";
  import type { Requirement, RequirementType } from "$lib/types";
  import PageHeader from "$lib/components/shared/PageHeader.svelte";
  import DataStateGuard from "$lib/components/shared/DataStateGuard.svelte";
  import ResponsiveDialog from "$lib/components/shared/ResponsiveDialog.svelte";
  import GoogleDocsUrlModal from "$lib/components/shared/GoogleDocsUrlModal.svelte";
  import * as Tabs from "$lib/components/ui/tabs/index.js";
  import { Button } from "$lib/components/ui/button/index.js";
  import { RequirementsController } from "./logic/requirements.svelte";
  import RequirementCardList from "./components/RequirementCardList.svelte";
  import RequirementFormModal from "./components/RequirementFormModal.svelte";
  import AiGenerateModal from "./components/AiGenerateModal.svelte";

  interface Props {
    teamSlug: string;
  }

  let { teamSlug }: Props = $props();

  const controller = new RequirementsController();
  let mobileTab = $state<"FR" | "NFR">("FR");
  let aiModalOpen = $state(false);
  let docsModalOpen = $state(false);
  let formOpen = $state(false);
  let editing = $state<Requirement | null>(null);
  let defaultType = $state<RequirementType>("FR");
  let deleting = $state<Requirement | null>(null);
  let deleteOpen = $state(false);

  $effect(() => {
    const slug = teamSlug;
    void controller.load(slug);
  });

  function openCreate(type: RequirementType = "FR") {
    editing = null;
    defaultType = type;
    formOpen = true;
  }

  function openEdit(item: Requirement) {
    editing = item;
    defaultType = item.type;
    formOpen = true;
  }

  function openDelete(item: Requirement) {
    deleting = item;
    deleteOpen = true;
  }

  async function handleDeleteConfirmed() {
    if (!deleting) return;
    await controller.remove(teamSlug, deleting.id);
    deleting = null;
    deleteOpen = false;
  }
</script>

<PageHeader
  eyebrow={`Dokumentasi ${teamSlug}`}
  title="Requirements (FR & NFR)"
  description="Kelola kebutuhan fungsional dan non-fungsional proyek serta salin langsung ke Google Docs."
>
  {#snippet actions()}
    <Button variant="outline" class="min-h-11 sm:min-h-9" onclick={() => (docsModalOpen = true)}>
      <FileSpreadsheet class="size-4" strokeWidth={1.75} />
      Google Docs
    </Button>
    <Button variant="secondary" class="min-h-11 sm:min-h-9" onclick={() => (aiModalOpen = true)}>
      <Cpu class="size-4" strokeWidth={1.75} />
      Generate AI
    </Button>
    <Button
      class="min-h-11 sm:min-h-9 bg-accent text-accent-foreground hover:bg-accent/90 font-semibold"
      onclick={() => openCreate("FR")}
    >
      <Plus class="size-4" strokeWidth={1.75} />
      Tambah
    </Button>
  {/snippet}
</PageHeader>

<div class="mb-5 grid grid-cols-3 gap-2 sm:gap-3">
  <div class="rounded-xl border border-border bg-card p-3 sm:p-4">
    <p class="text-[11px] font-medium text-muted-foreground">Functional (FR)</p>
    <p class="mt-1 text-xl font-bold tabular-nums">{controller.frList.length}</p>
  </div>
  <div class="rounded-xl border border-border bg-card p-3 sm:p-4">
    <p class="text-[11px] font-medium text-muted-foreground">Non-Functional</p>
    <p class="mt-1 text-xl font-bold tabular-nums">{controller.nfrList.length}</p>
  </div>
  <div class="rounded-xl border border-border bg-card p-3 sm:p-4">
    <p class="text-[11px] font-medium text-muted-foreground">Prioritas MUST</p>
    <p class="mt-1 text-xl font-bold tabular-nums text-primary">{controller.mustCount}</p>
  </div>
</div>

<DataStateGuard
  loading={controller.loading}
  error={controller.error}
  empty={controller.isEmpty}
  onRetry={() => void controller.load(teamSlug)}
  emptyIcon={FileText}
  emptyTitle="Belum ada requirements"
  emptyDescription="Tambahkan kebutuhan secara manual atau gunakan Generate AI dari daftar isu proyek."
>
  {#snippet emptyAction()}
    <Button variant="secondary" class="min-h-11" onclick={() => (aiModalOpen = true)}>
      <Cpu class="size-4" strokeWidth={1.75} />
      Generate dari Backlog (AI)
    </Button>
    <Button
      class="min-h-11 bg-accent text-accent-foreground hover:bg-accent/90 font-semibold"
      onclick={() => openCreate("FR")}
    >
      <Plus class="size-4" strokeWidth={1.75} />
      Tambah Manual
    </Button>
  {/snippet}

  <div class="space-y-4 lg:hidden">
    <Tabs.Root bind:value={mobileTab}>
      <Tabs.List class="grid w-full grid-cols-2">
        <Tabs.Trigger value="FR" class="min-h-10">
          Functional ({controller.frList.length})
        </Tabs.Trigger>
        <Tabs.Trigger value="NFR" class="min-h-10">
          Non-Functional ({controller.nfrList.length})
        </Tabs.Trigger>
      </Tabs.List>
    </Tabs.Root>

    {#if mobileTab === "FR"}
      <RequirementCardList
        items={controller.frList}
        emptyText="Belum ada Functional Requirement."
        onEdit={openEdit}
        onDelete={openDelete}
      />
    {:else}
      <RequirementCardList
        items={controller.nfrList}
        emptyText="Belum ada Non-Functional Requirement."
        onEdit={openEdit}
        onDelete={openDelete}
      />
    {/if}
  </div>

  <div class="hidden gap-6 lg:grid lg:grid-cols-2">
    <section class="space-y-3">
      <div class="flex items-center justify-between">
        <h2 class="text-sm font-semibold text-foreground">
          Functional Requirements ({controller.frList.length})
        </h2>
        <Button size="sm" variant="ghost" onclick={() => openCreate("FR")}>
          <Plus class="size-3.5" strokeWidth={1.75} />
          Tambah FR
        </Button>
      </div>
      <RequirementCardList
        items={controller.frList}
        emptyText="Belum ada Functional Requirement."
        onEdit={openEdit}
        onDelete={openDelete}
      />
    </section>

    <section class="space-y-3">
      <div class="flex items-center justify-between">
        <h2 class="text-sm font-semibold text-foreground">
          Non-Functional Requirements ({controller.nfrList.length})
        </h2>
        <Button size="sm" variant="ghost" onclick={() => openCreate("NFR")}>
          <Plus class="size-3.5" strokeWidth={1.75} />
          Tambah NFR
        </Button>
      </div>
      <RequirementCardList
        items={controller.nfrList}
        emptyText="Belum ada Non-Functional Requirement."
        onEdit={openEdit}
        onDelete={openDelete}
      />
    </section>
  </div>
</DataStateGuard>

<RequirementFormModal
  bind:open={formOpen}
  {editing}
  {defaultType}
  onSave={(payload, id) => controller.saveManual(teamSlug, payload, id)}
/>

<AiGenerateModal
  {teamSlug}
  issues={controller.issues}
  bind:open={aiModalOpen}
  onSaved={() => controller.load(teamSlug)}
/>

<GoogleDocsUrlModal
  bind:open={docsModalOpen}
  title="Salin Requirements ke Google Docs"
  description="Masukkan atau konfirmasi tautan Google Docs tujuan untuk menyalin seluruh daftar FR dan NFR."
  initialUrl={controller.savedDocsUrl}
  onConfirm={async (url) => {
    const res = await requirementsApi.copyToGoogleDocs(teamSlug, url);
    controller.savedDocsUrl = res.data.googleDocsUrl;
    return { googleDocsUrl: res.data.googleDocsUrl, message: res.message };
  }}
/>

<ResponsiveDialog
  bind:open={deleteOpen}
  title={`Hapus ${deleting?.code ?? "Requirement"}?`}
  description="Item kebutuhan ini akan dihapus permanen dari proyek."
>
  {#snippet footer()}
    <div class="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
      <Button variant="outline" class="min-h-11 sm:min-h-9" onclick={() => (deleteOpen = false)}>
        Batal
      </Button>
      <Button variant="destructive" class="min-h-11 sm:min-h-9" onclick={handleDeleteConfirmed}>
        Hapus
      </Button>
    </div>
  {/snippet}
</ResponsiveDialog>
