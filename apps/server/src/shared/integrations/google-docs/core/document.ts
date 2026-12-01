import type { docs_v1 } from "@googleapis/docs";
import { getGoogleAuth } from "./auth";
import { extractParagraphText, getBodyEndIndex } from "./utils";
import type { MarkerPosition } from "./types";

let cachedDocsApi: typeof import("@googleapis/docs").docs | null = null;

async function loadDocsApi() {
  if (!cachedDocsApi) {
    const docsModule = await import("@googleapis/docs");
    cachedDocsApi = docsModule.docs;
  }
  return cachedDocsApi;
}

export async function getDocsClient() {
  const [docsApi, auth] = await Promise.all([loadDocsApi(), getGoogleAuth()]);
  return docsApi({ version: "v1", auth });
}

export function findMarkerPositions(
  content: docs_v1.Schema$StructuralElement[],
  startMarker: string,
  endMarker: string,
): MarkerPosition {
  let contentStartIndex = -1;
  let contentEndIndex = -1;

  for (const element of content) {
    if (!element.paragraph) continue;

    const text = extractParagraphText(element).trim();
    if (text === startMarker && contentStartIndex === -1) {
      contentStartIndex = element.endIndex ?? -1;
      continue;
    }

    if (text === endMarker && contentStartIndex !== -1) {
      contentEndIndex = element.startIndex ?? -1;
      break;
    }
  }

  return {
    found: contentStartIndex >= 0 && contentEndIndex >= contentStartIndex,
    contentStartIndex,
    contentEndIndex,
  };
}

export async function ensureSectionMarkers(params: {
  docs: docs_v1.Docs;
  documentId: string;
  startMarker: string;
  endMarker: string;
}): Promise<MarkerPosition> {
  const { docs, documentId, startMarker, endMarker } = params;

  const doc = await docs.documents.get({ documentId });
  const content = doc.data.body?.content ?? [];
  const existing = findMarkerPositions(content, startMarker, endMarker);
  if (existing.found) return existing;

  const insertIndex = getBodyEndIndex(content);

  await docs.documents.batchUpdate({
    documentId,
    requestBody: {
      requests: [
        {
          insertText: {
            location: { index: insertIndex },
            text: `\n\n${startMarker}\n${endMarker}\n\n`,
          },
        },
      ],
    },
  });

  const docAfterInsert = await docs.documents.get({ documentId });
  const contentAfterInsert = docAfterInsert.data.body?.content ?? [];
  const inserted = findMarkerPositions(
    contentAfterInsert,
    startMarker,
    endMarker,
  );

  if (!inserted.found) {
    throw new Error(
      "Tidak bisa membuat marker section di dokumen Google Docs. Pastikan service account memiliki akses edit.",
    );
  }

  return inserted;
}
