import { t, type Static } from "elysia";

export interface SrsRow {
  id: string;
  team_id: string;
  version: string;
  purpose: string | null;
  scope: string | null;
  glossary: Array<{ term: string; definition: string }> | null;
  product_perspective: string | null;
  product_functions: string | null;
  user_characteristics: Array<{ role: string; description: string }> | null;
  general_constraints: string | null;
  ui_requirements: string | null;
  hardware_interface: string | null;
  software_interface: string | null;
  comm_interface: string | null;
  created_by_id: string | null;
  updated_by_id: string | null;
  created_at: string;
  updated_at: string;
  google_docs_url: string | null;
}

export interface SrsDocument {
  id: string;
  teamId: string;
  version: string;
  purpose: string | null;
  scope: string | null;
  glossary: Array<{ term: string; definition: string }>;
  productPerspective: string | null;
  productFunctions: string | null;
  userCharacteristics: Array<{ role: string; description: string }>;
  generalConstraints: string | null;
  uiRequirements: string | null;
  hardwareInterface: string | null;
  softwareInterface: string | null;
  commInterface: string | null;
  createdById: string | null;
  updatedById: string | null;
  createdAt: string;
  updatedAt: string;
  googleDocsUrl: string | null;
}

export const UpsertSrsBody = t.Object({
  version: t.Optional(t.String()),
  purpose: t.Optional(t.Union([t.String(), t.Null()])),
  scope: t.Optional(t.Union([t.String(), t.Null()])),
  glossary: t.Optional(
    t.Array(t.Object({ term: t.String(), definition: t.String() })),
  ),
  productPerspective: t.Optional(t.Union([t.String(), t.Null()])),
  productFunctions: t.Optional(t.Union([t.String(), t.Null()])),
  userCharacteristics: t.Optional(
    t.Array(t.Object({ role: t.String(), description: t.String() })),
  ),
  generalConstraints: t.Optional(t.Union([t.String(), t.Null()])),
  uiRequirements: t.Optional(t.Union([t.String(), t.Null()])),
  hardwareInterface: t.Optional(t.Union([t.String(), t.Null()])),
  softwareInterface: t.Optional(t.Union([t.String(), t.Null()])),
  commInterface: t.Optional(t.Union([t.String(), t.Null()])),
});

export const CopySrsDocsBody = t.Object({
  googleDocsUrl: t.Optional(t.String()),
});

export type UpsertSrsPayload = Static<typeof UpsertSrsBody>;
