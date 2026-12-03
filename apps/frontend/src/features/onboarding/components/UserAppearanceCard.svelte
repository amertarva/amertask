<script lang="ts">
  import { Monitor, Moon, Sun } from "@lucide/svelte";
  import {
    themeState,
    type ColorPreference,
    type VisualTheme,
  } from "$lib/state/theme.svelte";
  import * as Card from "$lib/components/ui/card/index.js";

  const colorOptions: Array<{
    value: ColorPreference;
    label: string;
    desc: string;
    icon: typeof Sun;
  }> = [
    {
      value: "light",
      label: "Terang (Amerta Paper)",
      desc: "Latar kertas terang dengan kontras tinggi untuk membaca nyaman di siang hari.",
      icon: Sun,
    },
    {
      value: "dark",
      label: "Gelap (Amerta Night)",
      desc: "Latar arang lembut untuk mengurangi silau pada ruangan minim cahaya.",
      icon: Moon,
    },
    {
      value: "system",
      label: "Ikuti Sistem",
      desc: "Menyesuaikan otomatis dengan preferensi tema perangkat Anda.",
      icon: Monitor,
    },
  ];

  const visualOptions: Array<{
    value: VisualTheme;
    label: string;
    desc: string;
    swatch: string;
  }> = [
    {
      value: "default",
      label: "Default Amerta",
      desc: "Aksen hutan sage yang tenang dan seimbang.",
      swatch: "bg-swatch-default",
    },
    {
      value: "school",
      label: "Sekolah / Akademik",
      desc: "Nuansa hijau-biru segar untuk proyek studi dan tugas.",
      swatch: "bg-swatch-school",
    },
    {
      value: "work",
      label: "Kantor / Kerja",
      desc: "Nuansa slate-emerald profesional untuk tim produksi.",
      swatch: "bg-swatch-work",
    },
  ];
</script>

<Card.Root>
  <Card.Header>
    <Card.Title>Mode Warna</Card.Title>
    <Card.Description>
      Pilih tema terang atau gelap yang paling nyaman untuk mata Anda.
    </Card.Description>
  </Card.Header>
  <Card.Content class="grid gap-3">
    {#each colorOptions as opt (opt.value)}
      {@const Icon = opt.icon}
      {@const selected = themeState.colorPreference === opt.value}
      <button
        type="button"
        onclick={() => themeState.setColorPreference(opt.value)}
        class={`flex min-h-16 items-start gap-3.5 rounded-xl border p-4 text-left transition-colors ${
          selected
            ? "border-primary bg-primary/10"
            : "border-border bg-background hover:bg-secondary/50"
        }`}
      >
        <div
          class={`mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg ${
            selected ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"
          }`}
        >
          <Icon class="size-4" strokeWidth={1.75} />
        </div>
        <div class="min-w-0">
          <p class="text-sm font-semibold text-foreground">{opt.label}</p>
          <p class="mt-0.5 text-xs text-muted-foreground">{opt.desc}</p>
        </div>
      </button>
    {/each}
  </Card.Content>
</Card.Root>

<Card.Root>
  <Card.Header>
    <Card.Title>Nuansa Visual</Card.Title>
    <Card.Description>
      Sesuaikan aksen ruang kerja berdasarkan konteks tim Anda.
    </Card.Description>
  </Card.Header>
  <Card.Content class="grid gap-3 sm:grid-cols-3">
    {#each visualOptions as opt (opt.value)}
      {@const selected = themeState.visualTheme === opt.value}
      <button
        type="button"
        onclick={() => themeState.setVisualTheme(opt.value)}
        class={`flex flex-col gap-2 rounded-xl border p-4 text-left transition-colors ${
          selected
            ? "border-primary bg-primary/10"
            : "border-border bg-background hover:bg-secondary/50"
        }`}
      >
        <span class={`h-2.5 w-10 rounded-full ${opt.swatch}`}></span>
        <p class="text-sm font-semibold text-foreground">{opt.label}</p>
        <p class="text-xs text-muted-foreground">{opt.desc}</p>
      </button>
    {/each}
  </Card.Content>
</Card.Root>
