<script lang="ts">
  import { AlertCircle, Check, Copy, Link2, Loader2 } from "@lucide/svelte";
  import { teamsApi } from "$lib/api";
  import type { TeamInviteLinkResponse, TeamInviteRole } from "$lib/types";
  import ResponsiveDialog from "$lib/components/shared/ResponsiveDialog.svelte";
  import * as Alert from "$lib/components/ui/alert/index.js";
  import { Button } from "$lib/components/ui/button/index.js";
  import { Input } from "$lib/components/ui/input/index.js";
  import { Label } from "$lib/components/ui/label/index.js";

  interface Props {
    teamSlug: string;
    open?: boolean;
  }

  let { teamSlug, open = $bindable(false) }: Props = $props();

  let role = $state<TeamInviteRole>("member");
  let expiresInHours = $state(72);
  let generating = $state(false);
  let error = $state<string | null>(null);
  let result = $state<TeamInviteLinkResponse | null>(null);
  let copied = $state(false);

  const shareUrl = $derived.by(() => {
    if (!result) return "";
    if (typeof window === "undefined") return result.inviteUrl;
    return `${window.location.origin}/join/${encodeURIComponent(result.team.slug)}?token=${encodeURIComponent(result.inviteToken)}`;
  });

  async function handleGenerate() {
    generating = true;
    error = null;
    copied = false;
    try {
      result = await teamsApi.createInvite(teamSlug, {
        role,
        expiresInHours,
      });
    } catch (err) {
      error =
        err instanceof Error ? err.message : "Gagal membuat tautan undangan.";
    } finally {
      generating = false;
    }
  }

  async function handleCopy() {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      copied = true;
      setTimeout(() => (copied = false), 2500);
    } catch {
      error = "Gagal menyalin ke clipboard. Salin secara manual dari kolom tautan.";
    }
  }

  function handleOpenChange(next: boolean) {
    open = next;
    if (!next) {
      error = null;
      copied = false;
    }
  }
</script>

<ResponsiveDialog
  {open}
  onOpenChange={handleOpenChange}
  title="Undang Anggota ke Proyek"
  description="Buat tautan undangan dengan peran dan masa berlaku tertentu."
>
  <div class="space-y-4">
    {#if error}
      <Alert.Root variant="destructive">
        <AlertCircle class="size-4" strokeWidth={1.75} />
        <Alert.Description>{error}</Alert.Description>
      </Alert.Root>
    {/if}

    <div class="grid gap-4 sm:grid-cols-2">
      <div class="space-y-1.5">
        <Label for="invite-role">Peran Anggota</Label>
        <select
          id="invite-role"
          bind:value={role}
          class="flex h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <option value="member">Member (Pelaksana)</option>
          <option value="pm">Project Manager (PM)</option>
          <option value="admin">Admin Proyek</option>
        </select>
      </div>

      <div class="space-y-1.5">
        <Label for="invite-expiry">Masa Berlaku</Label>
        <select
          id="invite-expiry"
          bind:value={expiresInHours}
          class="flex h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <option value={24}>24 Jam</option>
          <option value={72}>3 Hari (72 Jam)</option>
          <option value={168}>7 Hari (168 Jam)</option>
        </select>
      </div>
    </div>

    <Button
      type="button"
      class="min-h-11 w-full"
      disabled={generating}
      onclick={handleGenerate}
    >
      {#if generating}
        <Loader2 class="size-4 animate-spin" strokeWidth={1.75} />
        Membuat Tautan...
      {:else}
        <Link2 class="size-4" strokeWidth={1.75} />
        Buat Tautan Undangan
      {/if}
    </Button>

    {#if result}
      <div class="space-y-2 rounded-lg border border-border bg-secondary/40 p-3.5">
        <Label for="invite-url">Tautan Undangan Siap Dibagikan</Label>
        <div class="flex flex-col gap-2 sm:flex-row">
          <Input
            id="invite-url"
            readonly
            value={shareUrl}
            class="h-11 font-mono text-xs"
          />
          <Button
            type="button"
            variant="secondary"
            class="min-h-11 shrink-0"
            onclick={handleCopy}
          >
            {#if copied}
              <Check class="size-4 text-primary" strokeWidth={1.75} />
              Tersalin
            {:else}
              <Copy class="size-4" strokeWidth={1.75} />
              Salin Tautan
            {/if}
          </Button>
        </div>
        <p class="text-xs text-muted-foreground">
          Berlaku hingga {new Date(result.expiresAt).toLocaleString("id-ID")}.
        </p>
      </div>
    {/if}
  </div>
</ResponsiveDialog>
