import { Elysia } from "elysia";
import { authPlugin } from "../../../shared/plugins/auth.plugin";
import * as AuthModel from "../models/auth.model";
import {
  loginUser,
  refreshUserTokens,
  registerUser,
} from "../services/auth.service";

export const authRoutes = new Elysia({ prefix: "/auth", tags: ["Auth"] })
  .use(authPlugin)
  .post("/register", ({ body }) => registerUser(body), {
    body: AuthModel.RegisterBody,
  })
  .post("/login", ({ body }) => loginUser(body), {
    body: AuthModel.LoginBody,
  })
  .post("/refresh", ({ body }) => refreshUserTokens(body.refreshToken), {
    body: AuthModel.RefreshBody,
  })
  .post("/logout", () => ({ message: "Logout berhasil" }), { auth: true });
