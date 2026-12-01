import { t, type Static } from "elysia";

export const UpdateProfileBody = t.Object({
  name: t.Optional(t.String({ minLength: 1 })),
  avatar: t.Optional(t.String()),
});

export const ActivityQuery = t.Object({
  days: t.Optional(t.String()),
});

export type UpdateProfilePayload = Static<typeof UpdateProfileBody>;
export type ActivityQueryType = Static<typeof ActivityQuery>;

export interface UserRow {
  id: string;
  name: string;
  email: string;
  avatar: string | null;
  initials: string;
  created_at: string;
  updated_at: string;
}
