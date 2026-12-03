<script lang="ts">
  import { AlertCircle, CheckCircle2, Loader2, Users } from "@lucide/svelte";
  import { teamsApi } from "$lib/api";
  import { router } from "$lib/router/router.svelte";
  import { authState } from "$lib/state/auth.svelte";
  import { teamsState } from "$lib/state/teams.svelte";
  import type { TeamInvitePreviewResponse } from "$lib/types";
  import { getInitials } from "$lib/utils/constants";
  import * as Alert from "$lib/components/ui/alert/index.js";
  import * as Card from "$lib/components/ui/card/index.js";
  import { Badge } from "$lib/components/ui/badge/index.js";
  import { Button } from "$lib/components/ui/button/index.js";
  import { Skeleton } from "$lib/components/ui/skeleton/index.js";
  import ThemeToggle from "$lib/components/layout/ThemeToggle.svelte";

  interface Props {
    teamSlug: string;
  }

  let { teamSlug }: Props = $props();

  let preview = $state<TeamInvitePreviewResponse | null>(null);
  let loadingPreview = $state(false);
  let actionLoading = $state<"accept" | "reject" | null>(null);
  let errorMessage = $state<string | null>(null);

  const token = $derived(
    router.searchParams.get("token") || router.searchParams.get("invite") || "",
  );

  const currentUrlWithToken = $derived(
    `/join/${encodeURIComponent(teamSlug)}${token ? `?token=${encodeURIComponent(token)}` : ""}`,
  );

  $effect(() => {
    void authState.init();
  });

  $effect(() => {
    if (!authState.isInitialized || !authState.isAuthenticated || !token) return;
    void loadPreview(token);
  });

  async function loadPreview(inviteToken: string) {
    loadingPreview = true;
    errorMessage = null;
    try {
      preview = await teamsApi.previewInvite(inviteToken);
    } catch (err) {
      preview = null;
      errorMessage =
        err instanceof Error
          ? err.message
          : "Undangan tidak valid atau sudah kedaluwarsa.";
    } finally {
      loadingPreview = false;
    }
  }

  async function handleAccept() {
    if (!token) return;
    actionLoading = "accept";
    errorMessage = null;
    try {
      const res = await teamsApi.acceptInvite(token);
      teamsState.invalidate();
      await teamsState.fetchTeams(true);
      router.replace(`/projects/${res.team.slug}`);
    } catch (err) {
      errorMessage =
        err instanceof Error ? err.message : "Gagal menerima undangan tim.";
    } finally {
      actionLoading = null;
    }
  }

  async function handleReject() {
    if (!token) return;
    actionLoading = "reject";
    errorMessage = null;
    try {
      await teamsApi.rejectInvite(token);
      router.replace("/home");
    } catch (err) {
      errorMessage =
        err instanceof Error ? err.message : "Gagal menolak undangan tim.";
    } finally {
      actionLoading = null;
    }
  }

  function formatRole(role: string): string {
    const map: Record<string, string> = {
      owner: "Pemilik",
      pm: "Project Manager",
      admin: "Admin",
      member: "Anggota",
    };
    return map[role.toLowerCase()] ?? role;
  }
</script>

<div class="min-h-[100dvh] w-full bg-background px-4 py-8 text-foreground">
  <div class="mx-auto flex max-w-md items-center justify-between pb-6">
    <div class="flex items-center gap-2 font-semibold">
      <img
        src="/company-logos/amertask.svg"
        alt="Amertask"
        width="28"
        height="28"
        class="size-7 rounded-md"
      />
      <span>Amertask</span>
    </div>
    <ThemeToggle />
  </div>

  <div class="mx-auto max-w-md">
    {#if !token}
      <Alert.Root variant="destructive">
        <AlertCircle class="size-4" strokeWidth={1.75} />
        <Alert.Title>Tautan Undangan Tidak Lengkap</Alert.Title>
        <Alert.Description class="mt-2 space-y-3">
          <p>Token undangan tidak ditemukan pada URL ini. Minta tautan baru dari pengelola proyek.</p>
          <Button variant="outline" class="min-h-11 w-full" onclick={() => router.navigate("/home")}>
            Kembali ke Beranda
          </Button>
        </Alert.Description>
      </Alert.Root>
    {:else if !authState.isInitialized || authState.isLoading}
      <Card.Root>
        <Card.Content class="space-y-4 p-6">
          <Skeleton class="mx-auto size-14 rounded-xl" />
          <Skeleton class="mx-auto h-6 w-2/3" />
          <Skeleton class="h-4 w-full" />
          <Skeleton class="h-11 w-full" />
        </Card.Content>
      </Card.Root>
    {:else if !authState.isAuthenticated}
      <Card.Root>
        <Card.Header class="text-center">
          <div
            class="mx-auto mb-3 flex size-14 items-center justify-center rounded-xl bg-primary/15 text-primary"
          >
            <Users class="size-7" strokeWidth={1.75} />
          </div>
          <Card.Title>Undangan Proyek {teamSlug}</Card.Title>
          <Card.Description>
            Masuk atau buat akun Amertask terlebih dahulu untuk melihat detail dan menerima undangan ini.
          </Card.Description>
        </Card.Header>
        <Card.Content class="flex flex-col gap-3">
          <Button
            class="min-h-11 w-full"
            onclick={() =>
              router.navigate(`/auth/login?redirect=${encodeURIComponent(currentUrlWithToken)}`)}
          >
            Masuk untuk Melanjutkan
          </Button>
          <Button
            variant="outline"
            class="min-h-11 w-full"
            onclick={() =>
              router.navigate(
                `/auth/register?redirect=${encodeURIComponent(currentUrlWithToken)}`,
              )}
          >
            Buat Akun Baru
          </Button>
        </Card.Content>
      </Card.Root>
    {:else if loadingPreview}
      <Card.Root>
        <Card.Content class="space-y-4 p-6">
          <Skeleton class="mx-auto size-14 rounded-xl" />
          <Skeleton class="mx-auto h-6 w-1/2" />
          <Skeleton class="h-4 w-full" />
          <Skeleton class="h-11 w-full" />
        </Card.Content>
      </Card.Root>
    {:else if errorMessage && !preview}
      <Alert.Root variant="destructive">
        <AlertCircle class="size-4" strokeWidth={1.75} />
        <Alert.Title>Undangan Tidak Dapat Diproses</Alert.Title>
        <Alert.Description class="mt-2 space-y-3">
          <p>{errorMessage}</p>
          <Button variant="outline" class="min-h-11 w-full" onclick={() => router.navigate("/home")}>
            Kembali ke Beranda
          </Button>
        </Alert.Description>
      </Alert.Root>
    {:else if preview}
      <Card.Root>
        <Card.Header class="text-center">
          <div
            class="mx-auto mb-3 flex size-14 items-center justify-center rounded-xl bg-primary/15 text-lg font-bold text-primary"
          >
            {getInitials(preview.team.name)}
          </div>
          <Card.Title class="text-xl">{preview.team.name}</Card.Title>
          <Card.Description>
            Anda diundang bergabung ke workspace <span class="font-mono">{preview.team.slug}</span>
          </Card.Description>
        </Card.Header>

        <Card.Content class="space-y-5">
          <div class="rounded-lg border border-border bg-secondary/40 p-4 text-sm space-y-2">
            <div class="flex items-center justify-between gap-2">
              <span class="text-muted-foreground">Peran yang diberikan</span>
              <Badge variant="secondary">{formatRole(preview.role)}</Badge>
            </div>
            {#if preview.expiresAt}
              <div class="flex items-center justify-between gap-2">
                <span class="text-muted-foreground">Berlaku hingga</span>
                <span class="font-medium">
                  {new Date(preview.expiresAt).toLocaleDateString("id-ID", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </span>
              </div>
            {/if}
          </div>

          {#if errorMessage}
            <Alert.Root variant="destructive">
              <AlertCircle class="size-4" strokeWidth={1.75} />
              <Alert.Description>{errorMessage}</Alert.Description>
            </Alert.Root>
          {/if}

          {#if preview.alreadyMember}
            <div class="rounded-lg border border-primary/30 bg-primary/10 p-3.5 text-sm text-foreground flex items-center gap-2.5">
              <CheckCircle2 class="size-4 shrink-0 text-primary" strokeWidth={1.75} />
              <span>Anda sudah terdaftar sebagai anggota proyek ini ({formatRole(preview.existingRole ?? preview.role)}).</span>
            </div>
            <Button
              class="min-h-11 w-full"
              onclick={() => router.replace(`/projects/${preview?.team.slug}`)}
            >
              Buka Proyek
            </Button>
          {:else}
            <div class="flex flex-col-reverse gap-2.5 sm:flex-row">
              <Button
                variant="outline"
                class="min-h-11 flex-1"
                disabled={actionLoading !== null}
                onclick={handleReject}
              >
                {#if actionLoading === "reject"}
                  <Loader2 class="size-4 animate-spin" strokeWidth={1.75} />
                  Menolak...
                {:else}
                  Tolak
                {/if}
              </Button>
              <Button
                class="min-h-11 flex-1 bg-accent text-accent-foreground hover:bg-accent/90 font-semibold"
                disabled={actionLoading !== null}
                onclick={handleAccept}
              >
                {#if actionLoading === "accept"}
                  <Loader2 class="size-4 animate-spin" strokeWidth={1.75} />
                  Bergabung...
                {:else}
                  Terima Undangan
                {/if}
              </Button>
            </div>
          {/if}
        </Card.Content>
      </Card.Root>
    {/if}
  </div>
</div>
