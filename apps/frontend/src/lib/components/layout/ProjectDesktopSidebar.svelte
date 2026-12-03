<script lang="ts">
  import type { Snippet } from "svelte";
  import { ChevronDown, FolderPlus, Home, Inbox, LogOut } from "@lucide/svelte";
  import Link from "$lib/router/Link.svelte";
  import { router } from "$lib/router/router.svelte";
  import { authState } from "$lib/state/auth.svelte";
  import { teamsState } from "$lib/state/teams.svelte";
  import { inboxState } from "$lib/state/inbox.svelte";
  import { getInitials } from "$lib/utils/constants";
  import * as Avatar from "$lib/components/ui/avatar/index.js";
  import * as DropdownMenu from "$lib/components/ui/dropdown-menu/index.js";
  import * as Sidebar from "$lib/components/ui/sidebar/index.js";
  import { Badge } from "$lib/components/ui/badge/index.js";
  import { Button } from "$lib/components/ui/button/index.js";
  import { Separator } from "$lib/components/ui/separator/index.js";
  import ThemeToggle from "./ThemeToggle.svelte";
  import type { ProjectNavGroup } from "./project-nav";

  interface Props {
    teamSlug: string;
    teamLabel: string;
    navGroups: ProjectNavGroup[];
    activeSectionLabel: string;
    onLogout: () => void;
    children?: Snippet;
  }

  let {
    teamSlug,
    teamLabel,
    navGroups,
    activeSectionLabel,
    onLogout,
    children,
  }: Props = $props();
</script>

<div class="hidden min-h-screen w-full md:flex">
  <Sidebar.Provider>
    <Sidebar.Root collapsible="icon">
      <Sidebar.Header class="border-b border-sidebar-border">
        <DropdownMenu.Root>
          <DropdownMenu.Trigger>
            {#snippet child({ props })}
              <button
                {...props}
                type="button"
                class="flex w-full items-center gap-2 rounded-lg p-2 text-left hover:bg-sidebar-accent transition-colors"
              >
                <img
                  src="/company-logos/amertask.svg"
                  alt="Amertask"
                  class="size-7 shrink-0 rounded-md"
                />
                <div class="min-w-0 flex-1 group-data-[collapsible=icon]:hidden">
                  <p class="truncate text-sm font-semibold">{teamLabel}</p>
                  <p class="truncate font-mono text-[11px] text-muted-foreground">
                    {teamSlug}
                  </p>
                </div>
                <ChevronDown
                  class="size-4 shrink-0 text-muted-foreground group-data-[collapsible=icon]:hidden"
                  strokeWidth={1.75}
                />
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
            <DropdownMenu.Item onclick={() => router.navigate("/home/new-project")}>
              <FolderPlus class="mr-2 size-4" strokeWidth={1.75} />
              Buat Proyek Baru
            </DropdownMenu.Item>
            <DropdownMenu.Item onclick={() => router.navigate("/home")}>
              <Home class="mr-2 size-4" strokeWidth={1.75} />
              Semua Proyek (Beranda)
            </DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Root>
      </Sidebar.Header>

      <Sidebar.Content>
        {#each navGroups as group (group.title)}
          <Sidebar.Group>
            <Sidebar.GroupLabel>{group.title}</Sidebar.GroupLabel>
            <Sidebar.GroupContent>
              <Sidebar.Menu>
                {#each group.items as item (item.href)}
                  {@const active = router.isActive(item.href, item.exact ?? false)}
                  {@const Icon = item.icon}
                  <Sidebar.MenuItem>
                    <Sidebar.MenuButton isActive={active} tooltipContent={item.label}>
                      {#snippet child({ props })}
                        <Link href={item.href} {...props}>
                          <Icon class="size-4" strokeWidth={1.75} />
                          <span>{item.label}</span>
                        </Link>
                      {/snippet}
                    </Sidebar.MenuButton>
                  </Sidebar.MenuItem>
                {/each}
              </Sidebar.Menu>
            </Sidebar.GroupContent>
          </Sidebar.Group>
        {/each}
      </Sidebar.Content>

      <Sidebar.Footer class="border-t border-sidebar-border">
        <Sidebar.Menu>
          <Sidebar.MenuItem>
            <Sidebar.MenuButton tooltipContent="Inbox">
              {#snippet child({ props })}
                <Link href="/projects/inbox" {...props}>
                  <Inbox class="size-4" strokeWidth={1.75} />
                  <span>Inbox</span>
                  {#if inboxState.unreadCount > 0}
                    <Badge variant="secondary" class="ml-auto h-5 px-1.5 text-[11px]">
                      {inboxState.unreadCount}
                    </Badge>
                  {/if}
                </Link>
              {/snippet}
            </Sidebar.MenuButton>
          </Sidebar.MenuItem>
          <Sidebar.MenuItem>
            <Sidebar.MenuButton tooltipContent="Beranda">
              {#snippet child({ props })}
                <Link href="/home" {...props}>
                  <Home class="size-4" strokeWidth={1.75} />
                  <span>Kembali ke Beranda</span>
                </Link>
              {/snippet}
            </Sidebar.MenuButton>
          </Sidebar.MenuItem>
        </Sidebar.Menu>

        <div class="flex items-center gap-2 px-2 py-1.5 group-data-[collapsible=icon]:justify-center">
          <Avatar.Root class="size-7 shrink-0">
            {#if authState.user?.avatar}
              <Avatar.Image src={authState.user.avatar} alt={authState.user.name} />
            {/if}
            <Avatar.Fallback class="bg-primary/15 text-primary text-[11px] font-semibold">
              {getInitials(authState.user?.name ?? "U")}
            </Avatar.Fallback>
          </Avatar.Root>
          <div class="min-w-0 flex-1 group-data-[collapsible=icon]:hidden">
            <p class="truncate text-xs font-medium">{authState.user?.name ?? "Pengguna"}</p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            class="size-7 shrink-0 text-muted-foreground hover:text-destructive group-data-[collapsible=icon]:hidden"
            aria-label="Keluar"
            title="Keluar"
            onclick={onLogout}
          >
            <LogOut class="size-3.5" strokeWidth={1.75} />
          </Button>
        </div>
      </Sidebar.Footer>
    </Sidebar.Root>

    <Sidebar.Inset class="min-w-0 flex-1 bg-background">
      <header
        class="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-border bg-background/95 px-6 backdrop-blur-sm"
      >
        <div class="flex min-w-0 items-center gap-2 text-sm">
          <Sidebar.Trigger />
          <Separator orientation="vertical" class="h-4" />
          <nav aria-label="Breadcrumb" class="flex min-w-0 items-center gap-1.5 text-muted-foreground">
            <Link href="/home" class="hover:text-foreground transition-colors">Beranda</Link>
            <span>/</span>
            <Link href={`/projects/${teamSlug}`} class="truncate hover:text-foreground transition-colors">
              {teamLabel}
            </Link>
            <span>/</span>
            <span class="truncate font-medium text-foreground">{activeSectionLabel}</span>
          </nav>
        </div>
        <div class="flex items-center gap-1">
          <Link
            href="/projects/inbox"
            class="relative inline-flex size-9 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
            aria-label="Buka Inbox"
          >
            <Inbox class="size-4" strokeWidth={1.75} />
            {#if inboxState.unreadCount > 0}
              <span class="absolute top-1 right-1 size-2 rounded-full bg-destructive"></span>
            {/if}
          </Link>
          <ThemeToggle />
        </div>
      </header>

      <main class="mx-auto w-full max-w-6xl px-6 py-6 lg:px-8">
        {@render children?.()}
      </main>
    </Sidebar.Inset>
  </Sidebar.Provider>
</div>
