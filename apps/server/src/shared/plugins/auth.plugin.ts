import { Elysia } from "elysia";
import { verifyJWT, type JWTPayload } from "../clients/jwt";
import { errors } from "../errors/app-error";

export async function authenticateHeader(
  authHeader?: string,
): Promise<JWTPayload> {
  if (!authHeader?.startsWith("Bearer ")) {
    throw errors.unauthorized("Token tidak ditemukan");
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    throw errors.unauthorized("Format token tidak valid");
  }

  try {
    return await verifyJWT(token);
  } catch {
    throw errors.unauthorized("Token tidak valid atau kedaluwarsa");
  }
}

export const authPlugin = new Elysia({ name: "auth-plugin" }).macro({
  auth: {
    async resolve({ headers }) {
      const currentUser = await authenticateHeader(headers.authorization);
      return { currentUser };
    },
  },
});
