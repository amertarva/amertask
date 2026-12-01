# 04. Panduan Migrasi Modul Planning, Scheduling, Requirements, SRS, Export, dan Google Docs

Dokumen ini membahas refactoring 5 domain kompleks (`planning`, `scheduling`, `requirements`, `srs`, `export`) beserta pemisahan integrasi eksternal `integrations/google-docs/`. Saat ini seluruh domain ini tidak punya controller, menumpuk logika di file `routes/`, dan banyak menyalin ulang auth serta klien AI.

---

## 1. `src/modules/planning/`

### Masalah Lama
- Planning terpecah di dua file route berbeda dengan gaya auth berbeda:
  - `src/routes/planning.routes.ts` (147 baris): endpoint `/issues/:id/planning` yang menulis query Supabase langsung di route dan **tidak memeriksa akses tim** (celah IDOR).
  - `src/routes/standalone-planning.routes.ts` (293 baris): endpoint `/teams/:teamSlug/plannings/*` yang menyalin `verifyJWT` + `resolveTeamAccess` inline.
- `src/services/planning/planning-query.service.ts` dan `planning-mutate.service.ts` penuh komentar JSDoc generik dan tidak punya file `model.ts`.

### Struktur Target
- `src/modules/planning/model.ts`:
  - Schema `IssuePlanningUpsertBody` (untuk `/issues/:id/planning`).
  - Schema `PlanningListQuery`, `CreatePlanningBody`, `UpdatePlanningBody` (untuk `/teams/:teamSlug/plannings`).
- `src/modules/planning/service.ts`:
  - Bagian standalone planning: `listPlannings`, `getPlanningById`, `getPlanningByNumber`, `createPlanning`, `updatePlanning`, `deletePlanning`, `promotePlanningToExecution`.
  - Bagian issue planning (dipindahkan keluar dari `planning.routes.ts`): `getIssuePlanning(issueId)`, `upsertIssuePlanning(issueId, payload)`, `deleteIssuePlanning(issueId)`.
- `src/modules/planning/index.ts`: `planningModule = new Elysia().use(authPlugin).use(teamAccessPlugin)` dengan dua grup route:
  - Grup `/issues/:id/planning`: `POST`, `GET`, `DELETE` (`auth: true`, lalu verifikasi akses tim pemilik issue via `assertTeamAccessByTeamId`).
  - Grup `/teams/:teamSlug/plannings`:
    - `GET /` (`teamAccess: true`)
    - `POST /` (`teamAccess: true`)
    - `GET /:number` (`teamAccess: true`)
    - `PATCH /:planningId` (`teamAccess: true`)
    - `DELETE /:planningId` (`teamAccess: true`)
    - `POST /:planningId/promote` (`teamAccess: true`)

### Catatan Refactoring
- Pada endpoint `PATCH / DELETE / POST promote` dengan `:planningId`, pastikan query memverifikasi `.eq("team_id", teamId)` agar user dari tim lain tidak dapat mengubah planning lintas tim.
- Pertahankan logika merge parsial pada `upsertIssuePlanning` agar field `start_date`/`plan_info` yang tidak dikirim tidak menimpa data lama menjadi `null`.

---

## 2. `src/modules/scheduling/`

### Masalah Lama
- `src/routes/scheduling.routes.ts` (283 baris) memanggil `verifyJWT` secara manual di 4 handler dan melakukan query Supabase langsung untuk `GET /graph`.
- `src/engine/scheduling.engine.ts` (285 baris) berdiri sendirian di folder `src/engine/` padahal hanya dipakai oleh `scheduling.service.ts`. File ini juga memiliki banyak banner dekoratif (`// ─── ... ───`) dan komentar obvious (`// Inisialisasi`, `// Bangun graph`).

### Struktur Target
- `src/modules/scheduling/engine.ts`: Pindahkan `src/engine/scheduling.engine.ts` ke sini. Pertahankan algoritma Kahn topological sort, CPM critical path, dan `addBusinessDays`; bersihkan banner dekoratif dan komentar yang hanya mengulang kode.
- `src/modules/scheduling/model.ts`: Schema `RescheduleBody`, `DependencyBody`, dan tipe `TaskNode`, `ScheduleResult`, `ScheduleOutput`.
- `src/modules/scheduling/service.ts`: Pindahkan query `GET /graph` dari `scheduling.routes.ts` ke fungsi `getTeamScheduleGraph(teamId)`, gabungkan dengan `getTasksWithDependencies`, `rescheduleFromTask`, `addDependency`, `removeDependency`.
- `src/modules/scheduling/index.ts`: `schedulingModule = new Elysia({ prefix: "/teams/:teamSlug" }).use(teamAccessPlugin)`:
  - `GET /graph` (`teamAccess: true`)
  - `POST /schedule` (`teamAccess: true`)
  - `POST /dependencies` (`teamAccess: true`)
  - `DELETE /dependencies` (`teamAccess: true`)

---

## 3. `src/modules/requirements/`

### Masalah Lama
- Endpoint requirements terpecah di dua file route: `src/routes/requirements.routes.ts` (184 baris) dan separuh dari `src/routes/google-docs-requirements.routes.ts` (189 baris).
- `src/services/requirements/ai-generate.service.ts` menyalin klien fetch OpenRouter + `FALLBACK_MODELS` yang sama persis dengan `srs-ai.service.ts`.
- `src/services/requirements.service.ts` (17 baris) hanya barrel tipis.

### Struktur Target
- `src/modules/requirements/model.ts`: Schema `ListRequirementsQuery`, `CreateRequirementBody`, `UpdateRequirementBody`, `AiGenerateRequirementsBody`, `CopyRequirementsDocsBody`, dan tipe `Requirement`, `AiGenerateResult`.
- `src/modules/requirements/service.ts`: Gabungkan `listRequirements`, `getRequirementById`, `getRequirementsByIssue`, `createRequirement`, `updateRequirement`, `deleteRequirement`.
- `src/modules/requirements/ai.service.ts`: Prompt engineering dan parsing JSON hasil `aiGenerateRequirements`, memanggil `callOpenRouterWithFallback` dari `src/lib/openrouter.ts`.
- `src/modules/requirements/index.ts`: `requirementsModule = new Elysia({ prefix: "/teams/:teamSlug/requirements" }).use(teamAccessPlugin)`:
  - `GET /` (`teamAccess: true`)
  - `POST /` (`teamAccess: true`)
  - `PATCH /:id` (`teamAccess: true`, pastikan filter `team_id = teamId`)
  - `DELETE /:id` (`teamAccess: true`, pastikan filter `team_id = teamId`)
  - `POST /ai-generate` (`teamAccess: true`)
  - `GET /google-docs` (`teamAccess: true`, pindahkan dari `google-docs-requirements.routes.ts`)
  - `POST /google-docs/copy` (`teamAccess: true`, pindahkan dari `google-docs-requirements.routes.ts`)

---

## 4. `src/modules/srs/`

### Masalah Lama
- Endpoint SRS terpecah antara `src/routes/srs.routes.ts` (114 baris) dan separuh dari `src/routes/google-docs-requirements.routes.ts`.
- `src/services/srs.service.ts` hanya 3 baris re-export ke `src/services/srs/srs.service.ts`.
- `src/services/srs/srs-ai.service.ts` (315 baris) memiliki 32 baris komentar (termasuk banner dekoratif `// ─── ...`) dan menduplikasi klien OpenRouter.
- Tipe `SrsDocument` terpisah di `src/types/services/srs/srs.ts`.

### Struktur Target
- `src/modules/srs/model.ts`: Schema `UpsertSrsBody`, `AiGenerateSrsSectionBody`, `CopySrsDocsBody`, tipe `SrsDocument` dan `SrsSection`.
- `src/modules/srs/service.ts`: `getSrsWithRequirements` dan `upsertSrs`.
- `src/modules/srs/ai.service.ts`: `gatherTeamContext` dan `aiGenerateSrsSection`, memanggil `callOpenRouterWithFallback` dari `src/lib/openrouter.ts`.
- `src/modules/srs/index.ts`: `srsModule = new Elysia({ prefix: "/teams/:teamSlug/srs" }).use(teamAccessPlugin)`:
  - `GET /` (`teamAccess: true`)
  - `PUT /` (`teamAccess: true`)
  - `POST /ai-generate-section` (`teamAccess: true`)
  - `GET /google-docs` (`teamAccess: true`, pindahkan dari `google-docs-requirements.routes.ts`)
  - `POST /google-docs/copy` (`teamAccess: true`, pindahkan dari `google-docs-requirements.routes.ts`)

---

## 5. `src/modules/export/` (Memecah `export.routes.ts` 669 Baris)

### Masalah Lama
`src/routes/export.routes.ts` adalah file terbesar dan paling berantakan di `apps/server` (669 baris). Satu file ini mencampur:
1. Lazy dynamic import `google-docs.service.ts`.
2. Fungsi `verifyAuth`, `resolveHighestRole`, `isAppError`, `getErrorStatusCode` yang menduplikasi `plugins/` dan `lib/errors.ts`.
3. Resolusi konteks tim dan URL Google Docs (single doc vs separate docs).
4. Query Supabase untuk 5 jenis export (`planning`, `backlog`, `execution`, `requirements`, `srs`) beserta transformasi row mentah.
5. Routing HTTP dan mapping error Google API (401/403/404).

### Struktur Target
- `src/modules/export/model.ts`:
  - Schema `ExportDocsBody` (`type: "planning" | "backlog" | "execution" | "requirements" | "srs"`, `googleDocsUrl?: string`, dll).
  - Tipe `ExportType`, `TeamExportContext`, `RawIssueRow`.
- `src/modules/export/service.ts`:
  - `exportTeamDocs({ teamId, teamSlug, userRole, body })`:
    - Ambil metadata URL Google Docs tim (`getTeamExportContext(teamId)`).
    - Validasi URL dokumen tujuan (single vs separate docs).
    - Delegasikan persiapan data per tipe ke fungsi kecil yang jelas (`loadBacklogExportData`, `loadPlanningExportData`, `loadExecutionExportData`, `loadRequirementsExportData`, `loadSrsExportData`).
    - Panggil `googleDocsService` dari `src/integrations/google-docs`.
    - Terjemahkan error Google API (`403`/`404`) menjadi `AppError` yang informatif (`errors.forbidden` / `errors.notFound`) agar `errorPlugin` mengembalikan status yang tepat.
- `src/modules/export/index.ts` (~35 baris):
  - `exportModule = new Elysia({ prefix: "/teams/:teamSlug/export" }).use(teamAccessPlugin)`
  - `POST /docs` (`teamAccess: true`, `body: ExportModel.DocsBody`) lalu panggil `exportTeamDocs(...)`.

**Hasil**: File route menyusut dari 669 baris menjadi ~35 baris; semua duplikasi auth, role priority, dan error guard hilang.

---

## 6. `src/integrations/google-docs/`

### Masalah Lama
- Ada file barrel 2 baris `src/services/google-docs.service.ts` yang hanya melakukan `export * from "./google-docs"`.
- Tipe berada jauh di `src/types/services/docs/types.ts` (75 baris).
- Subfolder `src/services/google-docs/export/` membingungkan karena namanya sama dengan modul `export`, padahal isinya adalah writer khusus API Google Docs (`section-writer.ts`, `subsection-writer.ts`, `text-writer.ts`, dan formatter per tab/dokumen).
- File `src/services/google-docs/requirements.ts` menyimpan konfigurasi URL & copy untuk requirements sekaligus SRS.

### Struktur Target
Pindahkan seluruh folder ini ke `src/integrations/google-docs/` agar terpisah tegas dari domain bisnis di `src/modules/`:

```text
src/integrations/google-docs/
  index.ts                # Facade googleDocsService
  types.ts                # Pindah dari src/types/services/docs/types.ts
  constants.ts            # MARKERS, BACKLOG_SUBSECTION_MARKERS, TABLE_COLORS
  auth.ts                 # getGoogleAuth
  document.ts             # getDocsClient, findMarkerPositions, ensureSectionMarkers
  tabs.ts                 # TAB_NAMES, getDocumentTabs, getOrCreateTab, clearTabContent, writeToTab
  table.ts                # Builder request tabel Google Docs
  utils.ts                # Formatter tanggal/status/priority & extractDocumentId
  requirements-sync.ts    # Pindah dari requirements.ts (sync URL & copy requirements + SRS)
  writers/
    section.ts            # Dari export/section-writer.ts
    subsection.ts         # Dari export/subsection-writer.ts
    text.ts               # Dari export/text-writer.ts
    backlog.ts            # Dari export/backlog.ts
    planning.ts           # Dari export/planning.ts
    execution.ts          # Dari export/execution.ts
    requirements.ts       # Dari export/requirements.ts
    srs.ts                # Dari export/srs.ts
```

### Catatan Refactoring
- Jangan ubah logika perhitungan indeks dokumen Google Docs (`contentStartIndex`, `contentEndIndex`, `batchUpdate` ordering) saat memindahkan file. Pindahkan file dan perbaiki path import terlebih dahulu, baru lakukan pembersihan komentar atau tipe ringan.
- Hapus file barrel 2 baris `src/services/google-docs.service.ts`; pemanggil (`modules/export`, `modules/requirements`, `modules/srs`) mengimpor langsung dari `../../integrations/google-docs`.
