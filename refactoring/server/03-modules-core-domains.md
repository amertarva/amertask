# 03. Panduan Migrasi Modul Domain Inti

Dokumen ini membahas refactoring 7 modul domain inti (`auth`, `users`, `teams`, `issues`, `triage`, `inbox`, `analytics`) dari struktur lama (`routes` + `controllers` + `services/*.service.ts` + `services/<domain>/*`) menjadi Feature-Based Modules di `src/modules/<domain>/`.

---

## 1. `src/modules/auth/`

### Sumber Lama
- `src/routes/auth.routes.ts` (25 baris)
- `src/controllers/auth.controller.ts` (66 baris)
- `src/services/auth.service.ts` (39 baris)
- `src/services/auth/login.service.ts` (139 baris)
- `src/services/auth/register.service.ts` (101 baris)
- `src/services/auth/password.service.ts` (20 baris)
- **Dead code untuk dihapus**: `jwt.service.ts`, `token.service.ts`, `refresh.service.ts`, `logout.service.ts`, `src/types/services/auth/auth.ts`

### Struktur Target
- `src/modules/auth/model.ts`: Schema `RegisterBody`, `LoginBody`, `RefreshBody` menggunakan `t.Object(...)` dan tipe turunannya.
- `src/modules/auth/service.ts`: Gabungkan `hashPassword`, `verifyPassword`, `registerUser`, `loginUser`, dan `refreshUserTokens` (~240 baris total, cukup satu file).
- `src/modules/auth/index.ts`: `authModule = new Elysia({ prefix: "/auth" })` menggunakan `authPlugin` untuk `POST /logout`.

### Endpoint yang Dipertahankan
- `POST /auth/register`
- `POST /auth/login`
- `POST /auth/refresh` (stateless JWT via `lib/jwt.ts`)
- `POST /auth/logout` (memerlukan `{ auth: true }`)

### Catatan Refactoring
- Ekstrak fungsi internal `formatAuthUser(user)` agar mapping field `{ id, name, email, avatar, initials }` tidak diduplikasi antara `register` dan `login`.
- Pastikan `refresh` tetap memverifikasi token lewat `verifyJWT` dari `src/lib/jwt.ts` dan menghasilkan pasangan token baru lewat `generateTokens`.

---

## 2. `src/modules/users/`

### Sumber Lama
- `src/routes/users.routes.ts` (84 baris, menyalin `verifyJWT` 3 kali)
- `src/controllers/users.controller.ts` (30 baris)
- `src/services/users.service.ts` (122 baris, mengandung 11 `@ts-ignore` dan duplikasi logika query `getUserTeams`!)
- `src/services/users/users-profile.service.ts` (83 baris)
- `src/services/users/users-activity.service.ts` (92 baris)

### Struktur Target
- `src/modules/users/model.ts`: Schema `UpdateProfileBody` dan `ActivityQuery`.
- `src/modules/users/service.ts`: `getUserById`, `getUserProfile`, `updateUserProfile`, `getUserActivity`.
- `src/modules/users/index.ts`: `usersModule = new Elysia({ prefix: "/users" }).use(authPlugin)`.

### Endpoint yang Dipertahankan
- `GET /users/me` (`auth: true`)
- `PATCH /users/me` (`auth: true`)
- `GET /users/me/activity` (`auth: true`)

### Catatan Refactoring
- **Hapus duplikasi query tim**: `usersService.getProfile` di `src/services/users.service.ts` menyalin hampir seluruh isi `getUserTeams()` dari `teams-query.service.ts`. Gunakan kembali `getUserTeams(user.id, email)` dari `modules/teams/service.ts` (lalu petakan field `{ id, slug, name, avatar, role }` jika perlu) sehingga 80+ baris duplikat dan 11 `@ts-ignore` langsung hilang.
- Hapus 3 blok parsing manual `headers.authorization` di route lama karena sudah ditangani `authPlugin`.

---

## 3. `src/modules/teams/`

### Sumber Lama
- `src/routes/teams.routes.ts` (348 baris, menyalin `verifyJWT` + `resolveTeamAccess` + banyak `console.log` emoji)
- `src/controllers/teams.controller.ts` (273 baris)
- `src/services/teams.service.ts` (62 baris barrel)
- `src/services/teams/teams-query.service.ts` (295 baris)
- `src/services/teams/teams-mutate.service.ts` (161 baris)
- `src/services/teams/teams-members.service.ts` (195 baris)
- `src/services/teams/teams-invite.service.ts` (279 baris)
- `src/services/teams/teams-types.ts` (70 baris)
- `src/services/teams/teams-utils.ts` (65 baris)
- **Untuk dihapus**: `src/services/teams/README.md` (351 baris dokumentasi dalam source folder)

### Struktur Target
Karena domain teams memang besar (~900 baris logika bisnis), pertahankan pemisahan file service berdasarkan tanggung jawab tanpa file barrel luar:
- `src/modules/teams/model.ts`: Schema Elysia `t` (create team, update settings, invite body, invitation token body) + interface domain dari `teams-types.ts`.
- `src/modules/teams/utils.ts`: Helper invite dan normalisasi role (pindah dari `teams-utils.ts`).
- `src/modules/teams/service.ts`: Query & mutasi tim inti (`getUserTeams`, `getTeamBySlug`, `getTeamStats`, `createTeam`, `updateTeamSettings`, `deleteTeam`).
- `src/modules/teams/members.service.ts`: `getTeamMembers`, `getTeamMemberDetail`, `removeTeamMember`, `leaveTeam`.
- `src/modules/teams/invite.service.ts`: `createTeamInviteLink`, `previewTeamInvite`, `acceptTeamInvite`, `rejectTeamInvite`.
- `src/modules/teams/index.ts`: `teamsModule = new Elysia({ prefix: "/teams" }).use(authPlugin).use(teamAccessPlugin)`.

### Endpoint & Urutan Route (Wajib Diperhatikan)
Daftarkan route statis `/invitations/*` **sebelum** route dinamis `/:teamSlug` agar tidak bentrok dengan parameter slug:
1. `GET /teams` (`auth: true`)
2. `POST /teams` (`auth: true`)
3. `POST /teams/invitations/preview` (`auth: true`)
4. `POST /teams/invitations/accept` (`auth: true`)
5. `POST /teams/invitations/reject` (`auth: true`)
6. `GET /teams/:teamSlug` (`teamAccess: true`)
7. `DELETE /teams/:teamSlug` (`teamAccess: { roles: ["owner"] }`)
8. `GET /teams/:teamSlug/settings` (`teamAccess: true`)
9. `PATCH /teams/:teamSlug/settings` (`teamAccess: { roles: ["owner", "admin", "pm"] }`)
10. `GET /teams/:teamSlug/members` (`teamAccess: true`)
11. `GET /teams/:teamSlug/members/:memberId` (`teamAccess: true`)
12. `DELETE /teams/:teamSlug/members/:memberId` (`teamAccess: { roles: ["owner", "admin", "pm"] }`)
13. `POST /teams/:teamSlug/leave` (`teamAccess: true`)
14. `POST /teams/:teamSlug/invite` (`teamAccess: { roles: ["owner", "admin", "pm"] }`)

### Catatan Refactoring
- Hapus seluruh pengecekan `if (!["owner", "admin", "pm"].includes(userRole))` yang berulang di controller lama; pindahkan ke konfigurasi role pada `teamAccessPlugin`.
- Gunakan `ROLE_PRIORITY` dari `src/plugins/team-access.plugin.ts` agar tidak terduplikasi di `teams/service.ts`.
- Pertahankan bentuk return `GET /teams` (mengembalikan array `teams` langsung, bukan objek terbungkus) agar kompatibel dengan frontend.

---

## 4. `src/modules/issues/`

### Sumber Lama
- `src/routes/issues.routes.ts` (257 baris, menyalin `verifyJWT` + `resolveTeamAccess`)
- `src/controllers/issues.controller.ts` (65 baris)
- `src/services/issues.service.ts` (57 baris)
- `src/services/issues/issues-query.service.ts` (136 baris)
- `src/services/issues/issues-mutate.service.ts` (218 baris)
- `src/types/services/issues/issues.ts` (14 baris)
- **Untuk dihapus**: `src/services/issues/issue-types.ts` (kosong 0 byte)

### Struktur Target
- `src/modules/issues/model.ts`: Schema `ListIssuesQuery`, `CreateIssueBody`, `UpdateIssueBody` + tipe `IssueFilters` dan `CreateIssuePayload`.
- `src/modules/issues/service.ts`: Gabungkan `listIssues`, `getIssueById`, `createIssue`, `updateIssue`, `deleteIssue`.
- `src/modules/issues/index.ts`: `issuesModule = new Elysia()` dengan dua grup route:
  - `.group("/teams/:teamSlug/issues", ...)`: `GET /`, `POST /` (pakai `teamAccess: true`)
  - `.group("/issues/:id", ...)`: `GET /`, `PATCH /`, `DELETE /` (pakai `auth: true`, lalu verifikasi akses tim pemilik issue via `assertTeamAccessByTeamId(issue.team_id, currentUser)`).

### Catatan Refactoring
- Karena `teamAccessPlugin` sudah selalu mengembalikan `teamId` (UUID), logika fallback deteksi UUID vs slug di `issuesService.list` lama tidak perlu lagi untuk handler HTTP (cukup terima `teamId` langsung di `listIssues(teamId, filters)`).
- Tutup potensi IDOR pada `GET/PATCH/DELETE /issues/:id` dengan memverifikasi keanggotaan user terhadap `issue.team_id` sebelum mengembalikan atau memodifikasi data.

---

## 5. `src/modules/triage/`

### Sumber Lama
- `src/routes/triage.routes.ts` (177 baris)
- `src/controllers/triage.controller.ts` (18 baris)
- `src/services/triage.service.ts` (13 baris)
- `src/services/triage/triage-query.service.ts` (36 baris)
- `src/services/triage/triage-accept.service.ts` (68 baris)
- `src/services/triage/triage-decline.service.ts` (53 baris)

### Struktur Target
Total kode service triage hanya ~157 baris. Gabungkan menjadi 3 file bersih:
- `src/modules/triage/model.ts`: Schema `AcceptTriageBody` dan `DeclineTriageBody`.
- `src/modules/triage/service.ts`: `listUntriagedIssues`, `acceptIssue`, `declineIssue`.
- `src/modules/triage/index.ts`: `triageModule = new Elysia()` dengan grup:
  - `GET /teams/:teamSlug/triage` (`teamAccess: true`)
  - `POST /triage/:id/accept` (`auth: true` + `assertTeamAccessByTeamId` dari issue target)
  - `POST /triage/:id/decline` (`auth: true` + `assertTeamAccessByTeamId` dari issue target)

---

## 6. `src/modules/inbox/`

### Sumber Lama
- `src/routes/inbox.routes.ts` (13 baris)
- `src/controllers/inbox.controller.ts` (24 baris)
- `src/services/notifications.service.ts` (23 baris)
- `src/services/notifications/notifications-query.service.ts` (36 baris)
- `src/services/notifications/notifications-mutate.service.ts` (76 baris)

### Struktur Target
Total service hanya ~112 baris dan memakai in-memory `Map` (maks 100 notifikasi per user). Satukan agar tidak perlu 5 file kecil:
- `src/modules/inbox/model.ts`: Schema query `InboxListQuery` (`unreadOnly`, `limit`) + tipe `Notification`.
- `src/modules/inbox/service.ts`: `createNotification`, `getUserNotifications`, `markAsRead`, `markAllAsRead`, `clearAll` + batas penyimpanan per user.
- `src/modules/inbox/index.ts`: `inboxModule = new Elysia({ prefix: "/inbox" }).use(authPlugin)` untuk `GET /`, `PATCH /:id/read`, `PATCH /read-all`.

### Catatan Refactoring
- Modul lain yang memicu notifikasi (seperti `issues` atau `triage` jika memanggil `createNotification`) cukup mengimpor langsung `createNotification` dari `../inbox/service`.
- Pertahankan satu komentar singkat ala `ponytail.md` di store in-memory: `// shortcut: in-memory Map resets on restart, move to DB/Redis when persistence is needed`.

---

## 7. `src/modules/analytics/`

### Sumber Lama
- `src/routes/analytics.routes.ts` (127 baris)
- `src/controllers/analytics.controller.ts` (12 baris)
- `src/services/analytics.service.ts` (59 baris)
- `src/services/analytics/analytics-summary.service.ts` (46 baris)
- `src/services/analytics/analytics-breakdown.service.ts` (27 baris)
- `src/services/analytics/analytics-trend.service.ts` (26 baris)

### Struktur Target
Seluruh 4 file service jika digabung hanya ~155 baris fungsi kalkulasi murni. Tidak perlu memecah menjadi 4 file terpisah:
- `src/modules/analytics/model.ts`: Schema query `{ from?: string, to?: string }`.
- `src/modules/analytics/service.ts`: `getTeamAnalytics` + fungsi helper internal `calcSummary`, `calcByStatus`, `calcByPriority`, `calcByAssignee`, `calcCompletionTrend`.
- `src/modules/analytics/index.ts`: `analyticsModule = new Elysia({ prefix: "/teams/:teamSlug/analytics" }).use(teamAccessPlugin)` untuk `GET /` (`teamAccess: true`).
