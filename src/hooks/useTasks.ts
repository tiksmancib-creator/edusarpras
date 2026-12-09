import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/database';
import { ensureDatabaseSeeded, resetToSeedData } from '../db/seed';
import { queueAllLocalForSync } from '../sync/syncService';
import {
  ActivityGradeSession,
  AttendanceSession,
  Student,
  TeachingJournal,
} from '../types/school';
import {
  Rombel,
  RombelGrade,
  RombelProgressItem,
  TaskItem,
  TaskStatus,
} from '../types/task';
import { shiftIsoByDays } from '../utils/dateUtils';

export interface TaskDraft {
  title: string;
  description: string;
  context: TaskItem['context'];
  category: TaskItem['category'];
  status: TaskStatus;
  isEmergency: boolean;
  urgency: 1 | 2 | 3 | 4 | 5;
  impact: 1 | 2 | 3 | 4 | 5;
  dueAt: string;
  location?: string;
  blockedReason?: string;
  targetPreset?: TaskItem['targetPreset'];
  classProgress?: RombelProgressItem[];
}

async function enqueueTaskOutbox(taskId: string, updatedAt: string): Promise<void> {
  await db.syncOutbox.put({
    key: `task:${taskId}`,
    entityType: 'task',
    entityId: taskId,
    updatedAt,
  });
}

async function enqueueRombelOutbox(rombelId: string, updatedAt: string): Promise<void> {
  await db.syncOutbox.put({
    key: `rombel:${rombelId}`,
    entityType: 'rombel',
    entityId: rombelId,
    updatedAt,
  });
}

export function useTasksData() {
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let active = true;
    ensureDatabaseSeeded()
      .catch((err) => {
        console.error('Gagal menginisialisasi data awal IndexedDB:', err);
      })
      .finally(() => {
        if (active) setIsReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const rombels = useLiveQuery(
    () => db.rombels.orderBy('order').toArray(),
    [],
    [] as Rombel[],
  );

  const tasks = useLiveQuery(
    () => db.tasks.filter((task) => !task.deletedAt).toArray(),
    [],
    [] as TaskItem[],
  );

  const createTask = async (draft: TaskDraft): Promise<string> => {
    const nowIso = new Date().toISOString();
    const id =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `task-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    const newTask: TaskItem = {
      ...draft,
      id,
      classProgress: draft.context === 'INFORMATIKA' ? draft.classProgress ?? [] : undefined,
      targetPreset: draft.context === 'INFORMATIKA' ? draft.targetPreset : undefined,
      blockedReason: draft.status === 'BLOCKED' ? draft.blockedReason : undefined,
      completedAt: draft.status === 'DONE' ? nowIso : undefined,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    await db.transaction('rw', db.tasks, db.syncOutbox, async () => {
      await db.tasks.add(newTask);
      await enqueueTaskOutbox(id, nowIso);
    });
    return id;
  };

  const updateTask = async (id: string, patch: Partial<TaskDraft>): Promise<void> => {
    const nowIso = new Date().toISOString();

    await db.transaction('rw', db.tasks, db.syncOutbox, async () => {
      const existing = await db.tasks.get(id);
      if (!existing) return;

      const nextStatus = patch.status ?? existing.status;
      const nextContext = patch.context ?? existing.context;

      await db.tasks.update(id, {
        ...patch,
        classProgress:
          nextContext === 'INFORMATIKA'
            ? patch.classProgress ?? existing.classProgress ?? []
            : undefined,
        targetPreset:
          nextContext === 'INFORMATIKA'
            ? patch.targetPreset ?? existing.targetPreset
            : undefined,
        blockedReason:
          nextStatus === 'BLOCKED'
            ? patch.blockedReason ?? existing.blockedReason
            : undefined,
        completedAt:
          nextStatus === 'DONE' ? existing.completedAt ?? nowIso : undefined,
        updatedAt: nowIso,
      });
      await enqueueTaskOutbox(id, nowIso);
    });
  };

  const deleteTask = async (id: string): Promise<void> => {
    const nowIso = new Date().toISOString();
    await db.transaction('rw', db.tasks, db.syncOutbox, async () => {
      const existing = await db.tasks.get(id);
      if (!existing) return;
      await db.tasks.update(id, {
        deletedAt: nowIso,
        updatedAt: nowIso,
      });
      await enqueueTaskOutbox(id, nowIso);
    });
  };

  const setTaskStatus = async (
    id: string,
    status: TaskStatus,
    blockedReason?: string,
  ): Promise<void> => {
    const nowIso = new Date().toISOString();
    await db.transaction('rw', db.tasks, db.syncOutbox, async () => {
      const existing = await db.tasks.get(id);
      if (!existing) return;

      await db.tasks.update(id, {
        status,
        blockedReason:
          status === 'BLOCKED' ? blockedReason ?? existing.blockedReason : undefined,
        completedAt: status === 'DONE' ? nowIso : undefined,
        updatedAt: nowIso,
      });
      await enqueueTaskOutbox(id, nowIso);
    });
  };

  const toggleEmergency = async (id: string): Promise<void> => {
    const nowIso = new Date().toISOString();
    await db.transaction('rw', db.tasks, db.syncOutbox, async () => {
      const existing = await db.tasks.get(id);
      if (!existing) return;
      await db.tasks.update(id, {
        isEmergency: !existing.isEmergency,
        updatedAt: nowIso,
      });
      await enqueueTaskOutbox(id, nowIso);
    });
  };

  const toggleRombelCompletion = async (taskId: string, rombelId: string): Promise<void> => {
    const nowIso = new Date().toISOString();
    await db.transaction('rw', db.tasks, db.syncOutbox, async () => {
      const task = await db.tasks.get(taskId);
      if (!task || !task.classProgress) return;

      const updatedProgress = task.classProgress.map((item) => {
        if (item.rombelId !== rombelId) return item;
        const nextCompleted = !item.completed;
        return {
          ...item,
          completed: nextCompleted,
          completedAt: nextCompleted ? nowIso : undefined,
        };
      });

      await db.tasks.update(taskId, {
        classProgress: updatedProgress,
        updatedAt: nowIso,
      });
      await enqueueTaskOutbox(taskId, nowIso);
    });
  };

  const setGradeRombelsCompleted = async (
    taskId: string,
    grade: RombelGrade,
    completed: boolean,
  ): Promise<void> => {
    const nowIso = new Date().toISOString();
    const gradeIds = new Set(
      rombels.filter((r) => r.grade === grade).map((r) => r.id),
    );

    await db.transaction('rw', db.tasks, db.syncOutbox, async () => {
      const task = await db.tasks.get(taskId);
      if (!task || !task.classProgress) return;

      const updatedProgress = task.classProgress.map((item) => {
        if (!gradeIds.has(item.rombelId)) return item;
        return {
          ...item,
          completed,
          completedAt: completed ? item.completedAt ?? nowIso : undefined,
        };
      });

      await db.tasks.update(taskId, {
        classProgress: updatedProgress,
        updatedAt: nowIso,
      });
      await enqueueTaskOutbox(taskId, nowIso);
    });
  };

  const updateRombelMeta = async (
    taskId: string,
    rombelId: string,
    meta: { customDueAt?: string; note?: string },
  ): Promise<void> => {
    const nowIso = new Date().toISOString();
    await db.transaction('rw', db.tasks, db.syncOutbox, async () => {
      const task = await db.tasks.get(taskId);
      if (!task || !task.classProgress) return;

      const updatedProgress = task.classProgress.map((item) => {
        if (item.rombelId !== rombelId) return item;
        return {
          ...item,
          customDueAt: meta.customDueAt || undefined,
          note: meta.note?.trim() ? meta.note.trim() : undefined,
        };
      });

      await db.tasks.update(taskId, {
        classProgress: updatedProgress,
        updatedAt: nowIso,
      });
      await enqueueTaskOutbox(taskId, nowIso);
    });
  };

  const bulkShiftDueDates = async (
    taskIds: string[],
    options: { daysDelta?: number; exactDueAt?: string },
  ): Promise<void> => {
    if (taskIds.length === 0) return;
    const nowIso = new Date().toISOString();

    await db.transaction('rw', db.tasks, db.syncOutbox, async () => {
      for (const id of taskIds) {
        const task = await db.tasks.get(id);
        if (!task) continue;

        let nextDueAt = task.dueAt;
        if (options.exactDueAt) {
          nextDueAt = options.exactDueAt;
        } else if (typeof options.daysDelta === 'number') {
          nextDueAt = shiftIsoByDays(task.dueAt, options.daysDelta);
        }

        const updatedProgress =
          typeof options.daysDelta === 'number' && task.classProgress
            ? task.classProgress.map((item) =>
                item.customDueAt && !item.completed
                  ? { ...item, customDueAt: shiftIsoByDays(item.customDueAt, options.daysDelta!) }
                  : item,
              )
            : task.classProgress;

        await db.tasks.update(id, {
          dueAt: nextDueAt,
          classProgress: updatedProgress,
          updatedAt: nowIso,
        });
        await enqueueTaskOutbox(id, nowIso);
      }
    });
  };

  const resetSeed = async (): Promise<void> => {
    await resetToSeedData();
  };

  const updateRombelSchedule = async (
    rombelId: string,
    scheduleHint: string,
  ): Promise<void> => {
    const nowIso = new Date().toISOString();
    await db.transaction('rw', db.rombels, db.syncOutbox, async () => {
      await db.rombels.update(rombelId, {
        scheduleHint: scheduleHint.trim() || undefined,
        updatedAt: nowIso,
      });
      await enqueueRombelOutbox(rombelId, nowIso);
    });
  };

  const exportBackupJson = async (): Promise<string> => {
    const [
      allRombels,
      allTasks,
      allStudents,
      allAttendance,
      allJournals,
      allGrades,
    ] = await Promise.all([
      db.rombels.orderBy('order').toArray(),
      db.tasks.filter((task) => !task.deletedAt).toArray(),
      db.students.filter((s) => !s.deletedAt).toArray(),
      db.attendanceSessions.filter((a) => !a.deletedAt).toArray(),
      db.teachingJournals.filter((j) => !j.deletedAt).toArray(),
      db.activityGradeSessions.filter((g) => !g.deletedAt).toArray(),
    ]);
    return JSON.stringify(
      {
        app: 'EduSarpras TaskFlow',
        version: 2,
        exportedAt: new Date().toISOString(),
        rombels: allRombels,
        tasks: allTasks,
        students: allStudents,
        attendanceSessions: allAttendance,
        teachingJournals: allJournals,
        activityGradeSessions: allGrades,
      },
      null,
      2,
    );
  };

  const importBackupJson = async (
    rawJson: string,
  ): Promise<{ tasksImported: number; rombelsImported: number }> => {
    let parsed: unknown;
    try {
      parsed = JSON.parse(rawJson);
    } catch {
      throw new Error('Format file bukan JSON yang valid.');
    }

    if (!parsed || typeof parsed !== 'object') {
      throw new Error('Struktur backup JSON tidak dikenali.');
    }

    const record = parsed as {
      rombels?: unknown;
      tasks?: unknown;
      students?: unknown;
      attendanceSessions?: unknown;
      teachingJournals?: unknown;
      activityGradeSessions?: unknown;
    };
    if (!Array.isArray(record.tasks)) {
      throw new Error('File backup tidak memiliki daftar tugas (tasks).');
    }

    const nowIso = new Date().toISOString();
    const validTasks = record.tasks
      .filter(
        (item): item is TaskItem =>
          Boolean(item) &&
          typeof item === 'object' &&
          typeof (item as TaskItem).id === 'string' &&
          typeof (item as TaskItem).title === 'string' &&
          typeof (item as TaskItem).context === 'string',
      )
      .map((item) => ({ ...item, updatedAt: nowIso }));

    const validRombels = Array.isArray(record.rombels)
      ? record.rombels
          .filter(
            (item): item is Rombel =>
              Boolean(item) &&
              typeof item === 'object' &&
              typeof (item as Rombel).id === 'string' &&
              typeof (item as Rombel).name === 'string',
          )
          .map((item) => ({ ...item, updatedAt: nowIso }))
      : [];

    const validStudents = Array.isArray(record.students)
      ? record.students
          .filter(
            (item): item is Student =>
              Boolean(item) &&
              typeof item === 'object' &&
              typeof (item as Student).id === 'string' &&
              typeof (item as Student).name === 'string',
          )
          .map((item) => ({ ...item, updatedAt: nowIso }))
      : null;

    const validAttendance = Array.isArray(record.attendanceSessions)
      ? record.attendanceSessions
          .filter(
            (item): item is AttendanceSession =>
              Boolean(item) &&
              typeof item === 'object' &&
              typeof (item as AttendanceSession).id === 'string',
          )
          .map((item) => ({ ...item, updatedAt: nowIso }))
      : null;

    const validJournals = Array.isArray(record.teachingJournals)
      ? record.teachingJournals
          .filter(
            (item): item is TeachingJournal =>
              Boolean(item) &&
              typeof item === 'object' &&
              typeof (item as TeachingJournal).id === 'string',
          )
          .map((item) => ({ ...item, updatedAt: nowIso }))
      : null;

    const validGrades = Array.isArray(record.activityGradeSessions)
      ? record.activityGradeSessions
          .filter(
            (item): item is ActivityGradeSession =>
              Boolean(item) &&
              typeof item === 'object' &&
              typeof (item as ActivityGradeSession).id === 'string',
          )
          .map((item) => ({ ...item, updatedAt: nowIso }))
      : null;

    await db.transaction(
      'rw',
      [
        db.rombels,
        db.tasks,
        db.students,
        db.attendanceSessions,
        db.teachingJournals,
        db.activityGradeSessions,
        db.syncOutbox,
      ],
      async () => {
        await db.tasks.clear();
        if (validTasks.length > 0) {
          await db.tasks.bulkPut(validTasks);
        }
        if (validRombels.length > 0) {
          await db.rombels.clear();
          await db.rombels.bulkPut(validRombels);
        }
        if (validStudents) {
          await db.students.clear();
          if (validStudents.length > 0) await db.students.bulkPut(validStudents);
        }
        if (validAttendance) {
          await db.attendanceSessions.clear();
          if (validAttendance.length > 0) await db.attendanceSessions.bulkPut(validAttendance);
        }
        if (validJournals) {
          await db.teachingJournals.clear();
          if (validJournals.length > 0) await db.teachingJournals.bulkPut(validJournals);
        }
        if (validGrades) {
          await db.activityGradeSessions.clear();
          if (validGrades.length > 0) await db.activityGradeSessions.bulkPut(validGrades);
        }
      },
    );

    await queueAllLocalForSync();

    return {
      tasksImported: validTasks.length,
      rombelsImported: validRombels.length,
    };
  };

  return {
    isReady,
    rombels,
    tasks,
    createTask,
    updateTask,
    deleteTask,
    setTaskStatus,
    toggleEmergency,
    toggleRombelCompletion,
    setGradeRombelsCompleted,
    updateRombelMeta,
    bulkShiftDueDates,
    resetSeed,
    updateRombelSchedule,
    exportBackupJson,
    importBackupJson,
  };
}
