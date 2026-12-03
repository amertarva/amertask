import type { User } from "./auth";

export type IssueStatus =
  | "backlog"
  | "todo"
  | "in_progress"
  | "in_review"
  | "bug"
  | "done"
  | "cancelled";

export type IssuePriority = "urgent" | "high" | "medium" | "low";

export type IssueLabel =
  | "Frontend"
  | "Backend"
  | "Design"
  | "Bug"
  | "Feature"
  | "Enhancement"
  | "Integrations"
  | "Web development"
  | "Other";

export type IssueSortKey =
  | "priority"
  | "status"
  | "created_at"
  | "updated_at"
  | "title";

export type ViewMode = "list" | "kanban";

export const EXECUTION_STATUSES = [
  "TO DO",
  "PROSES",
  "REVIEW",
  "SELESAI",
  "TERKENDALA",
  "CANCELLED",
] as const;
export type ExecutionStatus = (typeof EXECUTION_STATUSES)[number];

export const PRIORITY_LEVELS = ["TINGGI", "SEDANG", "RENDAH"] as const;
export type PriorityLevel = (typeof PRIORITY_LEVELS)[number];

export interface IssueLink {
  id: string;
  label: string;
  url: string;
  type: "slack" | "github" | "figma" | "other";
}

export interface IssueComment {
  id: string;
  issueId: string;
  authorId: string;
  author?: User;
  content: string;
  createdAt: string;
  source?: "slack" | "email" | "manual";
}

export interface IssuePlanningMeta {
  id: string;
  issue_id: string;
  start_date?: string;
  due_date?: string;
  estimated_hours?: number;
  actual_hours?: number;
  plan_info?: string;
  target_user?: string;
  completed_at?: string;
  status?: string;
}

export interface Issue {
  id: string;
  number: number;
  teamId: string;
  teamSlug: string;
  title: string;
  description?: string;
  status: IssueStatus;
  priority: IssuePriority;
  labels: IssueLabel[];
  assigneeId?: string;
  assignee?: User;
  createdById: string;
  createdBy?: User;
  parentIssueId?: string;
  parentIssue?: Pick<Issue, "id" | "number" | "title" | "status">;
  subIssues?: Pick<Issue, "id" | "number" | "title" | "status">[];
  blockedBy?: Pick<Issue, "id" | "number" | "title">[];
  blocks?: Pick<Issue, "id" | "number" | "title">[];
  links?: IssueLink[];
  comments?: IssueComment[];
  createdAt: string;
  updatedAt: string;
  source?: "slack" | "email" | "manual" | "planning";
  isTriaged?: boolean;
  triageReason?: string;
  reason?: string;
  planInfo?: string;
  planning?: IssuePlanningMeta | null;
}

export interface IssueFilters {
  status?: IssueStatus[];
  priority?: IssuePriority[];
  labels?: IssueLabel[];
  assigneeId?: string;
  search?: string;
}

export interface IssueListParams {
  status?: string;
  priority?: string;
  labels?: string;
  assigneeId?: string;
  search?: string;
  sortBy?: string;
  sortDir?: "asc" | "desc";
  page?: number;
  limit?: number;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface IssueListResponse {
  issues: Issue[];
  pagination: PaginationMeta;
}

export interface CreateIssuePayload {
  title: string;
  description?: string;
  status?: string;
  priority?: string;
  labels?: string[];
  assigneeId?: string;
  parentIssueId?: string;
  source?: "slack" | "email" | "manual";
  isTriaged?: boolean;
  reason?: string;
  triageReason?: string;
  planInfo?: string;
}

export type UpdateIssuePayload = Partial<CreateIssuePayload>;

export interface TriageListResponse {
  issues: Issue[];
  total: number;
}

export interface TriageAcceptPayload {
  priority?: string;
  assigneeId?: string;
  labels?: string[];
}

export interface TriageDeclinePayload {
  reason?: string;
}

export interface InboxNotification {
  id: string;
  type: string;
  title: string;
  body?: string;
  issueId?: string;
  teamId?: string;
  isRead: boolean;
  createdAt: string;
}

export interface InboxResponse {
  notifications: InboxNotification[];
  unreadCount: number;
}

export interface AnalyticsSummary {
  totalIssues: number;
  openIssues: number;
  inProgress: number;
  completed: number;
  cancelled: number;
}

export interface AnalyticsResponse {
  summary: AnalyticsSummary;
  byStatus: Array<{ status: string; count: number }>;
  byPriority: Array<{ priority: string; count: number }>;
  byAssignee: Array<{
    userId: string;
    name: string;
    avatar?: string;
    initials: string;
    count: number;
  }>;
  completionTrend: Array<{ date: string; completed: number; created: number }>;
}
