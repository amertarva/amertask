export type SmartCommitStatus =
  | "backlog"
  | "todo"
  | "in_progress"
  | "in_review"
  | "bug"
  | "done";

export interface ParsedSmartCommit {
  issueNumbers: number[];
  targetStatus: SmartCommitStatus | null;
  loggedHours: number | null;
  comment: string | null;
  summary: string;
}

const STATUS_ALIASES: Record<string, SmartCommitStatus> = {
  backlog: "backlog",
  todo: "todo",
  "in-progress": "in_progress",
  in_progress: "in_progress",
  progress: "in_progress",
  wip: "in_progress",
  "in-review": "in_review",
  in_review: "in_review",
  review: "in_review",
  bug: "bug",
  done: "done",
  close: "done",
  closes: "done",
  closed: "done",
  fix: "done",
  fixes: "done",
  fixed: "done",
  resolve: "done",
  resolves: "done",
  resolved: "done",
};

const WORKDAY_HOURS = 8;

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function extractIssueNumbers(text: string, teamSlug?: string): number[] {
  if (!text) return [];

  // Match only TASK-xx or the specific team slug to avoid false positives like UTF-8 or HTTP-500.
  const prefixes = ["TASK"];
  const normalizedSlug = teamSlug?.trim().toUpperCase();
  if (normalizedSlug && normalizedSlug !== "TASK") {
    prefixes.push(escapeRegex(normalizedSlug));
  }

  const pattern = new RegExp(
    `(?:^|[^A-Za-z0-9])(?:${prefixes.join("|")})-(\\d+)(?![A-Za-z0-9])`,
    "gi",
  );

  const seen = new Set<number>();
  const numbers: number[] = [];

  for (const match of text.matchAll(pattern)) {
    const num = Number.parseInt(match[1], 10);
    if (Number.isFinite(num) && num > 0 && !seen.has(num)) {
      seen.add(num);
      numbers.push(num);
    }
  }

  return numbers;
}

export function parseDurationHours(raw: string): number | null {
  const tokenPattern = /(\d+(?:\.\d+)?)\s*(d|h|m)\b/gi;
  let totalMinutes = 0;
  let matched = false;

  for (const match of raw.matchAll(tokenPattern)) {
    const amount = Number.parseFloat(match[1]);
    const unit = match[2].toLowerCase();
    if (!Number.isFinite(amount) || amount <= 0) continue;

    matched = true;
    if (unit === "d") totalMinutes += amount * WORKDAY_HOURS * 60;
    else if (unit === "h") totalMinutes += amount * 60;
    else if (unit === "m") totalMinutes += amount;
  }

  if (!matched || totalMinutes <= 0) return null;
  return Math.round((totalMinutes / 60) * 100) / 100;
}

function extractTargetStatus(message: string): SmartCommitStatus | null {
  const tagPattern = /(?:^|\s)#([a-z][a-z0-9_-]*)\b/gi;
  let resolved: SmartCommitStatus | null = null;

  for (const match of message.matchAll(tagPattern)) {
    const key = match[1].toLowerCase();
    if (key in STATUS_ALIASES) {
      resolved = STATUS_ALIASES[key];
    }
  }

  return resolved;
}

function extractLoggedHours(message: string): number | null {
  const timeMatch = message.match(
    /(?:^|\s)#time\s+((?:\d+(?:\.\d+)?\s*[dhm]\b\s*)+)/i,
  );
  if (!timeMatch) return null;
  return parseDurationHours(timeMatch[1]);
}

function extractComment(message: string): string | null {
  const commentMatch = message.match(/(?:^|\s)#comment\s+([^\r\n]+)/i);
  if (!commentMatch) return null;

  const cleaned = commentMatch[1]
    .replace(/\s+#(?:time|comment|[a-z][a-z0-9_-]*)\b.*$/i, "")
    .trim();

  return cleaned.length > 0 ? cleaned : null;
}

export function parseSmartCommit(
  message: string,
  teamSlug?: string,
): ParsedSmartCommit {
  const normalized = message.trim();
  const firstLine = normalized.split(/\r?\n/, 1)[0]?.trim() ?? "";

  return {
    issueNumbers: extractIssueNumbers(normalized, teamSlug),
    targetStatus: extractTargetStatus(normalized),
    loggedHours: extractLoggedHours(normalized),
    comment: extractComment(normalized),
    summary: firstLine,
  };
}
