// hooks/useAppApiClient.ts
"use client";
import { useState, useCallback, useEffect } from "react";
import { taskApi, listApi } from "@/services/apiService";
import {
  cacheTasks,
  cacheLists,
  getCachedTasks,
  getCachedLists,
  getCacheAge,
  enqueuePendingAction,
  getPendingActions,
} from "@/lib/taskCache";
import { createPendingAction } from "@/lib/offlineActions";

import type {
  TaskDTO,
  TaskListDTO,
  GroupedTasks,
  CreateTaskInput,
  RepeatTaskUpdateScope,
  UpdateTaskInput,
} from "@/types/task";
import type { Task, TaskList } from "@/types";
import { nextRepeatDate } from "@/utils/repeatDate";
import { deriveStatus, formatDueDate, parseDueDate } from "@/utils/deriveStatus";

// ─── Converters ───────────────────────────────────────────────────────────────
function taskDtoToUi(dto: TaskDTO): Task {
  return {
    id:            dto.id,
    title:         dto.title,
    taskType:      dto.taskType ?? "task",
    meetingLink:   dto.meetingLink,
    location:      dto.location,
    durationMinutes: dto.durationMinutes,
    listId:        dto.listId,
    completed:     dto.completed,
    dueDate:       dto.dueDate,
    dueTime:       dto.dueTime,
    startTime:     dto.startTime,
    endTime:       dto.endTime,
    priority:      dto.priority ?? "C",
    cdfTracking:   dto.cdfTracking ?? false,
    repeat:        dto.repeat,
    repeatDays:    dto.repeatDays,
    repeatEndDate: dto.repeatEndDate,
    closingSummary: dto.closingSummary,
    nextPlan: dto.nextPlan,
    status:        dto.status,        // ← keep exact status from API
    hasRepeatIcon: dto.repeat !== "none",
    links:         dto.links??[],         // ← pass through links from API
  };
}

function listDtoToUi(dto: TaskListDTO): TaskList {
  return {
    id:           dto.id,
    name:         dto.name,
    color:        dto.color,
    taskCount:    dto.taskCount,
    overdueCount: dto.overdueCount,
    isDefault:    dto.isDefault,
  };
}

function isGroupedTasks(
  data: GroupedTasks | TaskDTO[]
): data is GroupedTasks {
  return !Array.isArray(data) && "overdue" in data;
}

// Flatten grouped → flat array preserving STATUS_ORDER
function flattenGrouped(grouped: GroupedTasks): TaskDTO[] {
  return [
    ...grouped.overdue,
    ...grouped.today,
    ...grouped.tomorrow,
    ...grouped.next_week,
    ...grouped.future,
    ...grouped.nodate,
  ];
}

// ─── Hook ─────────────────────────────────────────────────────────────────────
export function useAppApiClient(
  getAccessToken: () => Promise<string | null> | string | null
) {
  const [isFromCache, setIsFromCache] = useState(false);
  const [screen, setScreen]               = useState<"home" | "detail" | "lists">("home");
  const [screenHistory, setScreenHistory] = useState<("home" | "detail" | "lists")[]>([]);
  const [tasks,    setTasks]              = useState<Task[]>([]);
  const [lists,    setLists]              = useState<TaskList[]>([]);
  const [selectedTask, setSelectedTask]   = useState<Task | null>(null);
  const [filterListId, setFilterListId]   = useState<string | null>(null);
  const [toast,    setToast]              = useState<string | null>(null);
  const [isLoading, setIsLoading]         = useState(false);
  const [error,    setError]              = useState<string | null>(null);
  const [offlinePendingCount, setOfflinePendingCount] = useState(0);
  // ─── Add undo state ───────────────────────────────────────────────────────────
// Add this near other useState declarations:
const [undoTask,    setUndoTask]    = useState<Task | null>(null);
const [undoTimeout, setUndoTimeout] = useState<ReturnType<typeof setTimeout> | null>(null);

  // ── Toast ──────────────────────────────────────────────────────────────────
  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2500);
  }, []);

  // ── Fetch tasks ────────────────────────────────────────────────────────────
  const fetchTasks = useCallback(async (params?: { listId?: string }) => {
    // setIsLoading(true);
    // setError(null);
    if (typeof window !== "undefined") {
    const cached = await getCachedTasks();
    if (cached.length > 0) {
      setTasks(cached.map(taskDtoToUi));
      setIsFromCache(true);
      setIsLoading(false);    // show UI immediately
    } else {
      setIsLoading(true);     // no cache — show spinner
    }
  }
    // Step 2 — Fetch fresh from API in background
  setError(null);
  try {
    const data = await taskApi.getTasks({
      listId:           params?.listId ?? filterListId ?? undefined,
      grouped:          true,
      includeCompleted: true,
    });

    const dtos: TaskDTO[] = isGroupedTasks(data)
      ? flattenGrouped(data)
      : data;

    setTasks(dtos.map(taskDtoToUi));
    setIsFromCache(false);

        await cacheTasks(dtos);

    } catch (err) {
      const e = err as { message?: string };
    // Only set error if we have no cached data to show
    if (tasks.length === 0) {
      setError(e.message ?? "Failed to fetch tasks");
    }
    console.error("[fetchTasks]", err);
    } finally {
    setIsLoading(false);
  }
}, [filterListId, tasks.length]);


  // ── Fetch lists ────────────────────────────────────────────────────────────
  const fetchLists = useCallback(async () => {
    //  Step 1 — Load from IndexedDB instantly
  if (typeof window !== "undefined") {
    const cached = await getCachedLists();
    if (cached.length > 0) {
      setLists(cached.map(listDtoToUi));
    }
  }
    // Step 2 — Fetch fresh in background
  setError(null);
  try {
    const data = await listApi.getLists();
    setLists(data.map(listDtoToUi));
    await cacheLists(data);   // update cache
  } catch (err) {
    const e = err as { message?: string };
    if (lists.length === 0) {
      setError(e.message ?? "Failed to fetch lists");
    }
    console.error("[fetchLists]", err);

  }finally {
      setIsLoading(false);
    }
}, [lists.length])
 
 

  const refreshAll = useCallback(async () => {
    await Promise.all([fetchTasks(), fetchLists()]);
  }, [fetchTasks, fetchLists]);

  const refreshPendingCount = useCallback(async () => {
    const pending = await getPendingActions();
    setOfflinePendingCount(pending.length);
  }, []);

  useEffect(() => {
    void refreshPendingCount();
  }, [refreshPendingCount]);

  // ── Navigation ─────────────────────────────────────────────────────────────
  const navigate = useCallback((to: "home" | "detail" | "lists") => {
    setScreenHistory(prev => [...prev, screen]);
    setScreen(to);
  }, [screen]);

  const goBack = useCallback(() => {
    setScreenHistory(prev => {
      const copy = [...prev];
      setScreen(copy.pop() ?? "home");
      return copy;
    });
  }, []);

  // ── Filter ─────────────────────────────────────────────────────────────────
  const handleFilterChange = useCallback(async (id: string | null) => {
    try {
      const data = await taskApi.getTasks({
        listId:           id ?? undefined,
        grouped:          true,
        includeCompleted: true,
      });
      const dtos: TaskDTO[] = isGroupedTasks(data)
        ? flattenGrouped(data)
        : data;
      setTasks(dtos.map(taskDtoToUi));
      setFilterListId(id);
    } catch (err) {
      console.error("[filterChange]", err);
    }
  }, []);

  // ── Toggle complete ────────────────────────────────────────────────────────
  const toggleComplete = useCallback(async (id: string) => {
    // Optimistic
    setTasks(prev =>
      prev.map(t => t.id === id ? { ...t, completed: !t.completed } : t)
    );
    try {
      await taskApi.toggleTask(id);
      // Refresh to get correct status after toggle
      await fetchTasks();
    } catch (err) {
      // Revert
      setTasks(prev =>
        prev.map(t => t.id === id ? { ...t, completed: !t.completed } : t)
      );
      const e = err as { message?: string };
      showToast(e.message ?? "Failed to update task");
    }
  }, [fetchTasks, showToast]);

  // ── Open / new task ────────────────────────────────────────────────────────
  const openTask = useCallback((task: Task) => {
    setSelectedTask({ ...task });
    navigate("detail");
  }, [navigate]);

  const openNewTask = useCallback(() => {
    setSelectedTask({
      id:            "",
      title:         "",
      taskType:      "task",
      meetingLink:   null,
      location:      null,
      durationMinutes: null,
      listId:        lists[0]?.id ?? "",
      completed:     false,
      dueDate:       null,
      dueTime:       null,
      startTime:     null,
      endTime:       null,
      priority:      "C",
      cdfTracking:   false,
      repeat:        "none",
      repeatDays:    [],
      repeatEndDate: null,
      status:        "nodate",
      hasRepeatIcon: false,
      links:         [],
    });
    navigate("detail");
  }, [lists, navigate]);

  // ── Save task ──────────────────────────────────────────────────────────────
  const saveTask = useCallback(async (
    taskInput: Omit<Task, "id" | "status" | "hasRepeatIcon"> & { id?: string },
    repeatScope?: RepeatTaskUpdateScope,
  ): Promise<boolean> => {
    if (!taskInput.title.trim()) return false;

    const isOffline = typeof navigator !== "undefined" && !navigator.onLine;
    const optimisticTask: Task = {
      id: taskInput.id ?? `local-${Date.now()}`,
      title: taskInput.title,
      taskType: taskInput.taskType ?? "task",
      meetingLink: taskInput.meetingLink ?? null,
      location: taskInput.location ?? null,
      durationMinutes: taskInput.durationMinutes ?? null,
      listId: taskInput.listId,
      completed: taskInput.completed,
      dueDate: taskInput.dueDate,
      dueTime: taskInput.dueTime,
      startTime: taskInput.startTime,
      endTime: taskInput.endTime,
      priority: taskInput.priority,
      cdfTracking: taskInput.cdfTracking,
      repeat: taskInput.repeat,
      repeatDays: taskInput.repeatDays,
      repeatEndDate: taskInput.repeatEndDate,
      closingSummary: taskInput.closingSummary ?? null,
      nextPlan: taskInput.nextPlan ?? null,
      status: "nodate",
      hasRepeatIcon: taskInput.repeat !== "none",
      links: taskInput.links ?? [],
    };

    setTasks(prev => {
      if (taskInput.id && repeatScope === "this") {
        const current = prev.find(item => item.id === taskInput.id);
        if (current && current.repeat !== "none") {
          const currentDueDate = current.dueDate
            ? parseDueDate(current.dueDate)
            : null;
          const nextDate = currentDueDate
            ? nextRepeatDate(currentDueDate, current.repeat, current.repeatDays)
            : null;
          const nextDateString = nextDate ? formatDueDate(nextDate) : null;
          const hasNextOccurrence = Boolean(
            nextDateString &&
            (!current.repeatEndDate || nextDateString <= current.repeatEndDate),
          );
          const occurrence: Task = {
            ...optimisticTask,
            id: `local-occurrence-${Date.now()}`,
            status: deriveStatus(parseDueDate(taskInput.dueDate), taskInput.completed),
            repeat: "none",
            repeatDays: [],
            repeatEndDate: null,
            hasRepeatIcon: false,
          };

          if (hasNextOccurrence && nextDate) {
            return [
              ...prev.map(item => item.id === taskInput.id
                ? {
                    ...item,
                    dueDate: nextDateString,
                    completed: false,
                    status: deriveStatus(nextDate, false),
                  }
                : item),
              occurrence,
            ];
          }

          return prev.map(item => item.id === taskInput.id ? occurrence : item);
        }
      }

      if (taskInput.id) {
        return prev.map(item => item.id === taskInput.id ? optimisticTask : item);
      }
      return [optimisticTask, ...prev];
    });

    setIsLoading(true);
    try {
      if (isOffline) {
        const action = createPendingAction(
          taskInput.id ? "update-task" : "create-task",
          {
            title: taskInput.title,
            listId: taskInput.listId,
            taskType: taskInput.taskType ?? "task",
            meetingLink: taskInput.meetingLink ?? null,
            location: taskInput.location ?? null,
            durationMinutes: taskInput.durationMinutes ?? null,
            dueDate: taskInput.dueDate,
            dueTime: taskInput.dueTime,
            startTime: taskInput.startTime,
            endTime: taskInput.endTime,
            priority: taskInput.priority,
            cdfTracking: taskInput.cdfTracking,
            repeat: taskInput.repeat,
            repeatDays: taskInput.repeatDays,
            repeatEndDate: taskInput.repeatEndDate,
            closingSummary: taskInput.closingSummary ?? null,
            nextPlan: taskInput.nextPlan ?? null,
            repeatScope,
            completed: taskInput.completed,
            links: taskInput.links ?? [],
            id: taskInput.id,
          },
          optimisticTask.id,
        );
        await enqueuePendingAction(action);
        await refreshPendingCount();
        showToast("Saved locally — will sync when online");
        return true;
      }

      if (taskInput.id) {
        // Update
        await taskApi.updateTask(taskInput.id, {
          title:     taskInput.title,
          listId:    taskInput.listId,
          taskType: taskInput.taskType ?? "task",
          meetingLink: taskInput.meetingLink ?? null,
          location: taskInput.location ?? null,
          durationMinutes: taskInput.durationMinutes ?? null,
          dueDate:   taskInput.dueDate,
          dueTime:   taskInput.dueTime,
          startTime: taskInput.startTime,
          endTime:   taskInput.endTime,
          priority:  taskInput.priority,
          cdfTracking: taskInput.cdfTracking,
          repeat:    taskInput.repeat,
          repeatDays: taskInput.repeatDays,
          repeatEndDate: taskInput.repeatEndDate,
          closingSummary: taskInput.closingSummary ?? null,
          nextPlan: taskInput.nextPlan ?? null,
          completed: taskInput.completed,
          links:     taskInput.links ?? [],
          repeatScope,
        });
        showToast("Task updated ✓");
      } else {
        // Create
        await taskApi.createTask({
          title:   taskInput.title,
          listId:  taskInput.listId,
          taskType: taskInput.taskType ?? "task",
          meetingLink: taskInput.meetingLink ?? null,
          location: taskInput.location ?? null,
          durationMinutes: taskInput.durationMinutes ?? null,
          dueDate: taskInput.dueDate,
          dueTime: taskInput.dueTime,
          startTime: taskInput.startTime,
          endTime: taskInput.endTime,
          priority: taskInput.priority,
          cdfTracking: taskInput.cdfTracking,
          repeat:  taskInput.repeat,
          repeatDays: taskInput.repeatDays,
          repeatEndDate: taskInput.repeatEndDate,
          closingSummary: taskInput.closingSummary ?? null,
          nextPlan: taskInput.nextPlan ?? null,
          links:   taskInput.links ?? [],
        });
        showToast("Task added ✓");
      }

      await fetchTasks();  // refresh with correct status
      return true;
    } catch (err) {
      const e = err as { message?: string };
      showToast(e.message ?? "Failed to save task");
      return false;
    } finally {
      setIsLoading(false);
    }
  }, [fetchTasks, goBack, refreshPendingCount, showToast]);

  // ─── Undo delete ──────────────────────────────────────────────────────────────
const undoDelete = useCallback(async () => {
  if (!undoTask) return;

  const taskToRestore = undoTask;

  // Clear undo state immediately
  setUndoTask(null);
  setUndoTimeout(prev => { if (prev) clearTimeout(prev); return null; });

  try {
    await taskApi.restoreTask(taskToRestore.id);
    // Re-add to local state optimistically
    setTasks(prev => [...prev, taskToRestore]);
    showToast("Task restored ✓");
  } catch (err) {
    const e = err as { message?: string };
    showToast(e.message ?? "Failed to restore task");
  }
}, [undoTask, showToast]);
 // ─── Updated deleteTask ───────────────────────────────────────────────────────
const deleteTask = useCallback(async (id: string) => {
  const backup = tasks.find(t => t.id === id);

  // Optimistic removal
  setTasks(prev => prev.filter(t => t.id !== id));

  try {
    await taskApi.deleteTask(id);

    // Store backup for undo — 5 second window
    if (backup) {
      setUndoTask(backup);

      // Clear any existing undo timeout
      setUndoTimeout(prev => {
        if (prev) clearTimeout(prev);
        return setTimeout(() => {
          setUndoTask(null);
        }, 5000);
      });
    }

    showToast("Task deleted");
  } catch (err) {
    // Revert on failure
    if (backup) setTasks(prev => [...prev, backup]);
    const e = err as { message?: string };
    showToast(e.message ?? "Failed to delete task");
  }

  goBack();
}, [tasks, goBack, showToast]);

  // ── List actions ───────────────────────────────────────────────────────────
  const addList = useCallback(async (name: string, color: string) => {
    try {
      const newList = await listApi.createList({ name, color });
      setLists(prev => [...prev, listDtoToUi(newList)]);
      showToast(`"${name}" created`);
    } catch (err) {
      const e = err as { message?: string };
      showToast(e.message ?? "Failed to create list");
    }
  }, [showToast]);

  const deleteList = useCallback(async (id: string) => {
    const backup = lists.find(l => l.id === id);
    setLists(prev => prev.filter(l => l.id !== id));
    setTasks(prev => prev.filter(t => t.listId !== id));

    try {
      await listApi.deleteList(id);
      showToast("List deleted");
    } catch (err) {
      if (backup) setLists(prev => [...prev, backup]);
      const e = err as { message?: string };
      showToast(e.message ?? "Failed to delete list");
    }
  }, [lists, showToast]);

 // ── Filtered tasks ─────────────────────────────────────────────────────────
  // Added to useAppApiClient.ts — after addList

const updateList = useCallback(async (
  id: string,
  data: { name?: string; color?: string }
) => {
  // Optimistic update
  setLists(prev =>
    prev.map(l => l.id === id ? { ...l, ...data } : l)
  );

  try {
    await listApi.updateList(id, data);
    showToast("List updated ✓");
  } catch (err) {
    // Revert
    await fetchLists();
    const e = err as { message?: string };
    showToast(e.message ?? "Failed to update list");
  }
}, [fetchLists, showToast]);

  // ── Filtered tasks ─────────────────────────────────────────────────────────
  const filteredTasks = filterListId
    ? tasks.filter(t => t.listId === filterListId)
    : tasks;

  return {
    screen,
    tasks:       filteredTasks,
    allTasks:    tasks,
    lists,
    filterListId,
    setFilterListId: handleFilterChange,  // ← uses API filter now
    selectedTask,
    setSelectedTask,
    toast,
    isLoading,
    error,
    navigate,
    goBack,
    openTask,
    openNewTask,
    saveTask,
    deleteTask,
    undoDelete,
    undoTask,     // ← new undo function  
    toggleComplete,
    addList,
    deleteList,
    showToast,
    fetchTasks,
    fetchLists,
    refreshAll,
    updateList,  // ← new API-integrated list update
    isFromCache, // ← indicates if tasks are from cache (for UI hints)
    offlinePendingCount,

  };
}

export type AppApiClientState = ReturnType<typeof useAppApiClient>;
