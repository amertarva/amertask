<script lang="ts">
  import { Menu } from "@lucide/svelte";
  import Link from "$lib/router/Link.svelte";
  import { router } from "$lib/router/router.svelte";
  import { authState } from "$lib/state/auth.svelte";
  import { Button } from "$lib/components/ui/button/index.js";
  import * as Sheet from "$lib/components/ui/sheet/index.js";
  import ThemeToggle from "$lib/components/layout/ThemeToggle.svelte";

  let mobileMenuOpen = $state(false);

  function goTo(href: string) {
    mobileMenuOpen = false;
    router.navigate(href);
  }
</script>

<header class="sticky top-0 z-40 h-16 border-b border-border bg-background/95 backdrop-blur-sm">
  <div class="mx-auto flex h-full max-w-6xl items-center justify-between px-4 md:px-8">
    <Link href="/" class="flex items-center gap-2.5 font-semibold tracking-tight">
      <img
        src="/company-logos/amertask.svg"
        alt="Logo Amertask"
        width="32"
        height="32"
        class="size-8 rounded-md"
      />
      <span class="text-base font-bold">Amertask</span>
    </Link>

    <nav aria-label="Navigasi landing" class="hidden items-center gap-6 md:flex">
      <a
        href="#alur-kerja"
        class="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
      >
        Alur Kerja
      </a>
      <a
        href="#fitur"
        class="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
      >
        Fitur
      </a>
      <ThemeToggle />
      {#if authState.isAuthenticated}
        <Button class="min-h-10" onclick={() => router.navigate("/home")}>
          Masuk ke Beranda
        </Button>
      {:else}
        <Button variant="ghost" class="min-h-10" onclick={() => router.navigate("/auth/login")}>
          Masuk
        </Button>
        <Button
          class="min-h-10 bg-accent text-accent-foreground hover:bg-accent/90 font-semibold"
          onclick={() => router.navigate("/auth/register")}
        >
          Buat Workspace
        </Button>
      {/if}
    </nav>

    <div class="flex items-center gap-1 md:hidden">
      <ThemeToggle />
      <Sheet.Root bind:open={mobileMenuOpen}>
        <Sheet.Trigger>
          {#snippet child({ props })}
            <Button
              {...props}
              variant="ghost"
              size="icon"
              class="min-h-11 min-w-11"
              aria-label="Buka menu navigasi"
            >
              <Menu class="size-5" strokeWidth={1.75} />
            </Button>
          {/snippet}
        </Sheet.Trigger>
        <Sheet.Content side="right" class="w-72">
          <Sheet.Header class="text-left">
            <Sheet.Title>Navigasi</Sheet.Title>
            <Sheet.Description>Akses bagian halaman atau masuk ke akun Anda.</Sheet.Description>
          </Sheet.Header>
          <div class="mt-6 flex flex-col gap-2 px-4">
            <a
              href="#alur-kerja"
              onclick={() => (mobileMenuOpen = false)}
              class="flex min-h-11 items-center rounded-lg px-3 text-sm font-medium hover:bg-secondary"
            >
              Alur Kerja
            </a>
            <a
              href="#fitur"
              onclick={() => (mobileMenuOpen = false)}
              class="flex min-h-11 items-center rounded-lg px-3 text-sm font-medium hover:bg-secondary"
            >
              Fitur Utama
            </a>
            <div class="my-2 border-t border-border"></div>
            {#if authState.isAuthenticated}
              <Button class="min-h-11 w-full" onclick={() => goTo("/home")}>
                Buka Workspace
              </Button>
            {:else}
              <Button variant="outline" class="min-h-11 w-full" onclick={() => goTo("/auth/login")}>
                Masuk
              </Button>
              <Button
                class="min-h-11 w-full bg-accent text-accent-foreground hover:bg-accent/90 font-semibold"
                onclick={() => goTo("/auth/register")}
              >
                Buat Workspace
              </Button>
            {/if}
          </div>
        </Sheet.Content>
      </Sheet.Root>
    </div>
  </div>
</header>
