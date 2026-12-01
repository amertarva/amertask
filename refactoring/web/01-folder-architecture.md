# 01. Arsitektur Folder Target `apps/frontend` & Peta Migrasi

Dokumen ini menetapkan struktur folder **Feature-Based Modules** untuk `apps/frontend` (Vite 8 + Svelte 5 SPA) agar selaras dengan arsitektur `refactoring/server`, sekaligus memetakan seluruh 21 route, 103 komponen, 69 file tipe, dan file yang dihapus dari `apps/web`.

---

## 1. Struktur Folder Target `apps/frontend`

```text
apps/frontend/
  index.html                        # Font Plus Jakarta Sans, title, mount #app
  vite.config.ts                    # @sveltejs/vite-plugin-svelte, @tailwindcss/vite, alias @, dev proxy /api
  svelte.config.js
  tsconfig.json
  tsconfig.app.json                 # Path alias @/* -> ./src/*
  tsconfig.node.json
  vercel.json                       # SPA fallback rewrite + optional /api proxy rewrite
  package.json

  public/                           # Hanya aset aktif (hapus boilerplate Next.js)
    company-logos/amertask.svg
    img/amertask.png
    mock/ip14.png
    partnership/freelinkd.svg
    partnership/smkn31jkt.svg
    favicon.ico
    manifest.json
    web-app-manifest-192x192.png
    web-app-manifest-512x512.png

  src/
    main.ts                         # Mount App.svelte + import app.css
    App.svelte                      # Root router, auth/theme init, layout switching
    app.css                         # Tailwind v4 + CSS variables tema Amerta

    lib/
      router/
        router.svelte.ts            # Router SPA berbasis History API + param matching (:teamSlug, :userId)
        Link.svelte                 # Pengganti next/link dengan navigasi client-side

      api/                          # Pure TypeScript API clients (dipindah & dirapikan dari lib/core)
        index.ts
        http.ts                     # Fetch client + auto refresh token (tanpa debug token log)
        token.ts                    # localStorage token storage
        auth.api.ts
        users.api.ts
        teams.api.ts
        issues.api.ts
        triage.api.ts
        planning.api.ts             # Gabung planning.api.ts + standalone-planning.api.ts
        scheduling.api.ts
        requirements.api.ts         # Gabung bagian requirements dari google-docs-requirements.api.ts
        srs.api.ts                  # Gabung bagian srs dari google-docs-requirements.api.ts
        export.api.ts
        inbox.api.ts
        analytics.api.ts

      state/                        # Shared reactive state berbasis Svelte 5 runes (.svelte.ts)
        auth.svelte.ts              # Pengganti AuthContext.tsx + hooks/useAuth.ts
        theme.svelte.ts             # Pengganti useThemeStore.ts + lib/theme.ts
        teams.svelte.ts             # Pengganti hooks/useTeams.ts (diringkas & dipecah)
        inbox.svelte.ts             # Pengganti hooks/useInbox.ts

      components/
        ui/                         # Primitif UI generik (props ditulis di dalam masing-masing .svelte)
          AppLoader.svelte
          Avatar.svelte
          Badge.svelte
          Button.svelte
          Calendar.svelte           # Pecah sub-bagian grid/navigation bila >250 baris
          Dropdown.svelte
          EmptyState.svelte
          ExportToDocsButton.svelte
          GoogleDocsUrlModal.svelte # Dipindah dari components/modals/ karena dipakai lintas fitur
          Input.svelte
          Modal.svelte
          Select.svelte
          Separator.svelte
          Skeleton.svelte
          Textarea.svelte
          Tooltip.svelte

        layout/                     # Shell halaman & komponen tema global
          AuthGate.svelte
          HomeShell.svelte          # Pengganti app/home/layout.tsx
          ProjectShell.svelte       # Pengganti app/projects/layout.tsx
          Navbar.svelte
          Sidebar.svelte
          OnboardingSidebar.svelte
          ThemeToggle.svelte
          SchoolOrnaments.svelte
          WorkOrnaments.svelte

      types/                        # Konsolidasi 69 file -> 5 file tipe domain bersama
        auth.ts                     # User, LoginPayload, RegisterPayload
        team.ts                     # Team, TeamMember, ProjectSettings, NewProjectFormData
        issue.ts                    # Issue, IssueFilters, IssueSortKey, IssueStatus/Priority/Label
        planning.ts                 # Planning, PlanningStatus, ExecutionStatus, GanttItem, Dependency
        docs.ts                     # Requirement, SrsDocument, ExportType

      utils/
        cn.ts                       # clsx + tailwind-merge (dari lib/utils.ts)
        constants.ts                # Mapping label/warna/status
        progress.ts                 # Dari lib/utils/progress.utils.ts

    features/                       # Setiap fitur berisi Page + sub-komponen + tabel + modal + state lokalnya
      landing/
        LandingPage.svelte          # Route /
        HeroSection.svelte
        FeaturesSection.svelte
        HomeBackground.svelte
        HomeTaskCard.svelte
        DashboardPreviewSection.svelte
        MobileDashboardPreview.svelte
        previews/                   # AnalyticsPreview, BacklogPreview, BoardPreview, TeamPreview

      auth/
        LoginPage.svelte            # Route /auth/login
        RegisterPage.svelte         # Route /auth/register

      onboarding/
        OnboardingHomePage.svelte   # Route /home
        NewProjectPage.svelte       # Route /home/new-project (+ sub-komponen step wizard)
        UserSettingsPage.svelte     # Route /home/settings (+ ColorThemePicker, VisualThemePicker, ThemeSettings)

      join/
        JoinTeamPage.svelte         # Route /join/:teamSlug
        JoinTeamInviteAlert.svelte

      inbox/
        InboxPage.svelte            # Route /projects/inbox

      overview/
        OverviewPage.svelte         # Route /projects/:teamSlug
        StatCard.svelte
        ActivityItem.svelte

      backlog/
        BacklogPage.svelte          # Route /projects/:teamSlug/backlog
        BacklogHeader.svelte        # Dipindah dari components/header/
        BacklogTabs.svelte          # Dipindah dari components/tabs/
        BacklogTable.svelte         # Dipindah dari components/tables/
        BacklogModal.svelte         # Dipindah dari components/modals/

      triage/
        TriagePage.svelte           # Route /projects/:teamSlug/triage

      planning/
        PlanningPage.svelte         # Route /projects/:teamSlug/planning
        PlanningHeader.svelte       # Dipindah dari components/header/
        PlanningGoal.svelte
        PlanningProgressBar.svelte
        PlanningTable.svelte        # Dipindah dari components/tables/
        PlanningModal.svelte        # Dipindah dari components/modals/
        PromoteConfirmModal.svelte  # Dipindah dari components/modals/

      execution/
        ExecutionPage.svelte        # Route /projects/:teamSlug/execution
        ExecutionHeader.svelte      # Dipindah dari components/header/
        ExecutionTable.svelte       # Dipindah dari components/tables/
        ExecutionModal.svelte       # Dipindah dari components/modals/
        ExecutionBlockedModal.svelte # Dipindah dari components/modals/
        StatusBadge.svelte

      issues/
        IssuesPage.svelte           # Route /projects/:teamSlug/issues
        TaskCard.svelte

      graph/
        GraphPage.svelte            # Route /projects/:teamSlug/graph
        TaskDependencyGraph.svelte  # Migrasi ke @xyflow/svelte
        TaskGraphNode.svelte        # Pecah custom node keluar dari file 672 baris
        GanttView.svelte            # Kontrol filter/toolbar Gantt
        CustomGanttChart.svelte     # Canvas/timeline bar Gantt
        GanttTooltip.svelte         # Tooltip terpisah dan ringkas

      requirements/
        RequirementsPage.svelte     # Route /projects/:teamSlug/requirements
        RequirementsHeader.svelte
        RequirementsSummary.svelte
        RequirementsSkeleton.svelte
        FrList.svelte
        NfrList.svelte
        AiGenerateModal.svelte
        AiGenerateResultModal.svelte

      srs/
        SrsPage.svelte              # Route /projects/:teamSlug/srs
        SrsHeader.svelte
        SrsMetadata.svelte
        SrsSection.svelte
        SrsJsonFieldEditor.svelte   # Pecah dari SrsSection.tsx (369 baris)
        SrsRequirementsPreview.svelte

      analytics/
        AnalyticsPage.svelte        # Route /projects/:teamSlug/analytics (vanilla Chart.js + {@attach})

      team/
        TeamDirectoryPage.svelte    # Route /projects/:teamSlug/team
        MemberDetailPage.svelte     # Route /projects/:teamSlug/team/:userId (pecah dari page.tsx 336 baris)
        MemberCard.svelte
        InviteMemberModal.svelte

      settings/
        ProjectSettingsPage.svelte  # Route /projects/:teamSlug/settings (pecah dari page.tsx 240 baris)
        ProjectInfoSection.svelte
        ProjectIntegrationsSection.svelte
        ProjectAccessSection.svelte
        ProjectSettingsSidebar.svelte
        ProjectSettingsAlerts.svelte
```

---

## 2. Peta Migrasi 21 Route Halaman (Next.js ke Svelte 5 SPA)

| Route URL | Sumber di `apps/web` | Target di `apps/frontend` | Shell / Guard |
| --- | --- | --- | --- |
| `/` | `app/page.tsx` | `features/landing/LandingPage.svelte` | Public |
| `/auth/login` | `app/auth/login/page.tsx` | `features/auth/LoginPage.svelte` | Guest |
| `/auth/register` | `app/auth/register/page.tsx` | `features/auth/RegisterPage.svelte` | Guest |
| `/join/:teamSlug` | `app/join/[teamSlug]/page.tsx` | `features/join/JoinTeamPage.svelte` | Public / Auth-aware |
| `/home` | `app/home/page.tsx` | `features/onboarding/OnboardingHomePage.svelte` | `HomeShell` + `AuthGate` |
| `/home/new-project` | `app/home/new-project/page.tsx` | `features/onboarding/NewProjectPage.svelte` | `HomeShell` + `AuthGate` |
| `/home/settings` | `app/home/settings/page.tsx` | `features/onboarding/UserSettingsPage.svelte` | `HomeShell` + `AuthGate` |
| `/projects/inbox` | `app/projects/inbox/page.tsx` | `features/inbox/InboxPage.svelte` | `ProjectShell` + `AuthGate` |
| `/projects/:teamSlug` | `app/projects/[teamSlug]/page.tsx` | `features/overview/OverviewPage.svelte` | `ProjectShell` + `AuthGate` |
| `/projects/:teamSlug/backlog` | `app/projects/[teamSlug]/backlog/page.tsx` | `features/backlog/BacklogPage.svelte` | `ProjectShell` + `AuthGate` |
| `/projects/:teamSlug/triage` | `app/projects/[teamSlug]/triage/page.tsx` | `features/triage/TriagePage.svelte` | `ProjectShell` + `AuthGate` |
| `/projects/:teamSlug/planning` | `app/projects/[teamSlug]/planning/page.tsx` | `features/planning/PlanningPage.svelte` | `ProjectShell` + `AuthGate` |
| `/projects/:teamSlug/execution` | `app/projects/[teamSlug]/execution/page.tsx` | `features/execution/ExecutionPage.svelte` | `ProjectShell` + `AuthGate` |
| `/projects/:teamSlug/issues` | `app/projects/[teamSlug]/issues/page.tsx` | `features/issues/IssuesPage.svelte` | `ProjectShell` + `AuthGate` |
| `/projects/:teamSlug/graph` | `app/projects/[teamSlug]/graph/page.tsx` | `features/graph/GraphPage.svelte` | `ProjectShell` + `AuthGate` |
| `/projects/:teamSlug/requirements` | `app/projects/[teamSlug]/requirements/page.tsx` | `features/requirements/RequirementsPage.svelte` | `ProjectShell` + `AuthGate` |
| `/projects/:teamSlug/srs` | `app/projects/[teamSlug]/srs/page.tsx` | `features/srs/SrsPage.svelte` | `ProjectShell` + `AuthGate` |
| `/projects/:teamSlug/analytics` | `app/projects/[teamSlug]/analytics/page.tsx` | `features/analytics/AnalyticsPage.svelte` | `ProjectShell` + `AuthGate` |
| `/projects/:teamSlug/team` | `app/projects/[teamSlug]/team/page.tsx` | `features/team/TeamDirectoryPage.svelte` | `ProjectShell` + `AuthGate` |
| `/projects/:teamSlug/team/:userId` | `app/projects/[teamSlug]/team/[userId]/page.tsx` | `features/team/MemberDetailPage.svelte` | `ProjectShell` + `AuthGate` |
| `/projects/:teamSlug/settings` | `app/projects/[teamSlug]/settings/page.tsx` | `features/settings/ProjectSettingsPage.svelte` | `ProjectShell` + `AuthGate` |

---

## 3. Konsolidasi 69 File `src/types/` Menjadi 5 File

Di `apps/web/src/types/`:
- **51 file** di `src/types/components/*Props.ts` -> **hapus semua**. Di Svelte 5, definisikan `interface Props { ... }` langsung di dalam `<script lang="ts">` komponen terkait dan ambil dengan `let { ... }: Props = $props();`.
- **6 file** di `src/types/constants/*.ts` (beberapa hanya 1 sampai 2 baris) -> gabungkan ke `src/lib/types/issue.ts` dan `src/lib/types/planning.ts`.
- **11 file** di `src/types/models/*.ts` -> gabungkan ke `src/lib/types/{auth,team,issue,planning,docs}.ts`.
- `src/types/frappe-gantt.d.ts` -> **hapus** (library sudah tidak dipakai).

---

## 4. Daftar File & Folder dari `apps/web` yang TIDAK Dimigrasi (Dihapus)

| Target di `apps/web` | Alasan |
| --- | --- |
| `src/app/api/**` (41 file + `README.md`) | Proxy Next.js tidak dibutuhkan di Vite SPA; diganti `vite.config.ts` proxy + `VITE_API_URL` |
| `src/app/projects/README.md` | Dokumentasi usang di dalam folder source |
| `src/components/home/Benefit.tsx` | File kosong 0 byte |
| `src/components/dashboard/team/join/image.png` | Aset gambar tersesat di dalam folder komponen |
| `src/components/header/`, `tables/`, `tabs/`, `modals/` | Disatukan ke masing-masing folder `features/<fitur>/` |
| `src/lib/motion-variants.ts` | Khusus `framer-motion`; diganti `svelte/transition` |
| `src/store/useThemeStore.ts` | Khusus Zustand; diganti `src/lib/state/theme.svelte.ts` |
| `src/contexts/AuthContext.tsx` & `src/hooks/useAuth.ts` | Diganti `src/lib/state/auth.svelte.ts` |
| `src/types/components/*` & `frappe-gantt.d.ts` | Props masuk ke `.svelte`; `frappe-gantt` dead dependency |
| `public/{file,globe,next,vercel,window}.svg` | Boilerplate default Next.js |
| `restart.ps1`, `next.config.ts`, `postcss.config.mjs`, `tailwind.config.ts` | Konfigurasi khusus Next.js |
| File scaffold awal `apps/frontend`: `src/lib/Counter.svelte`, `src/assets/{hero.png,svelte.svg,vite.svg}` | Template default Vite Svelte yang tidak dipakai Amertask |
