import { Elysia } from "elysia";
import { authPlugin } from "../../../shared/plugins/auth.plugin";
import { teamAccessPlugin } from "../../../shared/plugins/team-access.plugin";
import * as PlanningModel from "../models/planning.model";
import {
  createPlanning,
  deleteIssuePlanning,
  deletePlanning,
  getIssuePlanning,
  getPlanningByNumber,
  listPlannings,
  promotePlanningToExecution,
  updatePlanning,
  upsertIssuePlanning,
} from "../services/planning.service";

export const planningRoutes = new Elysia({ tags: ["Planning"] })
  .use(authPlugin)
  .use(teamAccessPlugin)
  .group("/issues/:id/planning", (app) =>
    app
      .post(
        "/",
        ({ params, body, currentUser }) =>
          upsertIssuePlanning(params.id, currentUser, body),
        {
          auth: true,
          body: PlanningModel.IssuePlanningUpsertBody,
        },
      )
      .get(
        "/",
        ({ params, currentUser }) => getIssuePlanning(params.id, currentUser),
        { auth: true },
      )
      .delete(
        "/",
        ({ params, currentUser }) =>
          deleteIssuePlanning(params.id, currentUser),
        { auth: true },
      ),
  )
  .group("/teams/:teamSlug/plannings", (app) =>
    app
      .get("/", ({ teamId, query }) => listPlannings(teamId, query), {
        teamAccess: true,
        query: PlanningModel.PlanningListQuery,
      })
      .post(
        "/",
        async ({ teamId, body, set }) => {
          const planning = await createPlanning(teamId, body);
          set.status = 201;
          return planning;
        },
        {
          teamAccess: true,
          body: PlanningModel.CreatePlanningBody,
        },
      )
      .get(
        "/:number",
        ({ teamId, params }) =>
          getPlanningByNumber(teamId, parseInt(params.number, 10)),
        { teamAccess: true },
      )
      .patch(
        "/:planningId",
        ({ teamId, params, body }) =>
          updatePlanning(teamId, params.planningId, body),
        {
          teamAccess: true,
          body: PlanningModel.UpdatePlanningBody,
        },
      )
      .delete(
        "/:planningId",
        ({ teamId, params }) => deletePlanning(teamId, params.planningId),
        { teamAccess: true },
      )
      .post(
        "/:planningId/promote",
        ({ teamId, params, currentUser }) =>
          promotePlanningToExecution(
            teamId,
            params.planningId,
            currentUser.sub,
          ),
        { teamAccess: true },
      ),
  );
