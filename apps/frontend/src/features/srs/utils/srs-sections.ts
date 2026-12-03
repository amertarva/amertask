import type { SrsSectionKey } from "$lib/types";

export type SrsGroupId = "intro" | "overall" | "interfaces" | "requirements";

export interface SrsFieldDefinition {
  key: SrsSectionKey;
  label: string;
  hint: string;
  kind: "text" | "glossary" | "users";
}

export interface SrsGroupDefinition {
  id: Exclude<SrsGroupId, "requirements">;
  number: string;
  title: string;
  fields: SrsFieldDefinition[];
}

export const SRS_GROUPS: SrsGroupDefinition[] = [
  {
    id: "intro",
    number: "1",
    title: "Pendahuluan",
    fields: [
      {
        key: "purpose",
        label: "1.1 Tujuan Dokumen",
        hint: "Jelaskan tujuan pembuatan dokumen SRS dan target pembacanya.",
        kind: "text",
      },
      {
        key: "scope",
        label: "1.2 Ruang Lingkup Sistem",
        hint: "Uraikan batasan perangkat lunak yang dibangun beserta manfaat utamanya.",
        kind: "text",
      },
      {
        key: "glossary",
        label: "1.3 Glosarium & Istilah",
        hint: "Daftar singkatan dan istilah teknis yang dipakai dalam dokumen.",
        kind: "glossary",
      },
    ],
  },
  {
    id: "overall",
    number: "2",
    title: "Deskripsi Umum",
    fields: [
      {
        key: "productPerspective",
        label: "2.1 Perspektif Produk",
        hint: "Hubungan sistem terhadap lingkungan bisnis atau sistem yang sudah ada.",
        kind: "text",
      },
      {
        key: "productFunctions",
        label: "2.2 Fungsi Produk",
        hint: "Ringkasan kapabilitas utama yang disediakan aplikasi.",
        kind: "text",
      },
      {
        key: "userCharacteristics",
        label: "2.3 Karakteristik Pengguna",
        hint: "Kelompok peran pengguna beserta tanggung jawab dan tingkat keahliannya.",
        kind: "users",
      },
      {
        key: "generalConstraints",
        label: "2.4 Batasan Umum",
        hint: "Batasan regulasi, perangkat keras, keamanan, atau standar pengembangan.",
        kind: "text",
      },
    ],
  },
  {
    id: "interfaces",
    number: "3",
    title: "Antarmuka Eksternal",
    fields: [
      {
        key: "uiRequirements",
        label: "3.1 Antarmuka Pengguna (UI)",
        hint: "Standar tampilan, responsivitas mobile, dan kebutuhan aksesibilitas.",
        kind: "text",
      },
      {
        key: "hardwareInterface",
        label: "3.2 Antarmuka Perangkat Keras",
        hint: "Perangkat yang didukung atau integrasi hardware jika ada.",
        kind: "text",
      },
      {
        key: "softwareInterface",
        label: "3.3 Antarmuka Perangkat Lunak",
        hint: "Integrasi database, API eksternal, layanan autentikasi, dan pihak ketiga.",
        kind: "text",
      },
      {
        key: "commInterface",
        label: "3.4 Antarmuka Komunikasi",
        hint: "Protokol jaringan (HTTPS, REST, WebSocket) dan standar enkripsi data.",
        kind: "text",
      },
    ],
  },
];

export const ALL_SRS_KEYS: SrsSectionKey[] = SRS_GROUPS.flatMap((g) =>
  g.fields.map((f) => f.key),
);

export function parseAiStructuredArray<T>(
  raw: string,
  mapRow: (obj: Record<string, unknown>) => T | null,
): T[] {
  try {
    const cleaned = raw.replace(/```json|```/g, "").trim();
    const parsed = JSON.parse(cleaned);
    if (Array.isArray(parsed)) {
      return parsed
        .map((item) =>
          item && typeof item === "object"
            ? mapRow(item as Record<string, unknown>)
            : null,
        )
        .filter((item): item is T => item !== null);
    }
  } catch {
    // Fallback to line-by-line "key: value" parsing
  }

  return raw
    .split("\n")
    .map((line) => line.replace(/^[-*\d.)\s]+/, "").trim())
    .filter((line) => line.includes(":"))
    .map((line) => {
      const [a, ...rest] = line.split(":");
      return mapRow({
        term: a.trim(),
        role: a.trim(),
        definition: rest.join(":").trim(),
        description: rest.join(":").trim(),
      });
    })
    .filter((item): item is T => item !== null);
}
