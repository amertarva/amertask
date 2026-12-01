import type { SrsSection, TeamSrsContextSummary } from "../models/ai.model";

export const REQUIREMENTS_SYSTEM_PROMPT =
  "Kamu adalah analis sistem senior yang ahli dalam penulisan Software Requirements Specification (SRS). Selalu jawab dengan JSON valid saja, tanpa format markdown. PENTING: Seluruh hasil WAJIB ditulis dalam Bahasa Indonesia. Hanya keyword RFC (SHALL, SHOULD, MAY) yang boleh dalam Bahasa Inggris.";

export const SRS_SYSTEM_PROMPT =
  "Kamu adalah analis sistem senior yang ahli dalam penulisan Software Requirements Specification (SRS). Selalu jawab dengan format yang diminta, tanpa tambahan markdown atau preamble.";

const SRS_SECTION_LABEL: Record<SrsSection, string> = {
  purpose: "Tujuan Dokumen (Purpose)",
  scope: "Lingkup Produk (Scope)",
  glossary:
    "Definisi & Akronim (Glossary) dalam format JSON array [{term, definition}]",
  productPerspective:
    "Perspektif Produk — apakah standalone atau bagian sistem lebih besar",
  productFunctions: "Ringkasan Fungsi Produk (fitur-fitur utama)",
  userCharacteristics:
    "Karakteristik Pengguna dalam format JSON array [{role, description}]",
  generalConstraints: "Batasan Umum (deadline, platform, regulasi, dll)",
  uiRequirements: "Kebutuhan User Interface — gambaran kasar tampilan/layout",
  hardwareInterface:
    "Hardware Interface — alat/perangkat keras yang dibutuhkan sistem",
  softwareInterface:
    "Software Interface — hubungan dengan OS, database, atau software lain",
  commInterface:
    "Communication Interface — protokol komunikasi (HTTPS, WebSocket, dll)",
};

const JSON_SRS_SECTIONS: SrsSection[] = ["glossary", "userCharacteristics"];

export function isSrsSection(value: string): value is SrsSection {
  return value in SRS_SECTION_LABEL;
}

export function buildRequirementsPrompt(params: {
  teamName: string;
  issueTitle: string;
  issueDescription: string;
  role?: string;
}): string {
  return `Kamu adalah analis sistem senior yang ahli dalam penulisan Software Requirements Specification (SRS).

**PENTING: Seluruh hasil WAJIB ditulis dalam Bahasa Indonesia.** Satu-satunya kata dalam Bahasa Inggris yang diperbolehkan adalah keyword RFC berikut: SHALL, SHOULD, MAY. Selain itu, semua deskripsi, kriteria penerimaan, dan kategori NFR harus menggunakan Bahasa Indonesia sepenuhnya.

Berdasarkan informasi backlog berikut, buatkan draft FR (Functional Requirements) dan NFR (Non-Functional Requirements) yang profesional.

**Tim:** ${params.teamName}
**Role pengguna:** ${params.role ?? "User"}
**Judul backlog:** ${params.issueTitle}
**Deskripsi:** ${params.issueDescription || "Tidak ada deskripsi"}

**Aturan penulisan:**
- Semua teks harus dalam Bahasa Indonesia, kecuali keyword SHALL, SHOULD, MAY
- FR harus menggunakan kata SHALL (wajib), SHOULD (diharapkan), atau MAY (opsional)
- NFR harus spesifik dan terukur (ada angka/metrik konkret jika memungkinkan)
- Maksimal 2 FR dan 2 NFR
- Prioritas: MUST = kritis, SHOULD = penting, COULD = nice-to-have
- nfrCategory must be one of: "performance", "security", "availability", "usability", "reliability", "scalability"

Respond HANYA dengan JSON valid ini (tanpa preamble, tanpa markdown):
{
  "fr": [
    {
      "description": "Sistem SHALL menyediakan fitur login menggunakan email dan kata sandi",
      "priority": "MUST",
      "acceptanceCriteria": "Pengguna berhasil masuk ke sistem setelah memasukkan email dan kata sandi yang valid"
    }
  ],
  "nfr": [
    {
      "description": "Sistem SHALL memproses permintaan login dalam waktu kurang dari 2 detik",
      "priority": "MUST",
      "nfrCategory": "performance",
      "acceptanceCriteria": "Waktu respons rata-rata login tidak melebihi 2 detik pada 95% permintaan"
    }
  ]
}`;
}

export function buildSrsSectionPrompt(
  section: SrsSection,
  ctx: TeamSrsContextSummary,
): string {
  const isJson = JSON_SRS_SECTIONS.includes(section);

  const contextBlock = `
**Nama Tim/Proyek:** ${ctx.teamName}
**Total Backlog:** ${ctx.backlogCount} item
**Total Planning:** ${ctx.planningCount} item
**Total Execution:** ${ctx.executionCount} item

**Backlog (sample):**
${ctx.backlogSummary}

**Planning:**
${ctx.planningSummary}

**Execution:**
${ctx.executionSummary}

**Functional Requirements yang sudah ada:**
${ctx.frSummary}

**Non-Functional Requirements yang sudah ada:**
${ctx.nfrSummary}
`.trim();

  const outputInstruction = isJson
    ? "Respond ONLY dengan JSON valid (array), tanpa preamble, tanpa markdown backticks."
    : "Respond ONLY dengan teks paragraf bahasa Indonesia yang profesional, 2-4 paragraf. Tanpa heading, tanpa bullet, tanpa markdown.";

  return `Kamu adalah analis sistem senior yang menulis dokumen SRS (Software Requirements Specification) yang profesional.

Berdasarkan data proyek berikut, generate konten untuk bagian **${SRS_SECTION_LABEL[section]}** dari SRS.

${contextBlock}

**Yang harus kamu generate:** ${SRS_SECTION_LABEL[section]}

${outputInstruction}`;
}
