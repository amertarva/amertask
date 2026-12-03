<script lang="ts">
  import { router } from "$lib/router/router.svelte";
  import { APP_ROUTES } from "$lib/router/routes";
  import AuthGate from "$lib/components/layout/AuthGate.svelte";
  import HomeShell from "$lib/components/layout/HomeShell.svelte";
  import ProjectShell from "$lib/components/layout/ProjectShell.svelte";
  import { Button } from "$lib/components/ui/button/index.js";
  import { Skeleton } from "$lib/components/ui/skeleton/index.js";
  import * as Tooltip from "$lib/components/ui/tooltip/index.js";

  import LandingPage from "@/features/landing/LandingPage.svelte";
  import LoginPage from "@/features/auth/LoginPage.svelte";
  import RegisterPage from "@/features/auth/RegisterPage.svelte";
  import JoinTeamPage from "@/features/join/JoinTeamPage.svelte";
  import OnboardingHomePage from "@/features/onboarding/OnboardingHomePage.svelte";
  import NewProjectPage from "@/features/onboarding/NewProjectPage.svelte";
  import UserSettingsPage from "@/features/onboarding/UserSettingsPage.svelte";
  import InboxPage from "@/features/inbox/InboxPage.svelte";
  import OverviewPage from "@/features/overview/OverviewPage.svelte";
  import BacklogPage from "@/features/backlog/BacklogPage.svelte";
  import TriagePage from "@/features/triage/TriagePage.svelte";
  import PlanningPage from "@/features/planning/PlanningPage.svelte";
  import ExecutionPage from "@/features/execution/ExecutionPage.svelte";
  import IssuesPage from "@/features/issues/IssuesPage.svelte";
  import RequirementsPage from "@/features/requirements/RequirementsPage.svelte";
  import SrsPage from "@/features/srs/SrsPage.svelte";
  import TeamDirectoryPage from "@/features/team/TeamDirectoryPage.svelte";
  import MemberDetailPage from "@/features/team/MemberDetailPage.svelte";
  import ProjectSettingsPage from "@/features/settings/ProjectSettingsPage.svelte";

  const matched = $derived(router.match(APP_ROUTES));
</script>

<Tooltip.Provider delayDuration={120}>
{#if !matched}
  <div class="flex min-h-screen flex-col items-center justify-center bg-background px-4 text-center">
    <p class="text-sm font-semibold text-primary">404</p>
    <h1 class="mt-2 text-2xl font-bold text-foreground">Halaman tidak ditemukan</h1>
    <p class="mt-2 max-w-md text-sm text-muted-foreground">
      Alamat yang Anda buka tidak tersedia di Amertask.
    </p>
    <Button class="mt-6 min-h-11" onclick={() => router.navigate("/home")}>
      Kembali ke Beranda
    </Button>
  </div>
{:else if matched.pattern === "/"}
  <LandingPage />
{:else if matched.pattern === "/auth/login"}
  <LoginPage />
{:else if matched.pattern === "/auth/register"}
  <RegisterPage />
{:else if matched.pattern === "/join/:teamSlug"}
  <JoinTeamPage teamSlug={matched.params.teamSlug} />
{:else if matched.pattern === "/home"}
  <AuthGate>
    <HomeShell>
      <OnboardingHomePage />
    </HomeShell>
  </AuthGate>
{:else if matched.pattern === "/home/new-project"}
  <AuthGate>
    <HomeShell>
      <NewProjectPage />
    </HomeShell>
  </AuthGate>
{:else if matched.pattern === "/home/settings"}
  <AuthGate>
    <HomeShell>
      <UserSettingsPage />
    </HomeShell>
  </AuthGate>
{:else if matched.pattern === "/projects/inbox"}
  <AuthGate>
    <HomeShell>
      <InboxPage />
    </HomeShell>
  </AuthGate>
{:else if matched.params.teamSlug}
  {@const teamSlug = matched.params.teamSlug}
  <AuthGate>
    <ProjectShell {teamSlug}>
      {#if matched.pattern === "/projects/:teamSlug"}
        <OverviewPage {teamSlug} />
      {:else if matched.pattern === "/projects/:teamSlug/backlog"}
        <BacklogPage {teamSlug} />
      {:else if matched.pattern === "/projects/:teamSlug/triage"}
        <TriagePage {teamSlug} />
      {:else if matched.pattern === "/projects/:teamSlug/planning"}
        <PlanningPage {teamSlug} />
      {:else if matched.pattern === "/projects/:teamSlug/execution"}
        <ExecutionPage {teamSlug} />
      {:else if matched.pattern === "/projects/:teamSlug/issues"}
        <IssuesPage {teamSlug} />
      {:else if matched.pattern === "/projects/:teamSlug/graph" || matched.pattern === "/projects/:teamSlug/gantt"}
        {@const initialTab = matched.pattern.endsWith("/gantt") ? "gantt" : "graph"}
        {#await import("@/features/graph/GraphPage.svelte")}
          <div class="space-y-4">
            <Skeleton class="h-10 w-56" />
            <Skeleton class="h-[420px] w-full rounded-xl" />
          </div>
        {:then mod}
          {@const GraphPage = mod.default}
          <GraphPage {teamSlug} {initialTab} />
        {/await}
      {:else if matched.pattern === "/projects/:teamSlug/requirements"}
        <RequirementsPage {teamSlug} />
      {:else if matched.pattern === "/projects/:teamSlug/srs"}
        <SrsPage {teamSlug} />
      {:else if matched.pattern === "/projects/:teamSlug/analytics"}
        {#await import("@/features/analytics/AnalyticsPage.svelte")}
          <div class="space-y-4">
            <Skeleton class="h-10 w-56" />
            <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <Skeleton class="h-24 rounded-xl" />
              <Skeleton class="h-24 rounded-xl" />
              <Skeleton class="h-24 rounded-xl" />
              <Skeleton class="h-24 rounded-xl" />
            </div>
          </div>
        {:then mod}
          {@const AnalyticsPage = mod.default}
          <AnalyticsPage {teamSlug} />
        {/await}
      {:else if matched.pattern === "/projects/:teamSlug/team"}
        <TeamDirectoryPage {teamSlug} />
      {:else if matched.pattern === "/projects/:teamSlug/team/:memberId"}
        <MemberDetailPage {teamSlug} memberId={matched.params.memberId} />
      {:else if matched.pattern === "/projects/:teamSlug/settings"}
        <ProjectSettingsPage {teamSlug} />
      {/if}
    </ProjectShell>
  </AuthGate>
{/if}
</Tooltip.Provider>
