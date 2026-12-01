# Amertask Backend API

Backend API untuk Amertask (Project Management System) menggunakan ElysiaJS, Bun, dan Supabase.

## Tech Stack

- **Runtime**: Bun >= 1.2
- **Framework**: ElysiaJS 1.4 (`macro`, `resolve`, `t` TypeBox)
- **Database**: Supabase (PostgreSQL)
- **Auth**: Stateless JWT (`jose`)
- **Docs**: Swagger UI (`/docs`)

## Arsitektur: Layered by Feature (Nested Layer Subfolders)

Setiap fitur berdiri mandiri di `src/features/<feature>/` dengan subfolder per layer yang seragam:

```text
apps/server/
├── api/
│   └── index.ts                           # Adapter Vercel serverless
├── src/
│   ├── app.ts                             # Komposisi app (error, cors, swagger, health, featureRoutes)
│   ├── index.ts                           # Entrypoint server Bun
│   ├── features/
│   │   ├── index.ts                       # Registry seluruh 13 feature routes
│   │   └── <feature>/
│   │       ├── index.ts                   # Public API fitur (routes & service lintas-fitur)
│   │       ├── routes/
│   │       │   └── <feature>.routes.ts    # Controller Elysia (routing, guard, schema)
│   │       ├── services/
│   │       │   └── <feature>.service.ts   # Business logic & orkestrasi
│   │       ├── repositories/
│   │       │   └── <feature>.repository.ts# Akses data (Supabase / in-memory store)
│   │       └── models/
│   │           └── <feature>.model.ts     # Schema validasi `t` & tipe domain
│   └── shared/
│       ├── clients/                       # supabase.ts, jwt.ts, user-identity.ts
│       ├── errors/                        # app-error.ts
│       ├── integrations/
│       │   └── google-docs/
│       │       ├── index.ts               # Facade googleDocsService
│       │       ├── core/                  # auth, constants, document, table, tabs, types, utils
│       │       └── writers/               # backlog, execution, planning, requirements, srs, section, subsection, text
│       └── plugins/                       # error.plugin.ts, auth.plugin.ts, team-access.plugin.ts
└── test/
    ├── auth-plugin.test.ts
    └── scheduling.engine.test.ts
```

Subfolder tambahan khusus domain:
- `features/ai/`: memiliki `clients/ai.client.ts` (OpenRouter + fallback models) dan `prompts/ai.prompts.ts`.
- `features/scheduling/`: memiliki `engine/scheduling.engine.ts` (Kahn topological sort + CPM).
- `features/teams/services/`: memisahkan `teams.service.ts`, `teams.members.service.ts`, dan `teams.invite.service.ts`.

### Aturan Batas Layer

1. `routes/` hanya memanggil `services/` dan plugin guard (`authPlugin`, `teamAccessPlugin`); tidak pernah mengakses `repositories/` atau `supabase` langsung.
2. `services/` berisi aturan bisnis dan mengakses data lewat `repositories/`.
3. `repositories/` menjadi satu-satunya layer di dalam fitur yang berkomunikasi dengan `supabase` atau store lokal.
4. Komunikasi antar-fitur wajib melewati barrel publik `src/features/<feature>/index.ts` (tidak membocorkan `repositories/`).

## Menjalankan & Verifikasi

```bash
bun run dev        # Development server dengan watch mode
bun run start      # Production server
bun run typecheck  # TypeScript strict check (tsc --noEmit)
bun test           # Unit test (auth isolation, scheduling CPM engine)
```
