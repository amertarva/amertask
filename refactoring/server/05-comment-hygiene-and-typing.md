# 05. Standar Komentar Ringkas, Logging, dan Perbaikan TypeScript

Dokumen ini menetapkan aturan pembersihan komentar, penghapusan log dekoratif, dan penghapusan `@ts-ignore` / `any` di `apps/server`. Seluruh aturan mengacu langsung pada `docs/ANTI_SLOP_CODE.md` dan `docs/ponytail.md`.

---

## 1. Aturan Komentar Ringkas (`ANTI_SLOP_CODE.md` + `ponytail.md`)

Prinsip inti: **tulis komentar hanya untuk menjelaskan alasan (`why`) yang tidak dapat dibaca langsung dari kode, maksimal satu baris ringkas.** Jika kode sudah cukup jelas dari nama fungsi dan variabelnya, jangan tambahkan komentar.

### Pola Komentar yang Wajib Dihapus (Temuan Aktual di `apps/server`)

| Kategori Slop | Contoh Aktual di `apps/server` | Tindakan |
| --- | --- | --- |
| Decorative separators | `// ─── Types ───────────────`, `// ─── Helper: Hitung durasi hari kerja ───`, `// ─── Kumpulkan context dari DB ───` (`scheduling.engine.ts`, `srs-ai.service.ts`) | Hapus total. Gunakan baris kosong atau nama fungsi yang jelas. |
| Workflow narration | `// Step 1: Get memberships...`, `// Step 2: Get teams...`, `// Step 3: Fetch teams...`, `// Step 4: Merge + dedupe...` (`teams-query.service.ts`) | Hapus. Alur sudah terlihat jelas dari urutan kode. |
| Restating the obvious | `// Inisialisasi`, `// Bangun graph`, `// Filters`, `// Sorting`, `// Pagination`, `// Health check`, `// Routes`, `// Export types`, `// Export query functions` (`scheduling.engine.ts`, `planning-query.service.ts`, `app.ts`, `teams.service.ts`) | Hapus. |
| Signature echo JSDoc | `/** Get single planning by ID */` di atas `getPlanningById`, `/** Get planning by team and number */` di atas `getPlanningByNumber` (`planning-query.service.ts`) | Hapus JSDoc yang hanya mengulang nama fungsi dan parameter. |
| Komentar template config | 83 baris komentar default `tsc --init` di `tsconfig.json` | Hapus seluruh komentar template yang tidak aktif. |
| Komentar kosong / duplikat | `// Helper to check if Supabase is configured` di atas `isSupabaseConfigured()` (`lib/supabase.ts`) | Hapus. |

### Contoh Sebelum & Sesudah

**Sebelum (`src/services/planning/planning-query.service.ts`)**:
```ts
// Filter by status (optional)
if (params.status) { ... }

// Filters
if (params.priority) { ... }

// Sorting
const sortBy = params.sortBy ?? "created_at";

// Pagination
const page = Math.max(1, params.page ?? 1);
```

**Sesudah**:
```ts
if (params.status) { ... }
if (params.priority) { ... }

const sortBy = params.sortBy ?? "created_at";
const page = Math.max(1, params.page ?? 1);
```

### Komentar yang WAJIB Dipertahankan (Bukan Slop)
Sesuai bagian **Not a Ban** di `docs/ANTI_SLOP_CODE.md`, jangan hapus komentar yang menyimpan konteks bisnis, batasan sistem, edge case, atau workaround nyata, cukup rapikan agar ringkas dalam satu baris:

- Fallback data legacy di `teams` / `users`:
  `// Legacy teams may lack a team_members row for the owner; keep owner fallback.`
- Aturan hari kerja di `scheduling/engine.ts`:
  `// 8 working hours per day, minimum 1 day; skip weekends (Sun=0, Sat=6).`
- Circular dependency check di `scheduling/engine.ts`:
  `// sorted.length < tasks.size indicates a cycle.`
- Komentar shortcut sesuai `docs/ponytail.md` pada in-memory inbox:
  `// shortcut: in-memory Map resets on restart, move to DB/Redis when persistence is needed.`
- Aturan urutan merge di `planning`:
  `// Merge with existing row so omitted fields do not overwrite saved dates.`

---

## 2. Pembersihan `console.log` & Emoji (154 Titik)

Saat ini terdapat **154** panggilan `console.log/warn/error` di `apps/server/src`, sebagian besar berupa debug log per request dengan emoji (`🔐`, `✅`, `❌`, `⚠️`, `📋`, `👥`, `👤`, `🧹`, `🚪`, `⚙️`, `🗑️`).

### Aturan Logging Baru
1. **Hapus log sukses per request**: Tidak perlu `console.log("GET /teams called")` atau `console.log("Token verified")` pada setiap request normal. Ini memenuhi log produksi dan membocorkan email/ID user ke stdout.
2. **Hapus semua emoji dekoratif** pada `console.warn` dan `console.error`. Gunakan prefix teks ringkas yang mudah dicari di log produksi: `[supabase]`, `[jwt]`, `[error]`, `[openrouter]`, `[google-docs]`.
3. **Pertahankan hanya log yang actionable**:
   - Startup server di `src/index.ts` (port dan URL docs).
   - Peringatan env misconfigured saat boot (`FRONTEND_URL`, `SUPABASE_*`, `JWT_SECRET` di development).
   - Error 500 tak terduga di `error.plugin.ts` dan kegagalan integrasi eksternal (`openrouter`, `google-docs`).

---

## 3. Strategi Menghapus 64 `@ts-ignore` dan 231 `any`

Mayoritas `@ts-ignore` (64 titik) dan `any` (231 titik) di `apps/server` berasal dari tiga akar masalah spesifik:

### Akar Masalah 1: Handler Controller Bertipe `({ currentUser, body }: any)`
- **Penyebab**: Pola controller terpisah lama kehilangan type inference dari Elysia.
- **Solusi**: Dengan memindahkan handler langsung ke `modules/<domain>/index.ts` + `authPlugin` / `teamAccessPlugin` + `model.ts`, Elysia otomatis menurunkan tipe `currentUser`, `teamId`, `userRole`, `params`, `query`, dan `body` secara ketat. Sekitar ~90 titik `any` hilang otomatis tanpa menulis tipe tambahan.

### Akar Masalah 2: Query Supabase Tanpa Tipe Tabel (`// @ts-ignore - Supabase type inference issue`)
- **Penyebab**: `createClient(url, key)` tanpa generic `Database` membuat beberapa operasi `.insert()` / `.update()` atau hasil `.select()` bertipe `never` atau `any`.
- **Solusi pragmatis (sesuai `ponytail.md`)**:
  - Jika schema DB Supabase tersedia untuk generate `database.types.ts` (`supabase gen types typescript`), pasang generic `createClient<Database>(...)` di `src/lib/supabase.ts`. Ini menyelesaikan hampir seluruh 64 `@ts-ignore` sekaligus.
  - Jika belum bisa generate dari Supabase live, gunakan `.returns<RowType[]>()` / `.maybeSingle<RowType>()` resmi dari `@supabase/supabase-js` pada query select dan definisikan tipe row lokal di `service.ts` daripada menaruh `// @ts-ignore` di setiap baris spread objek.

### Akar Masalah 3: Catch Block & Error Eksternal
- **Penyebab**: `catch (error: any)` dipakai di banyak file route/service.
- **Solusi**: Gunakan `catch (error: unknown)` dengan helper kecil `error instanceof Error ? error.message : String(error)`.

### Target Metrik Akhir
- `@ts-ignore`: **0** (turun dari 64).
- `any` di handler & service baru: mendekati **0** (maksimal hanya pada boundary library eksternal yang memang tidak bertipe, disertai alasan singkat).
- `bun run typecheck` (`tsc --noEmit`): **0 error** dengan `"strict": true`.

---

## 4. Checklist Kebersihan Komentar & Kode (Delivery Gate)

Jalankan checklist ini (mengacu `docs/ANTI_SLOP_CODE.md`) pada setiap file yang direfactor sebelum lanjut ke modul berikutnya:

- [ ] Setiap komentar yang tersisa memberi informasi yang tidak terlihat langsung dari kode (alasan, batasan, edge case, atau workaround).
- [ ] Tidak ada decorative separator (`// ───`, `// ====`, `// ----`) atau header ALL CAPS.
- [ ] Tidak ada komentar yang mengulang kode (`// Sorting`, `// Pagination`, `// Inisialisasi`) atau JSDoc yang hanya mengulang nama fungsi.
- [ ] Tidak ada narasi langkah (`// Step 1`, `// Step 2`, dst.).
- [ ] Tidak ada TODO samar (`// TODO: improve this`) tanpa tugas spesifik.
- [ ] Tidak ada emoji dekoratif di komentar maupun di `console.log/warn/error`.
- [ ] Tidak ada `// @ts-ignore` baru dan tidak ada handler dengan parameter `: any`.
- [ ] Error handling dan validasi trust-boundary tetap utuh setelah pemindahan kode.
