<script lang="ts">
  import {
    Link2,
    LogOut,
    Palette,
    Shield,
    User as UserIcon,
  } from "@lucide/svelte";
  import { router } from "$lib/router/router.svelte";
  import { authState } from "$lib/state/auth.svelte";
  import { teamsState } from "$lib/state/teams.svelte";
  import { inboxState } from "$lib/state/inbox.svelte";
  import PageHeader from "$lib/components/shared/PageHeader.svelte";
  import * as Card from "$lib/components/ui/card/index.js";
  import * as Tabs from "$lib/components/ui/tabs/index.js";
  import { Button } from "$lib/components/ui/button/index.js";
  import UserProfileCard from "./components/UserProfileCard.svelte";
  import UserAppearanceCard from "./components/UserAppearanceCard.svelte";
  import UserIntegrationsCard from "./components/UserIntegrationsCard.svelte";

  type SettingsTab = "profile" | "integrations" | "appearance" | "session";

  const initialQuery =
    typeof window !== "undefined"
      ? new URLSearchParams(window.location.search)
      : new URLSearchParams();

  let activeTab = $state<SettingsTab>(
    initialQuery.get("tab") === "integrations" ? "integrations" : "profile",
  );
  const connectedBanner = $state<string | null>(initialQuery.get("connected"));
  const oauthErrorBanner = $state<string | null>(
    initialQuery.get("oauth_error"),
  );

  async function handleLogout() {
    await authState.logout();
    teamsState.reset();
    inboxState.reset();
    router.replace("/auth/login");
  }
</script>

<PageHeader
  eyebrow="Preferensi"
  title="Pengaturan Akun"
  description="Atur informasi profil, koneksi GitHub dan Discord, tampilan warna, serta sesi masuk Anda."
/>

<div class="md:hidden">
  <Tabs.Root bind:value={activeTab}>
    <Tabs.List class="grid w-full grid-cols-4">
      <Tabs.Trigger value="profile" class="min-h-10 text-xs">Profil</Tabs.Trigger>
      <Tabs.Trigger value="integrations" class="min-h-10 text-xs">Integrasi</Tabs.Trigger>
      <Tabs.Trigger value="appearance" class="min-h-10 text-xs">Tema</Tabs.Trigger>
      <Tabs.Trigger value="session" class="min-h-10 text-xs">Akun</Tabs.Trigger>
    </Tabs.List>
  </Tabs.Root>
</div>

<div class="mt-5 md:mt-0 md:flex md:items-start md:gap-8">
  <nav aria-label="Menu pengaturan" class="hidden w-52 shrink-0 space-y-1 md:block">
    <button
      type="button"
      onclick={() => (activeTab = "profile")}
      class={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors ${
        activeTab === "profile"
          ? "bg-secondary text-foreground"
          : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
      }`}
    >
      <UserIcon class="size-4" strokeWidth={1.75} />
      Profil
    </button>
    <button
      type="button"
      onclick={() => (activeTab = "integrations")}
      class={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors ${
        activeTab === "integrations"
          ? "bg-secondary text-foreground"
          : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
      }`}
    >
      <Link2 class="size-4" strokeWidth={1.75} />
      GitHub & Discord
    </button>
    <button
      type="button"
      onclick={() => (activeTab = "appearance")}
      class={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors ${
        activeTab === "appearance"
          ? "bg-secondary text-foreground"
          : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
      }`}
    >
      <Palette class="size-4" strokeWidth={1.75} />
      Tampilan & Tema
    </button>
    <button
      type="button"
      onclick={() => (activeTab = "session")}
      class={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors ${
        activeTab === "session"
          ? "bg-secondary text-foreground"
          : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
      }`}
    >
      <Shield class="size-4" strokeWidth={1.75} />
      Sesi & Keamanan
    </button>
  </nav>

  <div class="min-w-0 flex-1 max-w-2xl space-y-6">
    {#if activeTab === "profile"}
      <UserProfileCard />
    {:else if activeTab === "integrations"}
      <UserIntegrationsCard {connectedBanner} {oauthErrorBanner} />
    {:else if activeTab === "appearance"}
      <UserAppearanceCard />
    {:else}
      <Card.Root>
        <Card.Header>
          <Card.Title>Sesi Masuk</Card.Title>
          <Card.Description>
            Keluar dari perangkat ini akan menghapus token akses yang tersimpan secara lokal.
          </Card.Description>
        </Card.Header>
        <Card.Content class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div class="text-sm">
            <p class="font-medium text-foreground">Masuk sebagai {authState.user?.email}</p>
            <p class="text-xs text-muted-foreground">Token disimpan aman di browser ini.</p>
          </div>
          <Button variant="destructive" class="min-h-11 shrink-0" onclick={handleLogout}>
            <LogOut class="size-4" strokeWidth={1.75} />
            Keluar dari Akun
          </Button>
        </Card.Content>
      </Card.Root>
    {/if}
  </div>
</div>
