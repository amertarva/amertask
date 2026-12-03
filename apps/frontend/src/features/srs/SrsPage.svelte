<script lang="ts">
  import {
    AlertCircle,
    CheckCircle2,
    Cpu,
    FileSpreadsheet,
    Loader2,
    Save,
  } from "@lucide/svelte";
  import { srsApi } from "$lib/api";
  import PageHeader from "$lib/components/shared/PageHeader.svelte";
  import DataStateGuard from "$lib/components/shared/DataStateGuard.svelte";
  import GoogleDocsUrlModal from "$lib/components/shared/GoogleDocsUrlModal.svelte";
  import * as Alert from "$lib/components/ui/alert/index.js";
  import * as Card from "$lib/components/ui/card/index.js";
  import { Badge } from "$lib/components/ui/badge/index.js";
  import { Button } from "$lib/components/ui/button/index.js";
  import { Textarea } from "$lib/components/ui/textarea/index.js";
  import { ALL_SRS_KEYS, SRS_GROUPS, type SrsGroupId } from "./utils/srs-sections";
  import { SrsController } from "./logic/srs.svelte";
  import SrsJsonFieldEditor from "./components/SrsJsonFieldEditor.svelte";
  import SrsSidebarNav from "./components/SrsSidebarNav.svelte";
  import SrsRequirementsAppendix from "./components/SrsRequirementsAppendix.svelte";

  interface Props {
    teamSlug: string;
  }

  let { teamSlug }: Props = $props();

  const controller = new SrsController();
  let activeGroup = $state<SrsGroupId>("intro");
  let docsModalOpen = $state(false);

  $effect(() => {
    const slug = teamSlug;
    void controller.load(slug);
  });

  const currentGroup = $derived(
    SRS_GROUPS.find((g) => g.id === activeGroup) ?? null,
  );
</script>

<PageHeader
  eyebrow={`SRS IEEE 830 ${teamSlug}`}
  title="Dokumen SRS"
  description="Susun spesifikasi perangkat lunak terstruktur dengan bantuan AI per bagian dan ekspor ke Google Docs."
>
  {#snippet actions()}
    <Badge variant="secondary" class="h-9 px-3 text-xs tabular-nums">
      v{controller.version} · {controller.filledCount}/{ALL_SRS_KEYS.length} terisi
    </Badge>
    <Button variant="outline" class="min-h-11 sm:min-h-9" onclick={() => (docsModalOpen = true)}>
      <FileSpreadsheet class="size-4" strokeWidth={1.75} />
      Google Docs
    </Button>
    <Button
      class="min-h-11 sm:min-h-9 bg-accent text-accent-foreground hover:bg-accent/90 font-semibold"
      disabled={controller.saving || !controller.isDirty}
      onclick={() => void controller.save(teamSlug)}
    >
      {#if controller.saving}
        <Loader2 class="size-4 animate-spin" strokeWidth={1.75} />
        Menyimpan...
      {:else}
        <Save class="size-4" strokeWidth={1.75} />
        Simpan SRS
      {/if}
    </Button>
  {/snippet}
</PageHeader>

{#if controller.feedback}
  <Alert.Root
    variant={controller.feedback.type === "error" ? "destructive" : "default"}
    class="mb-5"
  >
    {#if controller.feedback.type === "error"}
      <AlertCircle class="size-4" strokeWidth={1.75} />
    {:else}
      <CheckCircle2 class="size-4 text-primary" strokeWidth={1.75} />
    {/if}
    <Alert.Description>{controller.feedback.message}</Alert.Description>
  </Alert.Root>
{/if}

<DataStateGuard
  loading={controller.loading}
  error={controller.error}
  empty={false}
  onRetry={() => void controller.load(teamSlug)}
>
  <SrsSidebarNav {controller} bind:activeGroup mode="mobile" />

  <div class="lg:flex lg:items-start lg:gap-8">
    <SrsSidebarNav {controller} bind:activeGroup mode="desktop" />

    <div class="min-w-0 flex-1 max-w-3xl space-y-5">
      {#if currentGroup}
        {#each currentGroup.fields as field (field.key)}
          <Card.Root>
            <Card.Header class="pb-3">
              <div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <Card.Title class="text-base">{field.label}</Card.Title>
                  <Card.Description class="mt-0.5 text-xs">{field.hint}</Card.Description>
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  class="min-h-10 sm:min-h-8 shrink-0"
                  disabled={Boolean(controller.generatingKeys[field.key])}
                  onclick={() => void controller.generateSection(teamSlug, field.key)}
                >
                  {#if controller.generatingKeys[field.key]}
                    <Loader2 class="size-3.5 animate-spin" strokeWidth={1.75} />
                    Menyusun...
                  {:else}
                    <Cpu class="size-3.5" strokeWidth={1.75} />
                    Isi dengan AI
                  {/if}
                </Button>
              </div>
            </Card.Header>
            <Card.Content>
              {#if field.kind === "glossary"}
                <SrsJsonFieldEditor
                  items={controller.glossary.map((g) => ({ first: g.term, second: g.definition }))}
                  firstPlaceholder="Istilah (mis. CPM)"
                  secondPlaceholder="Definisi singkat..."
                  addLabel="Tambah Istilah"
                  onUpdate={(rows) => {
                    controller.glossary = rows.map((r) => ({ term: r.first, definition: r.second }));
                    controller.isDirty = true;
                  }}
                />
              {:else if field.kind === "users"}
                <SrsJsonFieldEditor
                  items={controller.userCharacteristics.map((u) => ({ first: u.role, second: u.description }))}
                  firstPlaceholder="Peran (mis. Project Manager)"
                  secondPlaceholder="Karakteristik & tanggung jawab..."
                  addLabel="Tambah Peran Pengguna"
                  onUpdate={(rows) => {
                    controller.userCharacteristics = rows.map((r) => ({ role: r.first, description: r.second }));
                    controller.isDirty = true;
                  }}
                />
              {:else}
                <Textarea
                  rows={5}
                  placeholder={`Tulis ${field.label.toLowerCase()} di sini...`}
                  value={controller.textFields[field.key] ?? ""}
                  oninput={(e) =>
                    controller.setTextField(field.key, (e.currentTarget as HTMLTextAreaElement).value)}
                />
              {/if}
            </Card.Content>
          </Card.Root>
        {/each}
      {:else}
        <SrsRequirementsAppendix frList={controller.frList} nfrList={controller.nfrList} />
      {/if}

      {#if controller.isDirty}
        <div
          class="sticky bottom-16 z-20 -mx-4 border-t border-border bg-background/95 px-4 py-3 backdrop-blur-sm lg:hidden"
        >
          <Button
            type="button"
            class="min-h-11 w-full bg-accent text-accent-foreground hover:bg-accent/90 font-semibold"
            disabled={controller.saving}
            onclick={() => void controller.save(teamSlug)}
          >
            {#if controller.saving}
              <Loader2 class="size-4 animate-spin" strokeWidth={1.75} />
              Menyimpan SRS...
            {:else}
              <Save class="size-4" strokeWidth={1.75} />
              Simpan Perubahan SRS
            {/if}
          </Button>
        </div>
      {/if}
    </div>
  </div>
</DataStateGuard>

<GoogleDocsUrlModal
  bind:open={docsModalOpen}
  title="Salin Dokumen SRS ke Google Docs"
  description="Salin seluruh bagian SRS dan lampiran FR/NFR ke Google Docs proyek."
  initialUrl={controller.docsUrl}
  onConfirm={async (url) => {
    const res = await srsApi.copyToGoogleDocs(teamSlug, url);
    controller.docsUrl = res.data.googleDocsUrl;
    return { googleDocsUrl: res.data.googleDocsUrl, message: res.message };
  }}
/>
