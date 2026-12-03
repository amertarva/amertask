<script lang="ts">
  import { AlertCircle, Loader2, Shield, Trash2 } from "@lucide/svelte";
  import { teamsApi } from "$lib/api";
  import { router } from "$lib/router/router.svelte";
  import { teamsState } from "$lib/state/teams.svelte";
  import ResponsiveDialog from "$lib/components/shared/ResponsiveDialog.svelte";
  import * as Alert from "$lib/components/ui/alert/index.js";
  import * as Card from "$lib/components/ui/card/index.js";
  import { Badge } from "$lib/components/ui/badge/index.js";
  import { Button } from "$lib/components/ui/button/index.js";
  import { Input } from "$lib/components/ui/input/index.js";
  import { Label } from "$lib/components/ui/label/index.js";

  interface Props {
    teamSlug: string;
    teamName: string;
    userRole: string;
  }

  let { teamSlug, teamName, userRole }: Props = $props();

  let deleteOpen = $state(false);
  let confirmText = $state("");
  let deleting = $state(false);
  let deleteError = $state<string | null>(null);

  const isOwner = $derived(userRole.toLowerCase() === "owner");
  const canConfirmDelete = $derived(
    confirmText.trim().toUpperCase() === teamSlug.toUpperCase(),
  );

  async function handleDeleteProject() {
    if (!canConfirmDelete) return;
    deleting = true;
    deleteError = null;
    try {
      await teamsApi.remove(teamSlug);
      teamsState.invalidate();
      await teamsState.fetchTeams(true);
      deleteOpen = false;
      router.replace("/home");
    } catch (err) {
      deleteError =
        err instanceof Error ? err.message : "Gagal menghapus proyek.";
    } finally {
      deleting = false;
    }
  }
</script>

<div class="space-y-5">
  <Card.Root>
    <Card.Header>
      <div class="flex items-center gap-2">
        <Shield class="size-4 text-primary" strokeWidth={1.75} />
        <Card.Title>Hak Akses Anda</Card.Title>
      </div>
      <Card.Description>
        Peran menentukan izin untuk mengubah pengaturan proyek, mengelola anggota, dan menghapus proyek.
      </Card.Description>
    </Card.Header>
    <Card.Content class="space-y-2 text-sm">
      <div class="flex items-center justify-between rounded-lg border border-border bg-secondary/40 p-3.5">
        <span class="text-muted-foreground">Peran di {teamName}</span>
        <Badge variant="secondary" class="uppercase">{userRole}</Badge>
      </div>
      <p class="text-xs text-muted-foreground">
        Owner, PM, dan Admin dapat memperbarui informasi dan integrasi proyek. Hanya Owner yang dapat menghapus proyek secara permanen.
      </p>
    </Card.Content>
  </Card.Root>

  {#if isOwner}
    <Card.Root class="border-destructive/40">
      <Card.Header>
        <Card.Title class="text-destructive">Zona Berbahaya</Card.Title>
        <Card.Description>
          Menghapus proyek akan menghilangkan seluruh isu, planning, requirements, dan SRS secara permanen.
        </Card.Description>
      </Card.Header>
      <Card.Content>
        <Button
          variant="destructive"
          class="min-h-11 w-full sm:w-auto"
          onclick={() => {
            confirmText = "";
            deleteError = null;
            deleteOpen = true;
          }}
        >
          <Trash2 class="size-4" strokeWidth={1.75} />
          Hapus Proyek Permanen
        </Button>
      </Card.Content>
    </Card.Root>
  {/if}
</div>

<ResponsiveDialog
  bind:open={deleteOpen}
  title={`Hapus Proyek ${teamName}?`}
  description={`Tindakan ini tidak dapat dibatalkan. Ketik kode slug "${teamSlug}" untuk mengonfirmasi.`}
>
  <div class="space-y-4">
    {#if deleteError}
      <Alert.Root variant="destructive">
        <AlertCircle class="size-4" strokeWidth={1.75} />
        <Alert.Description>{deleteError}</Alert.Description>
      </Alert.Root>
    {/if}

    <div class="space-y-1.5">
      <Label for="confirm-delete-slug">Ketik {teamSlug}</Label>
      <Input
        id="confirm-delete-slug"
        placeholder={teamSlug}
        class="h-11 font-mono uppercase"
        bind:value={confirmText}
      />
    </div>
  </div>

  {#snippet footer()}
    <div class="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
      <Button
        variant="outline"
        class="min-h-11 sm:min-h-9"
        disabled={deleting}
        onclick={() => (deleteOpen = false)}
      >
        Batal
      </Button>
      <Button
        variant="destructive"
        class="min-h-11 sm:min-h-9"
        disabled={!canConfirmDelete || deleting}
        onclick={handleDeleteProject}
      >
        {#if deleting}
          <Loader2 class="size-4 animate-spin" strokeWidth={1.75} />
          Menghapus...
        {:else}
          Hapus Permanen
        {/if}
      </Button>
    </div>
  {/snippet}
</ResponsiveDialog>
