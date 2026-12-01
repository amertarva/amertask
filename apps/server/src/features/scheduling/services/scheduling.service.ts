import { AppError } from "../../../shared/errors/app-error";
import { autoSchedule, type TaskNode } from "../engine/scheduling.engine";
import {
  deleteDependencyRow,
  findAllDependencies,
  findAllLinkedPlanningRows,
  findDependenciesByIssueIds,
  findGraphIssuesForTeam,
  findPlanningRowsByIssueIds,
  findTeamIssueStatuses,
  hasCircularDependencyRpc,
  insertDependencyRow,
  upsertScheduleDates,
} from "../repositories/scheduling.repository";

export async function getTeamScheduleGraph(teamId: string) {
  // Show all linked issue_planning entries regardless of issue status.
  const planningData = await findAllLinkedPlanningRows();
  if (planningData.length === 0) {
    return { nodes: [], edges: [] };
  }

  const issuesData = await findGraphIssuesForTeam(
    teamId,
    planningData.map((p) => p.issue_id),
  );
  const planningMap = new Map(planningData.map((p) => [p.issue_id, p]));

  const nodes = issuesData.map((issue) => {
    const planning = planningMap.get(issue.id);
    return {
      id: issue.id,
      number: issue.number,
      title: issue.title,
      status: issue.status,
      priority: issue.priority,
      assignee: issue.assignee,
      start_date: planning?.start_date ?? null,
      due_date: planning?.due_date ?? null,
      estimated_hours: planning?.estimated_hours ?? 0,
    };
  });

  if (nodes.length === 0) {
    return { nodes: [], edges: [] };
  }

  const edges = await findDependenciesByIssueIds(nodes.map((n) => n.id));
  return { nodes, edges };
}

export async function getTasksWithDependencies(
  teamId: string,
): Promise<Map<string, TaskNode>> {
  const issueList = await findTeamIssueStatuses(teamId);
  const planningList = await findPlanningRowsByIssueIds(
    issueList.map((i) => i.id),
  );
  const planningMap = new Map(planningList.map((p) => [p.issue_id, p]));
  const deps = await findAllDependencies();

  const depsMap = new Map<
    string,
    Array<{ dependsOn: string; lagDays: number }>
  >();
  for (const dep of deps) {
    const list = depsMap.get(dep.issue_id) ?? [];
    list.push({ dependsOn: dep.depends_on, lagDays: dep.lag_days ?? 0 });
    depsMap.set(dep.issue_id, list);
  }

  const taskMap = new Map<string, TaskNode>();
  for (const issue of issueList) {
    const planning = planningMap.get(issue.id);
    const issueDeps = depsMap.get(issue.id) ?? [];
    taskMap.set(issue.id, {
      id: issue.id,
      startDate: planning?.start_date ? new Date(planning.start_date) : null,
      dueDate: planning?.due_date ? new Date(planning.due_date) : null,
      estimatedHours: planning?.estimated_hours ?? 0,
      status: issue.status,
      dependsOn: issueDeps.map((d) => d.dependsOn),
      lagDays: issueDeps[0]?.lagDays ?? 0,
    });
  }

  return taskMap;
}

export async function rescheduleFromTask(params: {
  teamId: string;
  changedTaskId: string;
  newStartDate: Date;
  newDueDate: Date;
}) {
  const { teamId, changedTaskId, newStartDate, newDueDate } = params;

  const taskMap = await getTasksWithDependencies(teamId);
  const output = autoSchedule(taskMap, changedTaskId, newStartDate, newDueDate);

  if (output.conflicts.length > 0) {
    throw new AppError(422, "SCHEDULE_CONFLICT", output.conflicts[0].message);
  }

  for (const r of output.results) {
    const upsertError = await upsertScheduleDates(
      r.taskId,
      r.newStartDate.toISOString().split("T")[0],
      r.newDueDate.toISOString().split("T")[0],
    );
    if (upsertError) {
      console.error(
        "[scheduling] Error upserting issue_planning:",
        upsertError.message,
      );
    }
  }

  return output;
}

export async function addDependency(
  issueId: string,
  dependsOnId: string,
  lagDays = 0,
) {
  const isCircular = await hasCircularDependencyRpc(issueId, dependsOnId);
  if (isCircular) {
    throw new AppError(
      422,
      "DEPENDENCY_ERROR",
      "Circular dependency terdeteksi — tidak bisa menambahkan relasi ini",
    );
  }

  await insertDependencyRow(issueId, dependsOnId, lagDays);
  return { message: "Dependency berhasil ditambahkan" };
}

export async function removeDependency(issueId: string, dependsOnId: string) {
  await deleteDependencyRow(issueId, dependsOnId);
  return { message: "Dependency berhasil dihapus" };
}
