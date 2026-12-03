<script lang="ts">
  import type { Snippet } from "svelte";
  import { router } from "$lib/router/router.svelte";
  import { authState } from "$lib/state/auth.svelte";
  import { teamsState } from "$lib/state/teams.svelte";
  import { inboxState } from "$lib/state/inbox.svelte";
  import { getProjectMobileTabs, getProjectNavGroups } from "./project-nav";
  import ProjectDesktopSidebar from "./ProjectDesktopSidebar.svelte";
  import ProjectMobileNav from "./ProjectMobileNav.svelte";

  interface Props {
    teamSlug: string;
    children?: Snippet;
  }

  let { teamSlug, children }: Props = $props();

  $effect(() => {
    if (authState.isAuthenticated) {
      void teamsState.fetchTeams();
      void inboxState.fetch();
    }
  });

  const currentTeam = $derived(teamsState.getTeamBySlug(teamSlug));
  const teamLabel = $derived(currentTeam?.name ?? teamSlug);
  const navGroups = $derived(getProjectNavGroups(teamSlug));
  const mobileTabs = $derived(getProjectMobileTabs(teamSlug));

  const activeSectionLabel = $derived.by(() => {
    for (const group of navGroups) {
      for (const item of group.items) {
        if (router.isActive(item.href, item.exact ?? false)) {
          return item.label;
        }
      }
    }
    return "Workspace";
  });

  async function handleLogout() {
    await authState.logout();
    teamsState.reset();
    inboxState.reset();
    router.replace("/auth/login");
  }
</script>

<ProjectDesktopSidebar
  {teamSlug}
  {teamLabel}
  {navGroups}
  {activeSectionLabel}
  onLogout={handleLogout}
>
  {@render children?.()}
</ProjectDesktopSidebar>

<ProjectMobileNav
  {teamLabel}
  {navGroups}
  {mobileTabs}
  onLogout={handleLogout}
>
  {@render children?.()}
</ProjectMobileNav>
