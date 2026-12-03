<script lang="ts">
  import { AlertCircle, CheckCircle2, Loader2 } from "@lucide/svelte";
  import { authState } from "$lib/state/auth.svelte";
  import { getInitials } from "$lib/utils/constants";
  import * as Alert from "$lib/components/ui/alert/index.js";
  import * as Avatar from "$lib/components/ui/avatar/index.js";
  import * as Card from "$lib/components/ui/card/index.js";
  import { Button } from "$lib/components/ui/button/index.js";
  import { Input } from "$lib/components/ui/input/index.js";
  import { Label } from "$lib/components/ui/label/index.js";

  let name = $state(authState.user?.name ?? "");
  let avatar = $state(authState.user?.avatar ?? "");
  let saving = $state(false);
  let success = $state<string | null>(null);
  let error = $state<string | null>(null);

  $effect(() => {
    if (authState.user) {
      name = authState.user.name;
      avatar = authState.user.avatar ?? "";
    }
  });

  async function handleSubmit(event: SubmitEvent) {
    event.preventDefault();
    success = null;
    error = null;
    if (!name.trim()) {
      error = "Nama lengkap tidak boleh kosong.";
      return;
    }
    saving = true;
    try {
      await authState.updateProfile({
        name: name.trim(),
        avatar: avatar.trim() || undefined,
      });
      success = "Profil berhasil diperbarui.";
    } catch (err) {
      error = err instanceof Error ? err.message : "Gagal menyimpan perubahan profil.";
    } finally {
      saving = false;
    }
  }
</script>

<Card.Root>
  <Card.Header>
    <Card.Title>Informasi Profil</Card.Title>
    <Card.Description>
      Nama dan avatar ini tampil di daftar anggota proyek dan penugasan isu.
    </Card.Description>
  </Card.Header>
  <Card.Content>
    <form class="space-y-5" onsubmit={handleSubmit}>
      <div class="flex items-center gap-4">
        <Avatar.Root class="size-14">
          {#if avatar}
            <Avatar.Image src={avatar} alt={name} />
          {/if}
          <Avatar.Fallback class="bg-primary/15 text-primary text-base font-bold">
            {getInitials(name || authState.user?.name || "U")}
          </Avatar.Fallback>
        </Avatar.Root>
        <div class="min-w-0">
          <p class="truncate font-medium text-foreground">{authState.user?.name}</p>
          <p class="truncate text-sm text-muted-foreground">{authState.user?.email}</p>
        </div>
      </div>

      {#if success}
        <Alert.Root>
          <CheckCircle2 class="size-4 text-primary" strokeWidth={1.75} />
          <Alert.Description>{success}</Alert.Description>
        </Alert.Root>
      {/if}

      {#if error}
        <Alert.Root variant="destructive">
          <AlertCircle class="size-4" strokeWidth={1.75} />
          <Alert.Description>{error}</Alert.Description>
        </Alert.Root>
      {/if}

      <div class="space-y-1.5">
        <Label for="settings-name">Nama Lengkap</Label>
        <Input id="settings-name" class="h-11" bind:value={name} required />
      </div>

      <div class="space-y-1.5">
        <Label for="settings-avatar">URL Avatar (Opsional)</Label>
        <Input id="settings-avatar" type="url" placeholder="https://..." class="h-11" bind:value={avatar} />
      </div>

      <Button type="submit" class="min-h-11" disabled={saving}>
        {#if saving}
          <Loader2 class="size-4 animate-spin" strokeWidth={1.75} />
          Menyimpan...
        {:else}
          Simpan Perubahan
        {/if}
      </Button>
    </form>
  </Card.Content>
</Card.Root>
