export type {
  PlanningItem,
  BacklogItem,
  ExecutionItem,
  RequirementItem,
  MarkerPosition,
  ServiceAccountConfig,
  SrsExportDocument,
} from "./core/types";

export type { ExportType } from "./core/constants";
export {
  MARKERS,
  BACKLOG_SUBSECTION_MARKERS,
  TABLE_COLORS,
} from "./core/constants";

export {
  extractDocumentId,
  toIndonesianDateTime,
  toIndonesianDate,
  fmtStatus,
  fmtPriority,
} from "./core/utils";

export { getGoogleAuth } from "./core/auth";

export {
  TAB_NAMES,
  getDocumentTabs,
  getOrCreateTab,
  clearTabContent,
  writeToTab,
} from "./core/tabs";

export {
  getDocsClient,
  findMarkerPositions,
  ensureSectionMarkers,
} from "./core/document";

import { exportPlanning } from "./writers/planning";
import { exportBacklog } from "./writers/backlog";
import { exportExecution } from "./writers/execution";
import { exportRequirements } from "./writers/requirements";
import { exportSrs } from "./writers/srs";
import { extractDocumentId } from "./core/utils";

export const googleDocsService = {
  extractDocumentId,
  exportPlanning,
  exportBacklog,
  exportExecution,
  exportRequirements,
  exportSrs,
};
