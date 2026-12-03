<script lang="ts">
  import { Info } from "@lucide/svelte";
  import * as Alert from "$lib/components/ui/alert/index.js";
  import * as Card from "$lib/components/ui/card/index.js";
  import { Input } from "$lib/components/ui/input/index.js";
  import { Label } from "$lib/components/ui/label/index.js";

  interface Props {
    googleDocsUrl: string;
    separateDocsEnabled: boolean;
    backlogDocs: string;
    planningDocs: string;
    executionDocs: string;
    rDocs: string;
    srsDocs: string;
    disabled?: boolean;
    onChange: () => void;
  }

  let {
    googleDocsUrl = $bindable(),
    separateDocsEnabled = $bindable(),
    backlogDocs = $bindable(),
    planningDocs = $bindable(),
    executionDocs = $bindable(),
    rDocs = $bindable(),
    srsDocs = $bindable(),
    disabled = false,
    onChange,
  }: Props = $props();
</script>

<Card.Root>
  <Card.Header>
    <Card.Title>Integrasi Google Docs</Card.Title>
    <Card.Description>
      Hubungkan satu dokumen utama untuk semua ekspor atau pisahkan URL per modul proyek.
    </Card.Description>
  </Card.Header>
  <Card.Content class="space-y-5">
    <Alert.Root>
      <Info class="size-4 text-primary" strokeWidth={1.75} />
      <Alert.Title>Pastikan Akses Editor Aktif</Alert.Title>
      <Alert.Description>
        Bagikan Google Docs Anda kepada email service account Amertask dengan izin
        <strong>Editor</strong> agar proses ekspor dari Backlog, Planning, Eksekusi, Requirements, dan SRS berhasil.
      </Alert.Description>
    </Alert.Root>

    <label
      class="flex min-h-12 cursor-pointer items-center justify-between gap-3 rounded-lg border border-border bg-secondary/35 px-4 py-3"
    >
      <div>
        <p class="text-sm font-semibold text-foreground">
          Gunakan Dokumen Terpisah per Modul
        </p>
        <p class="text-xs text-muted-foreground">
          Nonaktifkan untuk mengekspor seluruh modul ke satu Google Docs utama.
        </p>
      </div>
      <input
        type="checkbox"
        class="size-5 accent-primary"
        bind:checked={separateDocsEnabled}
        onchange={onChange}
        {disabled}
      />
    </label>

    {#if !separateDocsEnabled}
      <div class="space-y-1.5">
        <Label for="docs-main">URL Google Docs Utama</Label>
        <Input
          id="docs-main"
          type="url"
          placeholder="https://docs.google.com/document/d/..."
          class="h-11"
          bind:value={googleDocsUrl}
          oninput={onChange}
          {disabled}
        />
      </div>
    {:else}
      <div class="space-y-4">
        <div class="space-y-1.5">
          <Label for="docs-backlog">URL Google Docs Backlog</Label>
          <Input
            id="docs-backlog"
            type="url"
            placeholder="https://docs.google.com/document/d/..."
            class="h-11"
            bind:value={backlogDocs}
            oninput={onChange}
            {disabled}
          />
        </div>
        <div class="space-y-1.5">
          <Label for="docs-planning">URL Google Docs Planning</Label>
          <Input
            id="docs-planning"
            type="url"
            placeholder="https://docs.google.com/document/d/..."
            class="h-11"
            bind:value={planningDocs}
            oninput={onChange}
            {disabled}
          />
        </div>
        <div class="space-y-1.5">
          <Label for="docs-execution">URL Google Docs Eksekusi</Label>
          <Input
            id="docs-execution"
            type="url"
            placeholder="https://docs.google.com/document/d/..."
            class="h-11"
            bind:value={executionDocs}
            oninput={onChange}
            {disabled}
          />
        </div>
        <div class="space-y-1.5">
          <Label for="docs-req">URL Google Docs Requirements</Label>
          <Input
            id="docs-req"
            type="url"
            placeholder="https://docs.google.com/document/d/..."
            class="h-11"
            bind:value={rDocs}
            oninput={onChange}
            {disabled}
          />
        </div>
        <div class="space-y-1.5">
          <Label for="docs-srs">URL Google Docs SRS</Label>
          <Input
            id="docs-srs"
            type="url"
            placeholder="https://docs.google.com/document/d/..."
            class="h-11"
            bind:value={srsDocs}
            oninput={onChange}
            {disabled}
          />
        </div>
      </div>
    {/if}
  </Card.Content>
</Card.Root>
