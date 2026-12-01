import { t, type Static } from "elysia";

export const RegisterBody = t.Object({
  name: t.String({ minLength: 1 }),
  email: t.String({ format: "email" }),
  password: t.String({ minLength: 6 }),
});

export const LoginBody = t.Object({
  email: t.String({ format: "email" }),
  password: t.String({ minLength: 1 }),
});

export const RefreshBody = t.Object({
  refreshToken: t.String(),
});

export type RegisterPayload = Static<typeof RegisterBody>;
export type LoginPayload = Static<typeof LoginBody>;
export type RefreshPayload = Static<typeof RefreshBody>;

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  avatar: string | null;
  initials: string;
}
