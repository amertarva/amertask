import type { PaginationMeta } from "./issue";

export const PLANNING_STATUSES = ["To Do", "In Progress", "Done"] as const;
export type PlanningStatus = (typeof PLANNING_STATUSES)[number];

export type StandalonePlanningStatus =
  | "planned"
  | "in_execution"
  | "completed"
  | "cancelled";

export interface IssuePlanningData {
  issueId: string;
  startDate?: string | null;
  dueDate?: string | null;
  estimatedHours?: number;
  planInfo?: string;
  targetUser?: string;
}

export interface IssuePlanning extends IssuePlanningData {
  id: string;
  actualHours?: number;
  completedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface StandalonePlanning {
  id: string;
  team_id: string;
  number: number;
  title: string;
  description?: string;
  priority: string;
  assignee_id?: string;
  status: StandalonePlanningStatus;
  start_date?: string;
  due_date?: string;
  estimated_hours?: number;
  plan_info?: string;
  target_user?: string;
  issue_id?: string | null;
  created_at: string;
  updated_at: string;
  assignee?: {
    id: string;
    name: string;
    avatar?: string;
    initials?: string;
  };
  issue?: {
    id: string;
    number: number;
    status: string;
  };
}

export interface CreatePlanningPayload {
  title: string;
  description?: string;
  priority?: string;
  assigneeId?: string;
  startDate?: string;
  dueDate?: string;
  estimatedHours?: number;
  planInfo?: string;
}

export interface UpdatePlanningPayload extends Partial<CreatePlanningPayload> {
  status?: StandalonePlanningStatus;
}

export interface ListPlanningsParams {
  status?: string;
  priority?: string;
  assigneeId?: string;
  search?: string;
  sortBy?: string;
  sortDir?: "asc" | "desc";
  page?: number;
  limit?: number;
}

export interface ListPlanningsResponse {
  plannings: StandalonePlanning[];
  pagination: PaginationMeta;
}

export interface PromotePlanningResponse {
  message: string;
  issue: {
    id: string;
    number: number;
    title: string;
    status: string;
    planning: StandalonePlanning;
  };
}

export interface GraphNode {
  id: string;
  number: number;
  title: string;
  status: string;
  priority: string;
  start_date: string | null;
  due_date: string | null;
  estimated_hours: number;
  assignee?: { name: string; initials: string; avatar?: string };
}

export interface GraphEdge {
  issue_id: string;
  depends_on: string;
  type: string;
  lag_days: number;
}

export interface ScheduleResult {
  taskId: string;
  newStartDate: string;
  newDueDate: string;
  shifted: boolean;
  shiftDays: number;
}

export interface ScheduleOutput {
  results: ScheduleResult[];
  criticalPath: string[];
}
