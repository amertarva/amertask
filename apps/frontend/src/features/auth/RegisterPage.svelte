<script lang="ts">
  import { AlertCircle, ArrowLeft, Eye, EyeOff, Loader2 } from "@lucide/svelte";
  import Link from "$lib/router/Link.svelte";
  import { router } from "$lib/router/router.svelte";
  import { authState } from "$lib/state/auth.svelte";
  import { teamsState } from "$lib/state/teams.svelte";
  import * as Alert from "$lib/components/ui/alert/index.js";
  import { Button } from "$lib/components/ui/button/index.js";
  import { Input } from "$lib/components/ui/input/index.js";
  import { Label } from "$lib/components/ui/label/index.js";
  import ThemeToggle from "$lib/components/layout/ThemeToggle.svelte";

  let name = $state("");
  let email = $state("");
  let password = $state("");
  let showPassword = $state(false);
  let submitting = $state(false);
  let errorMessage = $state<string | null>(null);

  const redirectTarget = $derived(router.searchParams.get("redirect") || "/home");

  $effect(() => {
    void authState.init();
  });

  $effect(() => {
    if (authState.isInitialized && authState.isAuthenticated) {
      router.replace(redirectTarget);
    }
  });

  async function handleSubmit(event: SubmitEvent) {
    event.preventDefault();
    errorMessage = null;

    if (!name.trim() || !email.trim() || !password) {
      errorMessage = "Semua kolom wajib diisi.";
      return;
    }

    if (password.length < 6) {
      errorMessage = "Kata sandi minimal 6 karakter.";
      return;
    }

    submitting = true;
    try {
      await authState.register({
        name: name.trim(),
        email: email.trim(),
        password,
      });
      teamsState.invalidate();
      router.replace(redirectTarget);
    } catch (err) {
      errorMessage =
        err instanceof Error ? err.message : "Pendaftaran gagal. Silakan coba lagi.";
    } finally {
      submitting = false;
    }
  }
</script>

<div class="min-h-[100dvh] w-full bg-background text-foreground lg:grid lg:grid-cols-2">
  <aside
    class="hidden lg:flex lg:flex-col lg:justify-between border-r border-border bg-secondary/40 p-10"
  >
    <Link href="/" class="flex items-center gap-2.5 font-semibold">
      <img
        src="/company-logos/amertask.svg"
        alt="Amertask"
        width="32"
        height="32"
        class="size-8 rounded-md"
      />
      <span class="text-lg font-bold">Amertask</span>
    </Link>

    <div class="max-w-md space-y-4">
      <h2 class="text-2xl font-bold tracking-tight text-foreground">
        Mulai ruang kerja proyek pertama tim Anda.
      </h2>
      <p class="text-sm leading-relaxed text-muted-foreground">
        Buat proyek baru dalam 3 langkah, undang anggota dengan tautan peran,
        dan kelola tugas hingga dokumen SRS dalam satu aplikasi.
      </p>
    </div>

    <p class="text-xs text-muted-foreground">
      Mendukung Mode Terang (Amerta Paper) dan Mode Gelap (Amerta Night).
    </p>
  </aside>

  <div class="flex min-h-[100dvh] flex-col px-4 py-6 sm:px-8">
    <div class="flex items-center justify-between">
      <Link
        href="/"
        class="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft class="size-4" strokeWidth={1.75} />
        Kembali
      </Link>
      <ThemeToggle />
    </div>

    <div class="mx-auto my-auto w-full max-w-md py-8">
      <div class="mb-6 flex items-center gap-2.5 lg:hidden">
        <img
          src="/company-logos/amertask.svg"
          alt="Amertask"
          width="28"
          height="28"
          class="size-7 rounded-md"
        />
        <span class="font-bold">Amertask</span>
      </div>

      <h1 class="text-2xl font-bold tracking-tight">Buat Akun Baru</h1>
      <p class="mt-1.5 text-sm text-muted-foreground">
        Lengkapi data di bawah ini untuk membuat workspace Amertask.
      </p>

      {#if errorMessage}
        <Alert.Root variant="destructive" class="mt-5">
          <AlertCircle class="size-4" strokeWidth={1.75} />
          <Alert.Title>Pendaftaran Gagal</Alert.Title>
          <Alert.Description>{errorMessage}</Alert.Description>
        </Alert.Root>
      {/if}

      <form class="mt-6 space-y-4" onsubmit={handleSubmit} novalidate>
        <div class="space-y-1.5">
          <Label for="register-name">Nama Lengkap</Label>
          <Input
            id="register-name"
            type="text"
            autocomplete="name"
            placeholder="Contoh: Budi Santoso"
            class="h-11"
            bind:value={name}
            required
          />
        </div>

        <div class="space-y-1.5">
          <Label for="register-email">Email</Label>
          <Input
            id="register-email"
            type="email"
            autocomplete="email"
            placeholder="nama@contoh.com"
            class="h-11"
            bind:value={email}
            required
          />
        </div>

        <div class="space-y-1.5">
          <Label for="register-password">Kata Sandi</Label>
          <div class="relative">
            <Input
              id="register-password"
              type={showPassword ? "text" : "password"}
              autocomplete="new-password"
              placeholder="Minimal 6 karakter"
              class="h-11 pr-11"
              bind:value={password}
              required
            />
            <button
              type="button"
              class="absolute top-0 right-0 flex h-11 w-11 items-center justify-center text-muted-foreground hover:text-foreground"
              aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
              onclick={() => (showPassword = !showPassword)}
            >
              {#if showPassword}
                <EyeOff class="size-4" strokeWidth={1.75} />
              {:else}
                <Eye class="size-4" strokeWidth={1.75} />
              {/if}
            </button>
          </div>
          <p class="text-xs text-muted-foreground">Gunakan minimal 6 karakter.</p>
        </div>

        <Button
          type="submit"
          class="min-h-11 w-full bg-accent text-accent-foreground hover:bg-accent/90 font-semibold"
          disabled={submitting}
        >
          {#if submitting}
            <Loader2 class="size-4 animate-spin" strokeWidth={1.75} />
            Membuat Akun...
          {:else}
            Buat Akun
          {/if}
        </Button>
      </form>

      <p class="mt-6 text-center text-sm text-muted-foreground">
        Sudah punya akun?
        <Link
          href={redirectTarget !== "/home"
            ? `/auth/login?redirect=${encodeURIComponent(redirectTarget)}`
            : "/auth/login"}
          class="font-semibold text-primary hover:underline"
        >
          Masuk di sini
        </Link>
      </p>
    </div>
  </div>
</div>
