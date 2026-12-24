import { describe, expect, it } from "@jest/globals";
import type { Task } from "@/types";
import { positionTimelineTasks } from "@/utils/positionTimelineTasks";
import { snapTimelineMinute, shouldUseTimelineLongPress } from "@/components/task/TaskTimelineGrid";

function makeTask(overrides: Partial<Task>): Task {
  return {
    id: "task-1",
    title: "Test task",
    listId: "list-1",
    completed: false,
    dueDate: "2026-11-10",
    dueTime: null,
    startTime: null,
    endTime: null,
    priority: "C",
    repeat: "none",
    repeatDays: [],
    repeatEndDate: null,
    status: "tomorrow",
    hasRepeatIcon: false,
    links: [],
    ...overrides,
  };
}

describe("positionTimelineTasks", () => {
  it("positions tasks with a start time even when dueTime is missing", () => {
    const task = makeTask({ startTime: "10:30", endTime: "11:15" });

    expect(positionTimelineTasks([task])).toEqual([
      expect.objectContaining({
        task,
        start: 630,
        end: 675,
        lane: 0,
        laneCount: 1,
      }),
    ]);
  });

  it("leaves date-only tasks for the all-day timeline section", () => {
    expect(positionTimelineTasks([makeTask({})])).toEqual([]);
  });

  it("snaps dragged timeline positions to 15-minute increments", () => {
    expect(snapTimelineMinute(638)).toBe(645);
    expect(snapTimelineMinute(661)).toBe(660);
  });

  it("uses long press activation for touch and pen pointers", () => {
    expect(shouldUseTimelineLongPress("touch")).toBe(true);
    expect(shouldUseTimelineLongPress("pen")).toBe(true);
    expect(shouldUseTimelineLongPress("mouse")).toBe(false);
  });
});
