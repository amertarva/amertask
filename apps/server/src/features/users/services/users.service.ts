import { errors } from "../../../shared/errors/app-error";
import {
  resolveCandidateUserIds,
  resolveExistingUserId,
} from "../../../shared/clients/user-identity";
import { getUserTeams } from "../../teams";
import { getUserCommitDatesForActivity } from "../../integrations";
import type { UpdateProfilePayload, UserRow } from "../models/users.model";
import {
  findUserById,
  findUserIssueCreatedDates,
  updateUserRow,
} from "../repositories/users.repository";

export async function getUserById(
  userId: string,
  email?: string,
): Promise<UserRow> {
  const resolvedUserId = await resolveExistingUserId(userId, email);
  const user = await findUserById(resolvedUserId);

  if (!user) {
    throw errors.notFound("User tidak ditemukan");
  }
  return user;
}

export async function getUserProfile(userId: string, email?: string) {
  const user = await getUserById(userId, email);
  const rawTeams = await getUserTeams(user.id, email);

  const teams = rawTeams.map((team) => ({
    id: team.id,
    slug: team.slug,
    name: team.name,
    avatar: team.avatar ?? null,
    role: team.role,
  }));

  return { ...user, teams };
}

export async function updateUserProfile(
  userId: string,
  updates: UpdateProfilePayload,
  email?: string,
): Promise<UserRow> {
  const resolvedUserId = await resolveExistingUserId(userId, email);
  const data = await updateUserRow(resolvedUserId, updates);

  if (!data) {
    throw errors.notFound("User tidak ditemukan");
  }
  return data;
}

export async function getUserActivity(
  userId: string,
  days = 365,
  email?: string,
) {
  const candidateUserIds = await resolveCandidateUserIds(userId, email);
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);

  const [rows, commitDates] = await Promise.all([
    findUserIssueCreatedDates(candidateUserIds, startDate.toISOString()),
    getUserCommitDatesForActivity(candidateUserIds, startDate.toISOString()),
  ]);
  const allDates = [
    ...rows.map((issue) => issue.created_at),
    ...commitDates,
  ];
  const activityMap = new Map<string, number>();

  for (const timestamp of allDates) {
    const date = new Date(timestamp).toISOString().split("T")[0];
    activityMap.set(date, (activityMap.get(date) ?? 0) + 1);
  }

  const activities = Array.from(activityMap.entries()).map(([date, count]) => ({
    date,
    count,
  }));

  const last30Days = new Date();
  last30Days.setDate(last30Days.getDate() - 30);
  const totalLast30Days = allDates.filter(
    (timestamp) => new Date(timestamp) >= last30Days,
  ).length;

  let currentStreak = 0;
  const today = new Date().toISOString().split("T")[0];
  const checkDate = new Date();

  while (currentStreak < 365) {
    const dateStr = checkDate.toISOString().split("T")[0];
    if (activityMap.has(dateStr)) {
      currentStreak++;
      checkDate.setDate(checkDate.getDate() - 1);
    } else if (dateStr === today) {
      checkDate.setDate(checkDate.getDate() - 1);
    } else {
      break;
    }
  }

  const dailyAverage = parseFloat((totalLast30Days / 30).toFixed(1));

  return {
    activities,
    stats: { totalLast30Days, currentStreak, dailyAverage },
  };
}
