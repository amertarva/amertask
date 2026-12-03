<script lang="ts">
  import type { Snippet } from "svelte";
  import { ChevronDown, Home, Inbox, LogOut, Menu, Settings } from "@lucide/svelte";
  import Link from "$lib/router/Link.svelte";
  import { router } from "$lib/router/router.svelte";
  import { teamsState } from "$lib/state/teams.svelte";
  import { inboxState } from "$lib/state/inbox.svelte";
  import * as Drawer from "$lib/components/ui/drawer/index.js";
  import * as DropdownMenu from "$lib/components/ui/dropdown-menu/index.js";
  import { Button } from "$lib/components/ui/button/index.js";
  import { Separator } from "$lib/components/ui/separator/index.js";
  import ThemeToggle from "./ThemeToggle.svelte";
  import type { ProjectNavGroup, ProjectNavItem } from "./project-nav";

  interface Props {
    teamLabel: string;
    navGroups: ProjectNavGroup[];
    mobileTabs: ProjectNavItem[];
    onLogout: () => void;
    children?: Snippet;
  }

  let { teamLabel, navGroups, mobileTabs, onLogout, children }: Props = $props();
  let moreDrawerOpen = $state(false);

  function navigateAndCloseDrawer(href: string) {
    moreDrawerOpen = false;
    router.navigate(href);
  }
</script>

<div class="flex min-h-screen w-full flex-col bg-background md:hidden">
  <header
    class="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-background/95 px-3 backdrop-blur-sm"
  >
    <DropdownMenu.Root>
      <DropdownMenu.Trigger>
        {#snippet child({ props })}
          <button
            {...props}
            type="button"
            class="flex min-h-11 max-w-[65vw] items-center gap-2 rounded-lg px-2 text-left hover:bg-secondary transition-colors"
          >
            <img
              src="/company-logos/amertask.svg"
              alt="Amertask"
              class="size-6 shrink-0 rounded-md"
            />
            <span class="truncate text-sm font-semibold">{teamLabel}</span>
            <ChevronDown class="size-4 shrink-0 text-muted-foreground" strokeWidth={1.75} />
          </button>
        {/snippet}
      </DropdownMenu.Trigger>
      <DropdownMenu.Content align="start" class="w-60">
        <DropdownMenu.Label>Pindah Proyek</DropdownMenu.Label>
        <DropdownMenu.Separator />
        {#each teamsState.teams as team (team.id)}
          <DropdownMenu.Item onclick={() => router.navigate(`/projects/${team.slug}`)}>
            <span class="truncate flex-1">{team.name}</span>
            <span class="ml-2 font-mono text-xs text-muted-foreground">{team.slug}</span>
          </DropdownMenu.Item>
        {/each}
        <DropdownMenu.Separator />
        <DropdownMenu.Item onclick={() => router.navigate("/home")}>
          <Home class="mr-2 size-4" strokeWidth={1.75} />
          Semua Proyek
        </DropdownMenu.Item>
      </DropdownMenu.Content>
    </DropdownMenu.Root>

    <div class="flex items-center gap-0.5">
      <Link
        href="/projects/inbox"
        aria-label="Inbox"
        class="relative flex min-h-11 min-w-11 items-center justify-center rounded-md text-foreground hover:bg-secondary"
      >
        <Inbox class="size-4" strokeWidth={1.75} />
        {#if inboxState.unreadCount > 0}
          <span
            class="absolute top-2 right-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-destructive-foreground"
          >
            {inboxState.unreadCount > 9 ? "9+" : inboxState.unreadCount}
          </span>
        {/if}
      </Link>
      <ThemeToggle />
    </div>
  </header>

  <main class="w-full flex-1 px-4 pt-4 pb-24">
    {@render children?.()}
  </main>

  <nav
    aria-label="Navigasi proyek"
    class="fixed inset-x-0 bottom-0 z-40 grid h-16 grid-cols-5 border-t border-border bg-card/95 backdrop-blur-sm"
  >
    {#each mobileTabs as tab (tab.href)}
      {@const active = router.isActive(tab.href, tab.exact ?? false)}
      {@const Icon = tab.icon}
      <Link
        href={tab.href}
        class={`flex min-h-11 flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
          active ? "text-primary" : "text-muted-foreground"
        }`}
      >
        <Icon class="size-5" strokeWidth={1.75} />
        <span>{tab.label}</span>
      </Link>
    {/each}
    <button
      type="button"
      class={`flex min-h-11 flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
        moreDrawerOpen ? "text-primary" : "text-muted-foreground"
      }`}
      onclick={() => (moreDrawerOpen = true)}
    >
      <Menu class="size-5" strokeWidth={1.75} />
      <span>Lainnya</span>
    </button>
  </nav>

  <Drawer.Root bind:open={moreDrawerOpen}>
    <Drawer.Content class="max-h-[85vh]">
      <Drawer.Header class="text-left">
        <Drawer.Title>Menu Proyek {teamLabel}</Drawer.Title>
        <Drawer.Description>
          Akses seluruh modul workspace, dokumentasi, dan pengaturan proyek.
        </Drawer.Description>
      </Drawer.Header>
      <div class="overflow-y-auto px-4 pb-6 space-y-5">
        {#each navGroups as group (group.title)}
          <div class="space-y-1.5">
            <p class="px-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {group.title}
            </p>
            <div class="grid grid-cols-2 gap-2">
              {#each group.items as item (item.href)}
                {@const active = router.isActive(item.href, item.exact ?? false)}
                {@const Icon = item.icon}
                <button
                  type="button"
                  onclick={() => navigateAndCloseDrawer(item.href)}
                  class={`flex min-h-11 items-center gap-2.5 rounded-lg border px-3 py-2.5 text-left text-sm font-medium transition-colors ${
                    active
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border bg-card text-foreground hover:bg-secondary"
                  }`}
                >
                  <Icon class="size-4 shrink-0" strokeWidth={1.75} />
                  <span class="truncate">{item.label}</span>
                </button>
              {/each}
            </div>
          </div>
        {/each}

        <Separator />

        <div class="flex flex-wrap gap-2">
          <Button
            variant="outline"
            class="min-h-11 flex-1"
            onclick={() => navigateAndCloseDrawer("/home")}
          >
            <Home class="size-4" strokeWidth={1.75} />
            Beranda
          </Button>
          <Button
            variant="outline"
            class="min-h-11 flex-1"
            onclick={() => navigateAndCloseDrawer("/home/settings")}
          >
            <Settings class="size-4" strokeWidth={1.75} />
            Akun
          </Button>
          <Button
            variant="destructive"
            class="min-h-11 w-full"
            onclick={() => {
              moreDrawerOpen = false;
              onLogout();
            }}
          >
            <LogOut class="size-4" strokeWidth={1.75} />
            Keluar
          </Button>
        </div>
      </div>
    </Drawer.Content>
  </Drawer.Root>
</div>
