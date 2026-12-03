<script lang="ts">
  import type { Snippet } from "svelte";
  import {
    FolderKanban,
    FolderPlus,
    Home,
    Inbox,
    LogOut,
    Settings,
  } from "@lucide/svelte";
  import Link from "$lib/router/Link.svelte";
  import { router } from "$lib/router/router.svelte";
  import { authState } from "$lib/state/auth.svelte";
  import { teamsState } from "$lib/state/teams.svelte";
  import { inboxState } from "$lib/state/inbox.svelte";
  import { getInitials } from "$lib/utils/constants";
  import * as Avatar from "$lib/components/ui/avatar/index.js";
  import * as DropdownMenu from "$lib/components/ui/dropdown-menu/index.js";
  import { Badge } from "$lib/components/ui/badge/index.js";
  import { Button } from "$lib/components/ui/button/index.js";
  import { Separator } from "$lib/components/ui/separator/index.js";
  import ThemeToggle from "./ThemeToggle.svelte";

  interface Props {
    children?: Snippet;
  }

  let { children }: Props = $props();

  $effect(() => {
    if (authState.isAuthenticated) {
      void teamsState.fetchTeams();
      void inboxState.fetch();
    }
  });

  const navItems = [
    { href: "/home", label: "Beranda", icon: Home, exact: true },
    { href: "/home/new-project", label: "Proyek Baru", icon: FolderPlus, exact: true },
    { href: "/projects/inbox", label: "Inbox", icon: Inbox, exact: true, badge: true },
    { href: "/home/settings", label: "Pengaturan", icon: Settings, exact: true },
  ];

  async function handleLogout() {
    await authState.logout();
    teamsState.reset();
    inboxState.reset();
    router.replace("/auth/login");
  }
</script>

<div class="min-h-screen w-full bg-background text-foreground md:flex">
  <aside
    class="hidden md:flex md:w-64 md:shrink-0 md:flex-col md:border-r md:border-sidebar-border md:bg-sidebar md:text-sidebar-foreground"
  >
    <div class="flex h-14 items-center justify-between border-b border-sidebar-border px-4">
      <Link href="/home" class="flex items-center gap-2.5 font-semibold tracking-tight">
        <img
          src="/company-logos/amertask.svg"
          alt="Amertask"
          class="size-7 rounded-md"
        />
        <span class="text-base">Amertask</span>
      </Link>
      <ThemeToggle />
    </div>

    <nav class="flex-1 overflow-y-auto p-3 space-y-6" aria-label="Navigasi utama">
      <div class="space-y-1">
        {#each navItems as item (item.href)}
          {@const active = router.isActive(item.href, item.exact)}
          {@const Icon = item.icon}
          <Link
            href={item.href}
            class={`flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
              active
                ? "bg-sidebar-accent text-sidebar-accent-foreground"
                : "text-sidebar-foreground/80 hover:bg-sidebar-accent/70 hover:text-sidebar-accent-foreground"
            }`}
          >
            <span class="flex items-center gap-2.5">
              <Icon class="size-4" strokeWidth={1.75} />
              <span>{item.label}</span>
            </span>
            {#if item.badge && inboxState.unreadCount > 0}
              <Badge variant="secondary" class="h-5 px-1.5 text-[11px]">
                {inboxState.unreadCount}
              </Badge>
            {/if}
          </Link>
        {/each}
      </div>

      {#if teamsState.teams.length > 0}
        <div class="space-y-1.5">
          <p class="px-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Proyek Aktif
          </p>
          <div class="space-y-0.5">
            {#each teamsState.teams.slice(0, 8) as team (team.id)}
              <Link
                href={`/projects/${team.slug}`}
                class="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-sidebar-foreground/85 hover:bg-sidebar-accent/70 hover:text-sidebar-accent-foreground transition-colors"
              >
                <FolderKanban class="size-4 shrink-0 text-primary" strokeWidth={1.75} />
                <span class="truncate">{team.name}</span>
                <span class="ml-auto shrink-0 font-mono text-[11px] text-muted-foreground">
                  {team.slug}
                </span>
              </Link>
            {/each}
          </div>
        </div>
      {/if}
    </nav>

    <div class="border-t border-sidebar-border p-3">
      <div class="flex items-center gap-2.5 rounded-lg px-2 py-1.5">
        <Avatar.Root class="size-8">
          {#if authState.user?.avatar}
            <Avatar.Image src={authState.user.avatar} alt={authState.user.name} />
          {/if}
          <Avatar.Fallback class="bg-primary/15 text-primary text-xs font-semibold">
            {getInitials(authState.user?.name ?? "U")}
          </Avatar.Fallback>
        </Avatar.Root>
        <div class="min-w-0 flex-1">
          <p class="truncate text-sm font-medium">{authState.user?.name ?? "Pengguna"}</p>
          <p class="truncate text-xs text-muted-foreground">{authState.user?.email ?? ""}</p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          class="size-8 shrink-0 text-muted-foreground hover:text-destructive"
          aria-label="Keluar"
          title="Keluar"
          onclick={handleLogout}
        >
          <LogOut class="size-4" strokeWidth={1.75} />
        </Button>
      </div>
    </div>
  </aside>

  <div class="flex min-w-0 flex-1 flex-col">
    <header
      class="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-background/95 px-4 backdrop-blur-sm md:hidden"
    >
      <Link href="/home" class="flex items-center gap-2 font-semibold">
        <img
          src="/company-logos/amertask.svg"
          alt="Amertask"
          class="size-7 rounded-md"
        />
        <span class="text-base">Amertask</span>
      </Link>

      <div class="flex items-center gap-1">
        <ThemeToggle />
        <DropdownMenu.Root>
          <DropdownMenu.Trigger>
            {#snippet child({ props })}
              <button
                {...props}
                type="button"
                aria-label="Menu akun"
                class="flex min-h-11 min-w-11 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Avatar.Root class="size-8">
                  {#if authState.user?.avatar}
                    <Avatar.Image src={authState.user.avatar} alt={authState.user.name} />
                  {/if}
                  <Avatar.Fallback class="bg-primary/15 text-primary text-xs font-semibold">
                    {getInitials(authState.user?.name ?? "U")}
                  </Avatar.Fallback>
                </Avatar.Root>
              </button>
            {/snippet}
          </DropdownMenu.Trigger>
          <DropdownMenu.Content align="end" class="w-52">
            <DropdownMenu.Label class="font-normal">
              <div class="flex flex-col space-y-0.5">
                <p class="truncate text-sm font-medium">{authState.user?.name}</p>
                <p class="truncate text-xs text-muted-foreground">{authState.user?.email}</p>
              </div>
            </DropdownMenu.Label>
            <DropdownMenu.Separator />
            <DropdownMenu.Item onclick={() => router.navigate("/home/settings")}>
              <Settings class="mr-2 size-4" strokeWidth={1.75} />
              Pengaturan Akun
            </DropdownMenu.Item>
            <DropdownMenu.Separator />
            <DropdownMenu.Item class="text-destructive" onclick={handleLogout}>
              <LogOut class="mr-2 size-4" strokeWidth={1.75} />
              Keluar
            </DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Root>
      </div>
    </header>

    <main class="mx-auto w-full max-w-6xl flex-1 px-4 pt-5 pb-24 md:px-8 md:py-8">
      {@render children?.()}
    </main>

    <nav
      aria-label="Navigasi bawah"
      class="fixed inset-x-0 bottom-0 z-40 grid h-16 grid-cols-4 border-t border-border bg-card/95 backdrop-blur-sm md:hidden"
    >
      {#each navItems as item (item.href)}
        {@const active = router.isActive(item.href, item.exact)}
        {@const Icon = item.icon}
        <Link
          href={item.href}
          class={`relative flex min-h-11 flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
            active ? "text-primary" : "text-muted-foreground"
          }`}
        >
          <span class="relative">
            <Icon class="size-5" strokeWidth={1.75} />
            {#if item.badge && inboxState.unreadCount > 0}
              <span
                class="absolute -top-1.5 -right-2.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-destructive-foreground"
              >
                {inboxState.unreadCount > 9 ? "9+" : inboxState.unreadCount}
              </span>
            {/if}
          </span>
          <span>{item.label}</span>
        </Link>
      {/each}
    </nav>
  </div>
</div>
