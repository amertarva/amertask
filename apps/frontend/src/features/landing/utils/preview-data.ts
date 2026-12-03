export type PreviewTabId = "planning" | "board" | "graph" | "srs";

export interface PreviewTask {
  code: string;
  title: string;
  status: string;
  priority: "Tinggi" | "Sedang" | "Rendah";
  dateRange: string;
}

export interface WorkflowStage {
  id: string;
  step: string;
  title: string;
  summary: string;
  highlights: string[];
}

export const PREVIEW_TABS: Array<{ id: PreviewTabId; label: string }> = [
  { id: "planning", label: "Planning" },
  { id: "board", label: "Board" },
  { id: "graph", label: "Graph" },
  { id: "srs", label: "SRS" },
];

export const PREVIEW_PLANNING_ITEMS: PreviewTask[] = [
  {
    code: "ENG-12",
    title: "Skema autentikasi JWT & refresh token",
    status: "Eksekusi",
    priority: "Tinggi",
    dateRange: "02 Mei - 06 Mei",
  },
  {
    code: "ENG-13",
    title: "Kalkulasi critical path penjadwalan tugas",
    status: "Direncanakan",
    priority: "Tinggi",
    dateRange: "07 Mei - 11 Mei",
  },
  {
    code: "ENG-14",
    title: "Sinkronisasi dokumen SRS ke Google Docs",
    status: "Direncanakan",
    priority: "Sedang",
    dateRange: "12 Mei - 15 Mei",
  },
];

export const PREVIEW_BOARD_COLUMNS = [
  {
    name: "Perlu Dikerjakan",
    items: [
      { code: "ENG-18", title: "Validasi form undangan tim", priority: "Sedang" },
      { code: "ENG-19", title: "Ekspor PNG linimasa Gantt", priority: "Rendah" },
    ],
  },
  {
    name: "Sedang Dikerjakan",
    items: [
      { code: "ENG-12", title: "API endpoint requirements FR/NFR", priority: "Tinggi" },
    ],
  },
  {
    name: "Selesai",
    items: [
      { code: "ENG-09", title: "Pengaturan peran owner, pm, admin", priority: "Tinggi" },
    ],
  },
];

export const WORKFLOW_STAGES: WorkflowStage[] = [
  {
    id: "triage",
    step: "01",
    title: "Triage & Backlog",
    summary:
      "Kumpulkan laporan kendala di antrean triage, lalu susun prioritas backlog berdasarkan dampak pekerjaan tim.",
    highlights: [
      "Terima atau tolak masukan triage sebelum masuk ruang kerja aktif",
      "Urutkan backlog dengan alasan prioritas yang jelas per tugas",
      "Ekspor daftar backlog langsung ke Google Docs proyek",
    ],
  },
  {
    id: "planning",
    step: "02",
    title: "Planning & Gantt",
    summary:
      "Tentukan jadwal mulai, tenggat, dan estimasi jam di modul planning, lalu pantau lintasan kritis pada Dependency Graph dan Gantt Chart.",
    highlights: [
      "Promosikan rencana matang menjadi isu eksekusi dalam satu klik",
      "Hubungkan ketergantungan antar tugas dan hitung ulang jadwal otomatis",
      "Unduh linimasa Gantt sebagai gambar PNG untuk laporan progres",
    ],
  },
  {
    id: "execution",
    step: "03",
    title: "Eksekusi & Board",
    summary:
      "Pantau pengerjaan harian melalui tabel eksekusi dan papan Kanban. Catat kendala agar segera ditangani di triage.",
    highlights: [
      "Filter cepat berdasarkan status, prioritas, label, dan penanggung jawab",
      "Laporkan tugas terkendala lengkap dengan alasan pemblokir",
      "Lihat metrik penyelesaian tim pada halaman Analitik",
    ],
  },
  {
    id: "docs",
    step: "04",
    title: "Requirements, SRS & Google Docs",
    summary:
      "Susun kebutuhan fungsional (FR), non-fungsional (NFR), dan dokumen SRS berbasis IEEE 830 yang terhubung dengan proyek.",
    highlights: [
      "Bantuan AI untuk menyusun draf FR/NFR dan bagian dokumen SRS",
      "Editor terstruktur untuk glosarium, karakteristik pengguna, dan antarmuka",
      "Salin dokumen ke satu Google Docs terpadu atau dokumen terpisah per modul",
    ],
  },
];
