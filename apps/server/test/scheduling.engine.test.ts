import { describe, expect, it } from "bun:test";
import {
  autoSchedule,
  findCriticalPath,
  topologicalSort,
  type TaskNode,
} from "../src/features/scheduling";

function makeTask(partial: Partial<TaskNode> & { id: string }): TaskNode {
  return {
    startDate: null,
    dueDate: null,
    estimatedHours: 8,
    status: "todo",
    dependsOn: [],
    lagDays: 0,
    ...partial,
  };
}

describe("scheduling engine", () => {
  it("orders tasks topologically based on dependencies", () => {
    const tasks = new Map<string, TaskNode>([
      ["c", makeTask({ id: "c", dependsOn: ["b"] })],
      ["b", makeTask({ id: "b", dependsOn: ["a"] })],
      ["a", makeTask({ id: "a", dependsOn: [] })],
    ]);

    const sorted = topologicalSort(tasks);
    expect(sorted).toEqual(["a", "b", "c"]);
  });

  it("detects circular dependencies and reports conflict", () => {
    const tasks = new Map<string, TaskNode>([
      [
        "a",
        makeTask({
          id: "a",
          startDate: new Date("2026-06-01"),
          dueDate: new Date("2026-06-02"),
          dependsOn: ["b"],
        }),
      ],
      [
        "b",
        makeTask({
          id: "b",
          startDate: new Date("2026-06-03"),
          dueDate: new Date("2026-06-04"),
          dependsOn: ["a"],
        }),
      ],
    ]);

    expect(topologicalSort(tasks)).toBeNull();

    const output = autoSchedule(
      tasks,
      "a",
      new Date("2026-06-01"),
      new Date("2026-06-03"),
    );
    expect(output.conflicts.length).toBe(1);
    expect(output.conflicts[0].message).toContain("Circular dependency");
  });

  it("identifies critical path across branching tasks", () => {
    const tasks = new Map<string, TaskNode>([
      ["a", makeTask({ id: "a", estimatedHours: 16, dependsOn: [] })],
      ["b", makeTask({ id: "b", estimatedHours: 24, dependsOn: ["a"] })],
      ["c", makeTask({ id: "c", estimatedHours: 8, dependsOn: ["a"] })],
      ["d", makeTask({ id: "d", estimatedHours: 8, dependsOn: ["b", "c"] })],
    ]);

    const sorted = topologicalSort(tasks);
    expect(sorted).not.toBeNull();

    const criticalPath = findCriticalPath(tasks, sorted!);
    expect(criticalPath).toEqual(["a", "b", "d"]);
  });

  it("propagates schedule shifts skipping weekends", () => {
    // 2026-06-05 is Friday; next business day after Friday must be Monday 2026-06-08.
    const tasks = new Map<string, TaskNode>([
      [
        "a",
        makeTask({
          id: "a",
          startDate: new Date("2026-06-01"),
          dueDate: new Date("2026-06-03"),
          estimatedHours: 16,
          dependsOn: [],
        }),
      ],
      [
        "b",
        makeTask({
          id: "b",
          startDate: new Date("2026-06-04"),
          dueDate: new Date("2026-06-05"),
          estimatedHours: 8,
          dependsOn: ["a"],
        }),
      ],
    ]);

    const output = autoSchedule(
      tasks,
      "a",
      new Date("2026-06-03"),
      new Date("2026-06-05"),
    );

    expect(output.conflicts).toEqual([]);
    const shiftedB = output.results.find((r) => r.taskId === "b");
    expect(shiftedB).toBeDefined();
    expect(shiftedB!.newStartDate.toISOString().split("T")[0]).toBe(
      "2026-06-08",
    );
    expect(shiftedB!.shifted).toBe(true);
    expect(output.criticalPath).toEqual(["a", "b"]);
  });
});
