import { srsApi } from "$lib/api";
import type { Requirement, SrsDocument, SrsSectionKey } from "$lib/types";
import { ALL_SRS_KEYS, parseAiStructuredArray } from "../utils/srs-sections";

export class SrsController {
  loading = $state(true);
  error = $state<string | null>(null);
  frList = $state<Requirement[]>([]);
  nfrList = $state<Requirement[]>([]);
  docsUrl = $state<string | null>(null);

  version = $state("1.0");
  textFields = $state<Record<string, string>>({
    purpose: "",
    scope: "",
    productPerspective: "",
    productFunctions: "",
    generalConstraints: "",
    uiRequirements: "",
    hardwareInterface: "",
    softwareInterface: "",
    commInterface: "",
  });
  glossary = $state<Array<{ term: string; definition: string }>>([]);
  userCharacteristics = $state<Array<{ role: string; description: string }>>([]);

  isDirty = $state(false);
  saving = $state(false);
  generatingKeys = $state<Record<string, boolean>>({});
  feedback = $state<{ type: "success" | "error"; message: string } | null>(null);

  get filledCount(): number {
    return ALL_SRS_KEYS.filter((key) => this.isFieldFilled(key)).length;
  }

  isFieldFilled(key: SrsSectionKey): boolean {
    if (key === "glossary") {
      return this.glossary.some((g) => g.term.trim() || g.definition.trim());
    }
    if (key === "userCharacteristics") {
      return this.userCharacteristics.some(
        (u) => u.role.trim() || u.description.trim(),
      );
    }
    return Boolean(this.textFields[key]?.trim());
  }

  async load(teamSlug: string): Promise<void> {
    this.loading = true;
    this.error = null;
    try {
      const [srsRes, docsRes] = await Promise.all([
        srsApi.get(teamSlug),
        srsApi.getGoogleDocsUrl(teamSlug).catch(() => ({ googleDocsUrl: null })),
      ]);
      this.frList = srsRes.fr;
      this.nfrList = srsRes.nfr;
      this.docsUrl = srsRes.srs?.googleDocsUrl ?? docsRes.googleDocsUrl;
      this.hydrate(srsRes.srs);
    } catch (err) {
      this.error =
        err instanceof Error ? err.message : "Gagal memuat dokumen SRS.";
    } finally {
      this.loading = false;
    }
  }

  private hydrate(doc: SrsDocument | null): void {
    this.version = doc?.version || "1.0";
    this.textFields = {
      purpose: doc?.purpose ?? "",
      scope: doc?.scope ?? "",
      productPerspective: doc?.productPerspective ?? "",
      productFunctions: doc?.productFunctions ?? "",
      generalConstraints: doc?.generalConstraints ?? "",
      uiRequirements: doc?.uiRequirements ?? "",
      hardwareInterface: doc?.hardwareInterface ?? "",
      softwareInterface: doc?.softwareInterface ?? "",
      commInterface: doc?.commInterface ?? "",
    };
    this.glossary = Array.isArray(doc?.glossary) ? [...doc.glossary] : [];
    this.userCharacteristics = Array.isArray(doc?.userCharacteristics)
      ? [...doc.userCharacteristics]
      : [];
    this.isDirty = false;
  }

  setTextField(key: string, value: string): void {
    this.textFields = { ...this.textFields, [key]: value };
    this.isDirty = true;
  }

  async generateSection(teamSlug: string, key: SrsSectionKey): Promise<void> {
    this.generatingKeys = { ...this.generatingKeys, [key]: true };
    this.feedback = null;
    try {
      const res = await srsApi.aiGenerateSection(teamSlug, key);
      if (key === "glossary") {
        const parsed = parseAiStructuredArray(res.content, (obj) => {
          const term = String(obj.term ?? "").trim();
          const definition = String(obj.definition ?? "").trim();
          return term || definition ? { term, definition } : null;
        });
        this.glossary =
          parsed.length > 0 ? parsed : [{ term: "Istilah", definition: res.content }];
      } else if (key === "userCharacteristics") {
        const parsed = parseAiStructuredArray(res.content, (obj) => {
          const role = String(obj.role ?? "").trim();
          const description = String(obj.description ?? "").trim();
          return role || description ? { role, description } : null;
        });
        this.userCharacteristics =
          parsed.length > 0
            ? parsed
            : [{ role: "Pengguna", description: res.content }];
      } else {
        this.textFields = { ...this.textFields, [key]: res.content };
      }
      this.isDirty = true;
    } catch (err) {
      this.feedback = {
        type: "error",
        message:
          err instanceof Error
            ? err.message
            : "Gagal menghasilkan isi bagian dengan AI.",
      };
    } finally {
      this.generatingKeys = { ...this.generatingKeys, [key]: false };
    }
  }

  async save(teamSlug: string): Promise<void> {
    this.saving = true;
    this.feedback = null;
    try {
      const saved = await srsApi.upsert(teamSlug, {
        version: this.version.trim() || "1.0",
        purpose: this.textFields.purpose || null,
        scope: this.textFields.scope || null,
        glossary: this.glossary.filter((g) => g.term.trim() || g.definition.trim()),
        productPerspective: this.textFields.productPerspective || null,
        productFunctions: this.textFields.productFunctions || null,
        userCharacteristics: this.userCharacteristics.filter(
          (u) => u.role.trim() || u.description.trim(),
        ),
        generalConstraints: this.textFields.generalConstraints || null,
        uiRequirements: this.textFields.uiRequirements || null,
        hardwareInterface: this.textFields.hardwareInterface || null,
        softwareInterface: this.textFields.softwareInterface || null,
        commInterface: this.textFields.commInterface || null,
      });
      this.hydrate(saved);
      this.feedback = { type: "success", message: "Dokumen SRS berhasil disimpan." };
    } catch (err) {
      this.feedback = {
        type: "error",
        message:
          err instanceof Error ? err.message : "Gagal menyimpan dokumen SRS.",
      };
    } finally {
      this.saving = false;
    }
  }
}
