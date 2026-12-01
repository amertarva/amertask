import { Elysia } from "elysia";
import { teamAccessPlugin } from "../../../shared/plugins/team-access.plugin";
import * as SchedulingModel from "../models/scheduling.model";
import {
  addDependency,
  getTeamScheduleGraph,
  removeDependency,
  rescheduleFromTask,
} from "../services/scheduling.service";

export const schedulingRoutes = new Elysia({
  prefix: "/teams/:teamSlug",
  tags: ["Scheduling"],
})
  .use(teamAccessPlugin)
  .get("/graph", ({ teamId }) => getTeamScheduleGraph(teamId), {
    teamAccess: true,
  })
  .post(
    "/schedule",
    ({ teamId, body }) =>
      rescheduleFromTask({
        teamId,
        changedTaskId: body.taskId,
        newStartDate: new Date(body.startDate),
        newDueDate: new Date(body.dueDate),
      }),
    {
      teamAccess: true,
      body: SchedulingModel.RescheduleBody,
    },
  )
  .post(
    "/dependencies",
    ({ body }) =>
      addDependency(body.issueId, body.dependsOnId, body.lagDays ?? 0),
    {
      teamAccess: true,
      body: SchedulingModel.DependencyBody,
    },
  )
  .delete(
    "/dependencies",
    ({ body }) => removeDependency(body.issueId, body.dependsOnId),
    {
      teamAccess: true,
      body: SchedulingModel.RemoveDependencyBody,
    },
  );
