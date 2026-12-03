import { describe, expect, it } from "bun:test";
import {
  extractIssueNumbers,
  parseDurationHours,
  parseSmartCommit,
} from "../src/features/integrations/parsers/smart-commit.parser";

describe("smart commit parser", () => {
  it("extracts TASK-xx and team slug issue numbers while ignoring technical codes", () => {
    const message =
      "feat: perbaikan UTF-8 dan HTTP-500 untuk TASK-12 serta AMER-7 (duplikat task-12)";
    expect(extractIssueNumbers(message, "AMER")).toEqual([12, 7]);
  });

  it("extracts issue numbers from git branch names and PR titles", () => {
    expect(extractIssueNumbers("refs/heads/feat/TASK-42-auth-oauth", "WEB")).toEqual([
      42,
    ]);
    expect(extractIssueNumbers("[WEB-9] Integrasi Discord Webhook", "WEB")).toEqual([
      9,
    ]);
  });

  it("ignores zero or unrelated prefixes", () => {
    expect(extractIssueNumbers("chore: bump SHA-256 and TASK-0", "AMER")).toEqual(
      [],
    );
  });

  it("parses Jira-style #time durations into decimal hours", () => {
    expect(parseDurationHours("2h 30m")).toBe(2.5);
    expect(parseDurationHours("1d 2h")).toBe(10);
    expect(parseDurationHours("45m")).toBe(0.75);
    expect(parseDurationHours("1.5h")).toBe(1.5);
    expect(parseDurationHours("invalid")).toBeNull();
  });

  it("parses full smart commit with status transition, time log, and comment", () => {
    const parsed = parseSmartCommit(
      "TASK-15 slicing halaman integrasi #in-review #time 2h 30m #comment Siap dicek tim QA",
      "AMER",
    );

    expect(parsed.issueNumbers).toEqual([15]);
    expect(parsed.targetStatus).toBe("in_review");
    expect(parsed.loggedHours).toBe(2.5);
    expect(parsed.comment).toBe("Siap dicek tim QA");
    expect(parsed.summary).toBe(
      "TASK-15 slicing halaman integrasi #in-review #time 2h 30m #comment Siap dicek tim QA",
    );
  });

  it("maps #done and #fixes aliases to done status", () => {
    expect(parseSmartCommit("TASK-3 beres #done").targetStatus).toBe("done");
    expect(parseSmartCommit("TASK-4 validasi #fixes").targetStatus).toBe("done");
    expect(parseSmartCommit("TASK-5 mulai #in-progress").targetStatus).toBe(
      "in_progress",
    );
  });

  it("strips trailing smart commands after #comment", () => {
    const parsed = parseSmartCommit(
      "TASK-21 refactor query #comment Perlu index baru #time 1h #done",
    );
    expect(parsed.comment).toBe("Perlu index baru");
    expect(parsed.loggedHours).toBe(1);
    expect(parsed.targetStatus).toBe("done");
  });
});
