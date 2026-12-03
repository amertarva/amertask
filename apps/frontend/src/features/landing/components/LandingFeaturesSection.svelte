<script lang="ts">
  import { BarChart3, BookOpen, FileText, GanttChart, GitBranch, Users } from "@lucide/svelte";
  import { Badge } from "$lib/components/ui/badge/index.js";
</script>

<section id="fitur" class="mx-auto max-w-6xl px-4 py-16 md:px-8 md:py-24">
  <div class="max-w-2xl space-y-2">
    <p class="text-xs font-semibold uppercase tracking-wider text-primary">
      Kapabilitas Workspace
    </p>
    <h2 class="text-2xl font-bold tracking-tight sm:text-3xl">
      Dirancang untuk proyek yang butuh jadwal terukur dan dokumen rapi
    </h2>
  </div>

  <div class="mt-10 grid gap-5 lg:grid-cols-12">
    <article class="flex flex-col justify-between rounded-2xl border border-border bg-card p-6 lg:col-span-7">
      <div class="space-y-4">
        <div class="flex items-center gap-2 text-primary">
          <GitBranch class="size-5" strokeWidth={1.75} />
          <GanttChart class="size-5" strokeWidth={1.75} />
        </div>
        <h3 class="text-xl font-bold text-foreground">
          Dependency Graph (CPM) & Gantt Chart
        </h3>
        <p class="text-sm leading-relaxed text-muted-foreground">
          Petakan hubungan antar tugas secara visual. Saat satu tenggat bergeser, mesin
          penjadwalan menghitung ulang tanggal tugas turunannya dan menyorot lintasan
          kritis agar keterlambatan proyek terdeteksi sejak awal.
        </p>
      </div>
      <div class="mt-6 flex flex-wrap gap-2">
        <Badge variant="secondary">Auto-Reschedule</Badge>
        <Badge variant="secondary">Critical Path Highlight</Badge>
        <Badge variant="secondary">Ekspor PNG Gantt</Badge>
      </div>
    </article>

    <article class="flex flex-col justify-between rounded-2xl border border-border bg-card p-6 lg:col-span-5">
      <div class="space-y-4">
        <div class="flex items-center gap-2 text-primary">
          <FileText class="size-5" strokeWidth={1.75} />
          <BookOpen class="size-5" strokeWidth={1.75} />
        </div>
        <h3 class="text-lg font-bold text-foreground">
          Requirements (FR/NFR), SRS & Google Docs
        </h3>
        <p class="text-sm leading-relaxed text-muted-foreground">
          Kelola daftar kebutuhan fungsional dan non-fungsional, susun dokumen SRS IEEE 830
          dengan bantuan generator AI per bagian, lalu salin hasilnya ke Google Docs proyek.
        </p>
      </div>
      <div class="mt-6 flex flex-wrap gap-2">
        <Badge variant="secondary">AI Draft FR/NFR</Badge>
        <Badge variant="secondary">Google Docs Sync</Badge>
      </div>
    </article>

    <article class="grid gap-6 rounded-2xl border border-border bg-card p-6 sm:grid-cols-2 lg:col-span-12">
      <div class="space-y-2">
        <div class="flex items-center gap-2 text-primary">
          <Users class="size-5" strokeWidth={1.75} />
          <h3 class="text-base font-bold text-foreground">Kolaborasi Tim Berbasis Peran</h3>
        </div>
        <p class="text-sm text-muted-foreground">
          Undang anggota melalui tautan dengan peran <code>pm</code>, <code>admin</code>,
          atau <code>member</code>. Hak ubah pengaturan dan hapus proyek terjaga sesuai peran.
        </p>
      </div>
      <div class="space-y-2">
        <div class="flex items-center gap-2 text-primary">
          <BarChart3 class="size-5" strokeWidth={1.75} />
          <h3 class="text-base font-bold text-foreground">Analitik Progres & Distribusi Tugas</h3>
        </div>
        <p class="text-sm text-muted-foreground">
          Pantau ringkasan isu terbuka, selesai, distribusi prioritas, beban kerja per anggota,
          dan tren penyelesaian proyek dalam rentang tanggal pilihan.
        </p>
      </div>
    </article>
  </div>
</section>
