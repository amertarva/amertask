import { supabase } from "../../../shared/clients/supabase";

export interface BacklogContextRow {
  number: number;
  title: string;
  description: string | null;
  priority: string;
}

export interface PlanningContextRow {
  number: number;
  title: string;
  planning: { start_date?: string | null; due_date?: string | null } | null;
}

export interface ExecutionContextRow {
  number: number;
  title: string;
  status: string;
}

export interface RequirementContextRow {
  code: string;
  description: string;
  priority: string;
  nfr_category?: string | null;
}

export async function findTeamContextForSrsAi(teamId: string) {
  const [backlogRes, planningRes, executionRes, frRes, nfrRes] =
    await Promise.all([
      supabase
        .from("issues")
        .select("number, title, description, priority, labels")
        .eq("team_id", teamId)
        .eq("is_triaged", true)
        .not("status", "in", '("cancelled")')
        .order("number")
        .limit(30)
        .returns<BacklogContextRow[]>(),

      supabase
        .from("issues")
        .select(
          "number, title, planning:issue_planning(start_date, due_date, plan_info)",
        )
        .eq("team_id", teamId)
        .in("status", ["backlog", "todo"])
        .limit(20)
        .returns<PlanningContextRow[]>(),

      supabase
        .from("issues")
        .select("number, title, status")
        .eq("team_id", teamId)
        .in("status", ["in_progress", "in_review", "done"])
        .limit(20)
        .returns<ExecutionContextRow[]>(),

      supabase
        .from("requirements")
        .select("code, description, priority")
        .eq("team_id", teamId)
        .eq("type", "FR")
        .limit(20)
        .returns<RequirementContextRow[]>(),

      supabase
        .from("requirements")
        .select("code, description, priority, nfr_category")
        .eq("team_id", teamId)
        .eq("type", "NFR")
        .limit(20)
        .returns<RequirementContextRow[]>(),
    ]);

  return {
    backlog: backlogRes.data ?? [],
    planning: planningRes.data ?? [],
    execution: executionRes.data ?? [],
    fr: frRes.data ?? [],
    nfr: nfrRes.data ?? [],
  };
}
