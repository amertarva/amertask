<script lang="ts">
  import { BookOpen, Building2, Code2 } from "@lucide/svelte";
  import type { TeamType } from "$lib/types";
  import { Input } from "$lib/components/ui/input/index.js";
  import { Label } from "$lib/components/ui/label/index.js";
  import { Textarea } from "$lib/components/ui/textarea/index.js";
  import type { NewProjectWizard } from "../logic/new-project.svelte";

  interface Props {
    wizard: NewProjectWizard;
  }

  let { wizard }: Props = $props();

  const typeOptions: Array<{
    value: TeamType;
    title: string;
    subtitle: string;
    icon: typeof Code2;
  }> = [
    {
      value: "it",
      title: "Proyek IT / Software",
      subtitle: "Pengembangan aplikasi, backlog fitur, requirements FR/NFR, dan dokumen SRS.",
      icon: Code2,
    },
    {
      value: "konstruksi",
      title: "Proyek Konstruksi",
      subtitle: "Koordinasi jadwal kerja lapangan, lintasan kritis, dan pelaporan progres.",
      icon: Building2,
    },
    {
      value: "tugas",
      title: "Tugas / Akademik",
      subtitle: "Pembagian tugas kelompok kuliah, tenggat terukur, dan dokumentasi terstruktur.",
      icon: BookOpen,
    },
  ];
</script>

{#if wizard.step === 1}
  <div class="space-y-5">
    <div class="space-y-2.5">
      <Label>Jenis Proyek</Label>
      <div class="grid gap-3">
        {#each typeOptions as opt (opt.value)}
          {@const Icon = opt.icon}
          <button
            type="button"
            onclick={() => (wizard.projectType = opt.value)}
            class={`flex min-h-16 items-start gap-3.5 rounded-xl border p-4 text-left transition-colors ${
              wizard.projectType === opt.value
                ? "border-primary bg-primary/10"
                : "border-border bg-background hover:bg-secondary/50"
            }`}
          >
            <div
              class={`mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg ${
                wizard.projectType === opt.value
                  ? "bg-primary text-primary-foreground"
                  : "bg-secondary text-muted-foreground"
              }`}
            >
              <Icon class="size-4" strokeWidth={1.75} />
            </div>
            <div class="min-w-0">
              <p class="text-sm font-semibold text-foreground">{opt.title}</p>
              <p class="mt-0.5 text-xs text-muted-foreground">{opt.subtitle}</p>
            </div>
          </button>
        {/each}
      </div>
    </div>

    <div class="grid gap-4 sm:grid-cols-3">
      <div class="space-y-1.5 sm:col-span-2">
        <Label for="proj-name">Nama Proyek</Label>
        <Input
          id="proj-name"
          placeholder="Contoh: Sistem Manajemen Gudang"
          class="h-11"
          value={wizard.name}
          oninput={(e) => wizard.setName((e.currentTarget as HTMLInputElement).value)}
          required
        />
      </div>
      <div class="space-y-1.5">
        <Label for="proj-slug">Kode Slug</Label>
        <Input
          id="proj-slug"
          placeholder="SMG"
          class="h-11 font-mono uppercase"
          value={wizard.slug}
          oninput={(e) => wizard.setSlug((e.currentTarget as HTMLInputElement).value)}
          required
        />
      </div>
    </div>

    <div class="space-y-1.5">
      <Label for="proj-desc">Deskripsi Singkat (Opsional)</Label>
      <Textarea
        id="proj-desc"
        rows={3}
        placeholder="Jelaskan tujuan utama dan ruang lingkup proyek..."
        bind:value={wizard.description}
      />
    </div>
  </div>
{:else if wizard.step === 2}
  <div class="space-y-4">
    <div class="grid gap-4 sm:grid-cols-2">
      <div class="space-y-1.5">
        <Label for="proj-company">Perusahaan / Instansi (Opsional)</Label>
        <Input id="proj-company" placeholder="Contoh: PT Amerta Teknologi" class="h-11" bind:value={wizard.company} />
      </div>
      <div class="space-y-1.5">
        <Label for="proj-area">Area Kerja / Divisi (Opsional)</Label>
        <Input id="proj-area" placeholder="Contoh: Engineering / Jakarta" class="h-11" bind:value={wizard.workArea} />
      </div>
    </div>

    <div class="grid gap-4 sm:grid-cols-2">
      <div class="space-y-1.5">
        <Label for="proj-start">Tanggal Mulai (Opsional)</Label>
        <Input id="proj-start" type="date" class="h-11" bind:value={wizard.startDate} />
      </div>
      <div class="space-y-1.5">
        <Label for="proj-end">Target Selesai (Opsional)</Label>
        <Input id="proj-end" type="date" class="h-11" bind:value={wizard.endDate} />
      </div>
    </div>
  </div>
{:else}
  <div class="space-y-5">
    <div class="space-y-1.5">
      <Label for="proj-docs">URL Google Docs (Opsional)</Label>
      <Input
        id="proj-docs"
        type="url"
        placeholder="https://docs.google.com/document/d/..."
        class="h-11"
        bind:value={wizard.googleDocsUrl}
      />
    </div>

    <div class="space-y-1.5">
      <Label for="proj-github">URL Repository GitHub (Opsional)</Label>
      <Input
        id="proj-github"
        type="url"
        placeholder="https://github.com/org/repo"
        class="h-11"
        bind:value={wizard.githubRepo}
      />
    </div>

    <div class="rounded-xl border border-border bg-secondary/40 p-4 space-y-2 text-sm">
      <p class="font-semibold text-foreground">Ringkasan Proyek</p>
      <div class="grid gap-1.5 text-xs sm:grid-cols-2">
        <p class="text-muted-foreground">Nama: <span class="font-medium text-foreground">{wizard.name}</span></p>
        <p class="text-muted-foreground">Slug: <span class="font-mono font-medium text-foreground">{wizard.slug}</span></p>
        <p class="text-muted-foreground">Jenis: <span class="font-medium uppercase text-foreground">{wizard.projectType}</span></p>
        {#if wizard.startDate || wizard.endDate}
          <p class="text-muted-foreground">
            Jadwal: <span class="font-medium text-foreground">{wizard.startDate || "-"} s.d. {wizard.endDate || "-"}</span>
          </p>
        {/if}
      </div>
    </div>
  </div>
{/if}
