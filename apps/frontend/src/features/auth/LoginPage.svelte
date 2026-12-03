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

    if (!email.trim() || !password) {
      errorMessage = "Email dan kata sandi wajib diisi.";
      return;
    }

    submitting = true;
    try {
      await authState.login({ email: email.trim(), password });
      teamsState.invalidate();
      router.replace(redirectTarget);
    } catch (err) {
      errorMessage =
        err instanceof Error ? err.message : "Gagal masuk. Periksa kembali kredensial Anda.";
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
        Ruang kerja proyek yang tenang dan terukur.
      </h2>
      <p class="text-sm leading-relaxed text-muted-foreground">
        Lanjutkan perencanaan backlog, cek jadwal ketergantungan tugas, dan
        perbarui dokumentasi SRS tim Anda dari satu tempat.
      </p>
    </div>

    <p class="text-xs text-muted-foreground">
      Workspace Manajemen Proyek IT, Konstruksi, dan Tugas Akademik.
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

      <h1 class="text-2xl font-bold tracking-tight">Masuk ke Akun</h1>
      <p class="mt-1.5 text-sm text-muted-foreground">
        Masukkan email dan kata sandi untuk mengakses proyek Anda.
      </p>

      {#if errorMessage}
        <Alert.Root variant="destructive" class="mt-5">
          <AlertCircle class="size-4" strokeWidth={1.75} />
          <Alert.Title>Gagal Masuk</Alert.Title>
          <Alert.Description>{errorMessage}</Alert.Description>
        </Alert.Root>
      {/if}

      <form class="mt-6 space-y-4" onsubmit={handleSubmit} novalidate>
        <div class="space-y-1.5">
          <Label for="login-email">Email</Label>
          <Input
            id="login-email"
            type="email"
            autocomplete="email"
            placeholder="nama@contoh.com"
            class="h-11"
            bind:value={email}
            required
          />
        </div>

        <div class="space-y-1.5">
          <Label for="login-password">Kata Sandi</Label>
          <div class="relative">
            <Input
              id="login-password"
              type={showPassword ? "text" : "password"}
              autocomplete="current-password"
              placeholder="Masukkan kata sandi"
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
        </div>

        <Button type="submit" class="min-h-11 w-full" disabled={submitting}>
          {#if submitting}
            <Loader2 class="size-4 animate-spin" strokeWidth={1.75} />
            Memproses...
          {:else}
            Masuk
          {/if}
        </Button>
      </form>

      <p class="mt-6 text-center text-sm text-muted-foreground">
        Belum punya akun?
        <Link
          href={redirectTarget !== "/home"
            ? `/auth/register?redirect=${encodeURIComponent(redirectTarget)}`
            : "/auth/register"}
          class="font-semibold text-primary hover:underline"
        >
          Daftar sekarang
        </Link>
      </p>
    </div>
  </div>
</div>
