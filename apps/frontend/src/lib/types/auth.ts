export interface User {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  initials: string;
}

export interface UserTeamSummary {
  id: string;
  slug: string;
  name: string;
  role: string;
}

export interface UserWithTeams extends User {
  teams: UserTeamSummary[];
}

export interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface UpdateProfilePayload {
  name?: string;
  avatar?: string;
}

export interface UserActivity {
  activities: Array<{ date: string; count: number }>;
  stats: {
    totalLast30Days: number;
    currentStreak: number;
    dailyAverage: number;
  };
}
