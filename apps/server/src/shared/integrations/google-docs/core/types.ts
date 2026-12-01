export interface PlanningItem {
  id: string;
  number: number;
  teamSlug: string;
  title: string;
  description?: string;
  planInfo?: string;
  assignedUser?: string;
  status: string;
  priority: string;
  createdBy?: string;
  startDate?: string;
  dueDate?: string;
  estimatedHours?: number;
}

export interface BacklogItem {
  id: string;
  number: number;
  teamSlug: string;
  title: string;
  description?: string;
  targetUser?: string;
  priority: string;
  reason?: string;
}

export interface ExecutionItem {
  id: string;
  number: number;
  teamSlug: string;
  title: string;
  assignedUser?: string;
  status: string;
  notes?: string;
  updatedAt: string;
}

export interface RequirementItem {
  id: string;
  type: "FR" | "NFR";
  description: string;
  priority: string;
  acceptanceCriteria?: string;
  nfrCategory?: string;
  createdAt: string;
  issue?: { id: string; number: number; title: string } | null;
}

export interface MarkerPosition {
  found: boolean;
  contentStartIndex: number;
  contentEndIndex: number;
}

export interface ServiceAccountConfig {
  clientEmail: string;
  privateKey: string;
  projectId?: string;
}

export interface SrsExportDocument {
  purpose?: string | null;
  scope?: string | null;
  glossary?: Array<{ term?: string; definition?: string }> | null;
  product_perspective?: string | null;
  product_functions?: string | null;
  user_characteristics?: Array<{ role?: string; description?: string }> | null;
  general_constraints?: string | null;
  ui_requirements?: string | null;
  hardware_interface?: string | null;
  software_interface?: string | null;
  comm_interface?: string | null;
}
