<script lang="ts">
  import { ArrowRight } from "@lucide/svelte";
  import Link from "$lib/router/Link.svelte";
  import { router } from "$lib/router/router.svelte";
  import { authState } from "$lib/state/auth.svelte";
  import { Badge } from "$lib/components/ui/badge/index.js";
  import { Button } from "$lib/components/ui/button/index.js";
  import LandingNavbar from "./components/LandingNavbar.svelte";
  import LandingHeroPreview from "./components/LandingHeroPreview.svelte";
  import LandingWorkflowSection from "./components/LandingWorkflowSection.svelte";
  import LandingFeaturesSection from "./components/LandingFeaturesSection.svelte";

  $effect(() => {
    void authState.init();
  });

  const primaryCtaHref = $derived(authState.isAuthenticated ? "/home" : "/auth/register");
  const primaryCtaLabel = $derived(
    authState.isAuthenticated ? "Buka Workspace" : "Mulai Buat Proyek",
  );
</script>

<div class="min-h-screen w-full bg-background text-foreground">
  <LandingNavbar />

  <main>
    <section class="mx-auto max-w-6xl px-4 pt-12 pb-16 md:px-8 md:pt-20 md:pb-24">
      <div class="grid gap-10 lg:grid-cols-12 lg:items-center">
        <div class="space-y-6 lg:col-span-6">
          <Badge variant="secondary" class="px-3 py-1 text-xs font-medium">
            Workspace Proyek & Dokumentasi Terstruktur
          </Badge>
          <h1
            class="text-3xl font-bold tracking-tight text-foreground sm:text-4xl lg:text-[42px] lg:leading-[1.15]"
          >
            Kelola backlog, jadwal Gantt, dan dokumen SRS dalam satu alur kerja.
          </h1>
          <p class="max-w-xl text-base leading-relaxed text-muted-foreground">
            Amertask membantu tim IT, proyek konstruksi, dan kelompok tugas akademik
            merencanakan pekerjaan, memetakan dependensi tugas, hingga mengekspor
            dokumentasi langsung ke Google Docs.
          </p>

          <div class="flex flex-col gap-3 sm:flex-row sm:items-center">
            <Button
              size="lg"
              class="min-h-11 w-full sm:w-auto bg-accent text-accent-foreground hover:bg-accent/90 font-semibold"
              onclick={() => router.navigate(primaryCtaHref)}
            >
              {primaryCtaLabel}
              <ArrowRight class="size-4" strokeWidth={1.75} />
            </Button>
            <Button
              size="lg"
              variant="outline"
              class="min-h-11 w-full sm:w-auto"
              onclick={() => {
                document.getElementById("alur-kerja")?.scrollIntoView({ behavior: "smooth" });
              }}
            >
              Lihat Alur Kerja
            </Button>
          </div>
        </div>

        <div class="lg:col-span-6">
          <LandingHeroPreview />
        </div>
      </div>

      <div class="mt-14 border-t border-border pt-8">
        <p class="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Didukung dan digunakan bersama mitra pengembangan
        </p>
        <div class="mt-4 flex flex-wrap items-center gap-8">
          <img
            src="/partnership/freelinkd.svg"
            alt="Freelinkd"
            height="32"
            loading="lazy"
            class="h-8 w-auto opacity-85 dark:invert"
          />
          <img
            src="/partnership/smkn31jkt.svg"
            alt="SMKN 31 Jakarta"
            height="36"
            loading="lazy"
            class="h-9 w-auto opacity-90"
          />
        </div>
      </div>
    </section>

    <LandingWorkflowSection {primaryCtaHref} />
    <LandingFeaturesSection />
  </main>

  <footer class="border-t border-border bg-card/50">
    <div
      class="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between md:px-8"
    >
      <div class="flex items-center gap-2.5">
        <img src="/company-logos/amertask.svg" alt="Amertask" width="24" height="24" class="size-6 rounded" />
        <span class="text-sm font-semibold">Amertask</span>
        <span class="text-xs text-muted-foreground">© {new Date().getFullYear()} Amertask</span>
      </div>
      <div class="flex flex-wrap items-center gap-5 text-sm text-muted-foreground">
        <a href="#alur-kerja" class="hover:text-foreground transition-colors">Alur Kerja</a>
        <a href="#fitur" class="hover:text-foreground transition-colors">Fitur</a>
        <Link href="/auth/login" class="hover:text-foreground transition-colors">Masuk</Link>
        <Link href="/auth/register" class="hover:text-foreground transition-colors">Daftar</Link>
      </div>
    </div>
  </footer>
</div>
