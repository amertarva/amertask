<script lang="ts">
  import type { TeamType } from "$lib/types";
  import * as Card from "$lib/components/ui/card/index.js";
  import { Input } from "$lib/components/ui/input/index.js";
  import { Label } from "$lib/components/ui/label/index.js";
  import { Textarea } from "$lib/components/ui/textarea/index.js";

  interface Props {
    name: string;
    type: TeamType;
    description: string;
    company: string;
    workArea: string;
    startDate: string;
    endDate: string;
    githubRepo: string;
    disabled?: boolean;
    onChange: () => void;
  }

  let {
    name = $bindable(),
    type = $bindable(),
    description = $bindable(),
    company = $bindable(),
    workArea = $bindable(),
    startDate = $bindable(),
    endDate = $bindable(),
    githubRepo = $bindable(),
    disabled = false,
    onChange,
  }: Props = $props();
</script>

<Card.Root>
  <Card.Header>
    <Card.Title>Informasi Proyek</Card.Title>
    <Card.Description>
      Metadata dasar proyek, jadwal pelaksanaan, dan tautan repositori kode.
    </Card.Description>
  </Card.Header>
  <Card.Content class="space-y-4">
    <div class="grid gap-4 sm:grid-cols-2">
      <div class="space-y-1.5">
        <Label for="set-name">Nama Proyek</Label>
        <Input
          id="set-name"
          class="h-11"
          bind:value={name}
          oninput={onChange}
          {disabled}
        />
      </div>
      <div class="space-y-1.5">
        <Label for="set-type">Jenis Proyek</Label>
        <select
          id="set-type"
          bind:value={type}
          onchange={onChange}
          {disabled}
          class="flex h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <option value="it">Proyek IT / Software</option>
          <option value="konstruksi">Proyek Konstruksi</option>
          <option value="tugas">Tugas / Akademik</option>
        </select>
      </div>
    </div>

    <div class="space-y-1.5">
      <Label for="set-desc">Deskripsi Proyek</Label>
      <Textarea
        id="set-desc"
        rows={3}
        bind:value={description}
        oninput={onChange}
        {disabled}
      />
    </div>

    <div class="grid gap-4 sm:grid-cols-2">
      <div class="space-y-1.5">
        <Label for="set-company">Perusahaan / Instansi</Label>
        <Input
          id="set-company"
          class="h-11"
          bind:value={company}
          oninput={onChange}
          {disabled}
        />
      </div>
      <div class="space-y-1.5">
        <Label for="set-area">Area Kerja / Divisi</Label>
        <Input
          id="set-area"
          class="h-11"
          bind:value={workArea}
          oninput={onChange}
          {disabled}
        />
      </div>
    </div>

    <div class="grid gap-4 sm:grid-cols-2">
      <div class="space-y-1.5">
        <Label for="set-start">Tanggal Mulai</Label>
        <Input
          id="set-start"
          type="date"
          class="h-11"
          bind:value={startDate}
          oninput={onChange}
          {disabled}
        />
      </div>
      <div class="space-y-1.5">
        <Label for="set-end">Target Selesai</Label>
        <Input
          id="set-end"
          type="date"
          class="h-11"
          bind:value={endDate}
          oninput={onChange}
          {disabled}
        />
      </div>
    </div>

    <div class="space-y-1.5">
      <Label for="set-github">URL Repository GitHub</Label>
      <Input
        id="set-github"
        type="url"
        placeholder="https://github.com/org/repo"
        class="h-11"
        bind:value={githubRepo}
        oninput={onChange}
        {disabled}
      />
    </div>
  </Card.Content>
</Card.Root>
