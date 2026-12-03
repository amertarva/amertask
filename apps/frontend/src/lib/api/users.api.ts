import { apiClient } from "./http";
import type {
  UpdateProfilePayload,
  UserActivity,
  UserWithTeams,
} from "$lib/types";

export const usersApi = {
  getMe: (): Promise<UserWithTeams> => apiClient<UserWithTeams>("/users/me"),

  updateMe: (payload: UpdateProfilePayload): Promise<UserWithTeams> =>
    apiClient<UserWithTeams>("/users/me", {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  getUserActivity: (): Promise<UserActivity> =>
    apiClient<UserActivity>("/users/me/activity"),
};
