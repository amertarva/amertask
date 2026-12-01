import { errors } from "../../../shared/errors/app-error";
import { generateTokens, verifyJWT } from "../../../shared/clients/jwt";
import type {
  AuthUser,
  LoginPayload,
  RegisterPayload,
} from "../models/auth.model";
import {
  createSupabaseAuthUser,
  deleteSupabaseAuthUser,
  findAuthUserByEmail,
  findAuthUserById,
  findAuthUserIdByEmail,
  insertAuthUserProfile,
  signInWithSupabasePassword,
} from "../repositories/auth.repository";

export async function hashPassword(plain: string): Promise<string> {
  return Bun.password.hash(plain, { algorithm: "bcrypt", cost: 10 });
}

export async function verifyPassword(
  plain: string,
  hashed: string,
): Promise<boolean> {
  return Bun.password.verify(plain, hashed);
}

function formatAuthUser(user: AuthUser): AuthUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    avatar: user.avatar,
    initials: user.initials,
  };
}

export async function registerUser(payload: RegisterPayload) {
  const { name, email, password } = payload;

  const existing = await findAuthUserIdByEmail(email);
  if (existing) {
    throw errors.conflict("Email sudah terdaftar");
  }

  const hashedPassword = await hashPassword(password);
  const { data: authUser, error: authError } = await createSupabaseAuthUser(
    email,
    hashedPassword,
  );

  if (authError || !authUser.user) {
    throw errors.internal(
      `Gagal membuat akun: ${authError?.message || "Unknown error"}`,
    );
  }

  const { data: profile, error: profileError } = await insertAuthUserProfile({
    id: authUser.user.id,
    name,
    email,
  });

  if (profileError || !profile) {
    await deleteSupabaseAuthUser(authUser.user.id);
    throw errors.internal(
      profileError
        ? `Gagal membuat user profile: ${profileError.message}. Hint: Check RLS policies on users table.`
        : "Gagal membuat user profile: No data returned",
    );
  }

  const formattedUser = formatAuthUser(profile);
  const tokens = await generateTokens(formattedUser);

  return {
    user: formattedUser,
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
  };
}

async function resolveOrCreateProfile(
  authUserId: string,
  email: string,
): Promise<AuthUser> {
  const userById = await findAuthUserById(authUserId);
  if (userById) return userById;

  const userByEmail = await findAuthUserByEmail(email);
  if (userByEmail) {
    // Keep auth.users ID authoritative when legacy profile rows differ.
    return { ...userByEmail, id: authUserId };
  }

  const { data: newUser, error: createError } = await insertAuthUserProfile({
    id: authUserId,
    name: email.split("@")[0] || "User",
    email,
  });

  if (createError) {
    const retryUser = await findAuthUserByEmail(email);
    if (retryUser) return retryUser;
    throw errors.internal(`Gagal membuat profil user: ${createError.message}`);
  }

  if (!newUser) {
    throw errors.internal("Gagal membuat profil user: No data returned");
  }

  return newUser;
}

export async function loginUser(payload: LoginPayload) {
  const { email, password } = payload;

  const { data, error } = await signInWithSupabasePassword(email, password);
  if (error || !data.user) {
    throw errors.unauthorized("Email atau password salah");
  }

  const profile = await resolveOrCreateProfile(
    data.user.id,
    data.user.email ?? email,
  );
  const formattedUser = formatAuthUser(profile);
  const tokens = await generateTokens(formattedUser);

  return {
    user: formattedUser,
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
  };
}

export async function refreshUserTokens(refreshToken: string) {
  let payload;
  try {
    payload = await verifyJWT(refreshToken);
  } catch {
    throw errors.unauthorized("Refresh token tidak valid atau kedaluwarsa");
  }

  const tokens = await generateTokens({
    id: payload.sub,
    email: payload.email,
    name: payload.name,
  });

  return {
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
  };
}
