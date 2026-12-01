import { Elysia } from "elysia";
import { authPlugin } from "../../../shared/plugins/auth.plugin";
import * as UsersModel from "../models/users.model";
import {
  getUserActivity,
  getUserProfile,
  updateUserProfile,
} from "../services/users.service";

export const usersRoutes = new Elysia({ prefix: "/users", tags: ["Users"] })
  .use(authPlugin)
  .get(
    "/me",
    ({ currentUser }) => getUserProfile(currentUser.sub, currentUser.email),
    { auth: true },
  )
  .patch(
    "/me",
    ({ currentUser, body }) =>
      updateUserProfile(currentUser.sub, body, currentUser.email),
    {
      auth: true,
      body: UsersModel.UpdateProfileBody,
    },
  )
  .get(
    "/me/activity",
    ({ currentUser, query }) => {
      const parsedDays = parseInt(query.days || "365", 10);
      const days = Number.isNaN(parsedDays) ? 365 : parsedDays;
      return getUserActivity(currentUser.sub, days, currentUser.email);
    },
    {
      auth: true,
      query: UsersModel.ActivityQuery,
    },
  );
