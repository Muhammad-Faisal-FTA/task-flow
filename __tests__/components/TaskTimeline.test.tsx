import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, jest } from "@jest/globals";
import type { Task } from "@/types";
import { TaskTimeline } from "@/components/task/TaskTimeline";

function makeTask(overrides: Partial<Task>): Task {
  return {
    id: "task-1",
    title: "Previous day task",
    listId: "list-1",
    completed: false,
    dueDate: "2026-11-08",
    dueTime: null,
    startTime: null,
    endTime: null,
    priority: "C",
    repeat: "none",
    repeatDays: [],
    repeatEndDate: null,
    status: "overdue",
    hasRepeatIcon: false,
    links: [],
    ...overrides,
  };
}

describe("TaskTimeline", () => {
  it("shows tasks for the previous day when navigating backward", () => {
    render(
      <TaskTimeline
        tasks={[
          makeTask({}),
          makeTask({
            id: "today-task",
            title: "Today task",
            dueDate: "2026-11-09",
            status: "today",
          }),
        ]}
        onTaskClick={jest.fn()}
        onToggle={jest.fn(async () => {})}
        isToggling={() => false}
        date="2026-11-09"
        lists={[]}
        selectedListId={null}
        onQuickAdd={jest.fn(async () => true)}
      />,
    );

    expect(screen.queryByText("Previous day task")).not.toBeInTheDocument();
    expect(screen.getByText("Today task")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Show previous day" }));

    expect(screen.getByText("Previous day task")).toBeInTheDocument();
    expect(screen.queryByText("Today task")).not.toBeInTheDocument();
  });

  it("shows future occurrences of repeated tasks", () => {
    render(
      <TaskTimeline
        tasks={[
          makeTask({
            id: "daily-task",
            title: "Daily repeated task",
            dueDate: "2026-11-09",
            dueTime: "09:30",
            startTime: "09:30",
            endTime: "10:30",
            repeat: "daily",
          }),
        ]}
        onTaskClick={jest.fn()}
        onToggle={jest.fn(async () => {})}
        isToggling={() => false}
        date="2026-11-09"
        lists={[]}
        selectedListId={null}
        onQuickAdd={jest.fn(async () => true)}
      />,
    );

    expect(screen.getByText("Daily repeated task")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Show next day" }));

    expect(screen.getByText("Daily repeated task")).toBeInTheDocument();
  });

  it("shows incomplete overdue tasks on the current timeline with an overdue status", () => {
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    const previousDay = new Date(now);
    previousDay.setDate(previousDay.getDate() - 1);
    const overdueDate = `${previousDay.getFullYear()}-${String(previousDay.getMonth() + 1).padStart(2, "0")}-${String(previousDay.getDate()).padStart(2, "0")}`;

    render(
      <TaskTimeline
        tasks={[
          makeTask({
            id: "overdue-task",
            title: "Unfinished overdue task",
            dueDate: overdueDate,
            status: "overdue",
          }),
        ]}
        onTaskClick={jest.fn()}
        onToggle={jest.fn(async () => {})}
        isToggling={() => false}
        date={today}
        lists={[]}
        selectedListId={null}
        onQuickAdd={jest.fn(async () => true)}
      />,
    );

    expect(screen.getByText("Unfinished overdue task")).toBeInTheDocument();
    expect(screen.getByLabelText("Overdue status")).toBeInTheDocument();
  });
});
