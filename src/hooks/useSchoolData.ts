import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/database';
import {
  ActivityGradeSession,
  AttendanceSession,
  AttendanceStatus,
  JournalOutcomeStatus,
  Student,
  TeachingJournal,
} from '../types/school';
import { SyncEntityType } from '../types/task';
import { ParsedStudentRow } from '../utils/excelUtils';

function makeId(prefix: string): string {import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/database';
import {
  ActivityGradeSession,
  AttendanceSession,
  AttendanceStatus,
  JournalOutcomeStatus,
  Student,
  TeachingJournal,
} from '../types/school';
import { SyncEntityType } from '../types/task';
import { ParsedStudentRow } from '../utils/excelUtils';

function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

async function enqueueOutbox(
  entityType: SyncEntityType,
  entityId: string,
  updatedAt: string,
): Promise<void> {
  await db.syncOutbox.put({
    key: `${entityType}:${entityId}`,
    entityType,
    entityId,
    updatedAt,
  });
}

export interface JournalDraft {
  rombelId: string;
  date: string;
  period?: string;
  meetingNumber?: number;
  topic: string;
  activities: string;
  outcomeStatus: JournalOutcomeStatus;
  reflection?: string;
  presentCount?: number;
  totalStudents?: number;
}

export function useSchoolData() {
  const students = useLiveQuery(
    () => db.students.filter((s) => !s.deletedAt).toArray(),
    [],
    [] as Student[],
  );

  const attendanceSessions = useLiveQuery(
    () => db.attendanceSessions.filter((a) => !a.deletedAt).toArray(),
    [],
    [] as AttendanceSession[],
  );

  const teachingJournals = useLiveQuery(
    () => db.teachingJournals.filter((j) => !j.deletedAt).toArray(),
    [],
    [] as TeachingJournal[],
  );

  const activityGradeSessions = useLiveQuery(
    () => db.activityGradeSessions.filter((g) => !g.deletedAt).toArray(),
    [],
    [] as ActivityGradeSession[],
  );

  // --- MANAJEMEN SISWA & IMPORT EXCEL ---
  const addStudent = async (input: {
    rombelId: string;
    nis: string;
    name: string;
    gender?: 'L' | 'P';
  }): Promise<string> => {
    const nowIso = new Date().toISOString();
    const id = makeId('stu');
    const student: Student = {
      id,
      rombelId: input.rombelId,
      nis: input.nis.trim() || `${input.rombelId}-${Date.now().toString().slice(-4)}`,
      name: input.name.trim(),
      gender: input.gender,
      active: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    await db.transaction('rw', db.students, db.syncOutbox, async () => {
      await db.students.add(student);
      await enqueueOutbox('student', id, nowIso);
    });
    return id;
  };

  const updateStudent = async (
    id: string,
    patch: Partial<Pick<Student, 'rombelId' | 'nis' | 'name' | 'gender' | 'active'>>,
  ): Promise<void> => {
    const nowIso = new Date().toISOString();
    await db.transaction('rw', db.students, db.syncOutbox, async () => {
      const existing = await db.students.get(id);
      if (!existing) return;
      await db.students.update(id, { ...patch, updatedAt: nowIso });
      await enqueueOutbox('student', id, nowIso);
    });
  };

  const deleteStudent = async (id: string): Promise<void> => {
    const nowIso = new Date().toISOString();
    await db.transaction('rw', db.students, db.syncOutbox, async () => {
      const existing = await db.students.get(id);
      if (!existing) return;
      await db.students.update(id, { deletedAt: nowIso, updatedAt: nowIso });
      await enqueueOutbox('student', id, nowIso);
    });
  };

  const importStudentsFromExcelRows = async (
    rows: ParsedStudentRow[],
    mode: 'merge' | 'replace-rombels',
  ): Promise<{ inserted: number; updated: number; removed: number }> => {
    const nowIso = new Date().toISOString();
    let inserted = 0;
    let updated = 0;
    let removed = 0;

    const affectedRombels = new Set(rows.map((r) => r.rombelId));

    await db.transaction('rw', db.students, db.syncOutbox, async () => {
      const currentActive = await db.students.filter((s) => !s.deletedAt).toArray();

      if (mode === 'replace-rombels') {
        for (const existing of currentActive) {
          if (affectedRombels.has(existing.rombelId)) {
            await db.students.update(existing.id, {
              deletedAt: nowIso,
              updatedAt: nowIso,
            });
            await enqueueOutbox('student', existing.id, nowIso);
            removed += 1;
          }
        }
      }

      const activeAfterReplace =
        mode === 'replace-rombels'
          ? currentActive.filter((s) => !affectedRombels.has(s.rombelId))
          : currentActive;

      const byNisRombel = new Map<string, Student>();
      const byNameRombel = new Map<string, Student>();
      for (const s of activeAfterReplace) {
        if (s.nis) {
          byNisRombel.set(`${s.rombelId}::${s.nis.toLowerCase()}`, s);
        }
        byNameRombel.set(`${s.rombelId}::${s.name.trim().toLowerCase()}`, s);
      }

      for (const row of rows) {
        const match =
          byNisRombel.get(`${row.rombelId}::${row.nis.toLowerCase()}`) ??
          byNameRombel.get(`${row.rombelId}::${row.name.trim().toLowerCase()}`);

        if (match) {
          await db.students.update(match.id, {
            nis: row.nis,
            name: row.name,
            gender: row.gender ?? match.gender,
            rombelId: row.rombelId,
            active: true,
            updatedAt: nowIso,
          });
          await enqueueOutbox('student', match.id, nowIso);
          updated += 1;
        } else {
          const id = makeId('stu');
          const newStu: Student = {
            id,
            rombelId: row.rombelId,
            nis: row.nis,
            name: row.name,
            gender: row.gender,
            active: true,
            createdAt: nowIso,
            updatedAt: nowIso,
          };
          await db.students.add(newStu);
          await enqueueOutbox('student', id, nowIso);
          byNisRombel.set(`${row.rombelId}::${row.nis.toLowerCase()}`, newStu);
          byNameRombel.set(`${row.rombelId}::${row.name.trim().toLowerCase()}`, newStu);
          inserted += 1;
        }
      }
    });

    return { inserted, updated, removed };
  };

  // --- ABSENSI SISWA ---
  const setStudentAttendance = async (
    rombelId: string,
    date: string,
    studentId: string,
    status: AttendanceStatus,
    note?: string,
  ): Promise<void> => {
    const nowIso = new Date().toISOString();
    const sessionId = `${rombelId}__${date}`;

    await db.transaction('rw', db.attendanceSessions, db.syncOutbox, async () => {
      const existing = await db.attendanceSessions.get(sessionId);
      const nextRecords = { ...(existing?.records ?? {}) };
      nextRecords[studentId] = {
        status,
        note: note?.trim() ? note.trim() : existing?.records[studentId]?.note,
      };

      const nextSession: AttendanceSession = {
        id: sessionId,
        rombelId,
        date,
        records: nextRecords,
        notes: existing?.notes,
        createdAt: existing?.createdAt ?? nowIso,
        updatedAt: nowIso,
      };

      await db.attendanceSessions.put(nextSession);
      await enqueueOutbox('attendance', sessionId, nowIso);
    });
  };

  const setStudentAttendanceNote = async (
    rombelId: string,
    date: string,
    studentId: string,
    note: string,
  ): Promise<void> => {
    const nowIso = new Date().toISOString();
    const sessionId = `${rombelId}__${date}`;

    await db.transaction('rw', db.attendanceSessions, db.syncOutbox, async () => {
      const existing = await db.attendanceSessions.get(sessionId);
      const nextRecords = { ...(existing?.records ?? {}) };
      const curr = nextRecords[studentId] ?? { status: 'H' as AttendanceStatus };
      nextRecords[studentId] = {
        status: curr.status,
        note: note.trim() || undefined,
      };

      await db.attendanceSessions.put({
        id: sessionId,
        rombelId,
        date,
        records: nextRecords,
        notes: existing?.notes,
        createdAt: existing?.createdAt ?? nowIso,
        updatedAt: nowIso,
      });
      await enqueueOutbox('attendance', sessionId, nowIso);
    });
  };

  const clearStudentAttendance = async (
    rombelId: string,
    date: string,
    studentId: string,
  ): Promise<void> => {
    const nowIso = new Date().toISOString();
    const sessionId = `${rombelId}__${date}`;

    await db.transaction('rw', db.attendanceSessions, db.syncOutbox, async () => {
      const existing = await db.attendanceSessions.get(sessionId);
      if (!existing || !existing.records[studentId]) return;

      const nextRecords = { ...existing.records };
      delete nextRecords[studentId];

      await db.attendanceSessions.put({
        ...existing,
        records: nextRecords,
        updatedAt: nowIso,
      });
      await enqueueOutbox('attendance', sessionId, nowIso);
    });
  };

  const resetAttendanceSession = async (
    rombelId: string,
    date: string,
  ): Promise<void> => {
    const nowIso = new Date().toISOString();
    const sessionId = `${rombelId}__${date}`;

    await db.transaction('rw', db.attendanceSessions, db.syncOutbox, async () => {
      const existing = await db.attendanceSessions.get(sessionId);
      if (!existing) return;

      await db.attendanceSessions.put({
        ...existing,
        records: {},
        notes: undefined,
        updatedAt: nowIso,
      });
      await enqueueOutbox('attendance', sessionId, nowIso);
    });
  };

  const markAllStudentsPresent = async (
    rombelId: string,
    date: string,
    studentIds: string[],
  ): Promise<void> => {
    if (studentIds.length === 0) return;
    const nowIso = new Date().toISOString();
    const sessionId = `${rombelId}__${date}`;

    await db.transaction('rw', db.attendanceSessions, db.syncOutbox, async () => {
      const existing = await db.attendanceSessions.get(sessionId);
      const nextRecords = { ...(existing?.records ?? {}) };
      for (const stuId of studentIds) {
        nextRecords[stuId] = {
          status: 'H',
          note: nextRecords[stuId]?.note,
        };
      }

      await db.attendanceSessions.put({
        id: sessionId,
        rombelId,
        date,
        records: nextRecords,
        notes: existing?.notes,
        createdAt: existing?.createdAt ?? nowIso,
        updatedAt: nowIso,
      });
      await enqueueOutbox('attendance', sessionId, nowIso);
    });
  };

  const saveAttendanceSessionNotes = async (
    rombelId: string,
    date: string,
    notes: string,
  ): Promise<void> => {
    const nowIso = new Date().toISOString();
    const sessionId = `${rombelId}__${date}`;

    await db.transaction('rw', db.attendanceSessions, db.syncOutbox, async () => {
      const existing = await db.attendanceSessions.get(sessionId);
      await db.attendanceSessions.put({
        id: sessionId,
        rombelId,
        date,
        records: existing?.records ?? {},
        notes: notes.trim() || undefined,
        createdAt: existing?.createdAt ?? nowIso,
        updatedAt: nowIso,
      });
      await enqueueOutbox('attendance', sessionId, nowIso);
    });
  };

  // --- JURNAL AGENDA MENGAJAR ---
  const createJournal = async (draft: JournalDraft): Promise<string> => {
    const nowIso = new Date().toISOString();
    const id = makeId('jrn');
    const item: TeachingJournal = {
      ...draft,
      id,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    await db.transaction('rw', db.teachingJournals, db.syncOutbox, async () => {
      await db.teachingJournals.add(item);
      await enqueueOutbox('journal', id, nowIso);
    });
    return id;
  };

  const updateJournal = async (id: string, patch: Partial<JournalDraft>): Promise<void> => {
    const nowIso = new Date().toISOString();
    await db.transaction('rw', db.teachingJournals, db.syncOutbox, async () => {
      const existing = await db.teachingJournals.get(id);
      if (!existing) return;
      await db.teachingJournals.update(id, { ...patch, updatedAt: nowIso });
      await enqueueOutbox('journal', id, nowIso);
    });
  };

  const deleteJournal = async (id: string): Promise<void> => {
    const nowIso = new Date().toISOString();
    await db.transaction('rw', db.teachingJournals, db.syncOutbox, async () => {
      const existing = await db.teachingJournals.get(id);
      if (!existing) return;
      await db.teachingJournals.update(id, { deletedAt: nowIso, updatedAt: nowIso });
      await enqueueOutbox('journal', id, nowIso);
    });
  };

  // --- NILAI KEAKTIFAN SISWA ---
  const createActivityGradeSession = async (input: {
    rombelId: string;
    date: string;
    title: string;
  }): Promise<string> => {
    const nowIso = new Date().toISOString();
    const id = makeId('grd');
    const session: ActivityGradeSession = {
      id,
      rombelId: input.rombelId,
      date: input.date,
      title: input.title.trim() || 'Penilaian Keaktifan Kelas',
      scores: {},
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    await db.transaction('rw', db.activityGradeSessions, db.syncOutbox, async () => {
      await db.activityGradeSessions.add(session);
      await enqueueOutbox('grade', id, nowIso);
    });
    return id;
  };

  const updateActivityGradeSessionTitle = async (
    sessionId: string,
    title: string,
    date: string,
  ): Promise<void> => {
    const nowIso = new Date().toISOString();
    await db.transaction('rw', db.activityGradeSessions, db.syncOutbox, async () => {
      const existing = await db.activityGradeSessions.get(sessionId);
      if (!existing) return;
      await db.activityGradeSessions.update(sessionId, {
        title: title.trim() || existing.title,
        date,
        updatedAt: nowIso,
      });
      await enqueueOutbox('grade', sessionId, nowIso);
    });
  };

  const setStudentActivityGrade = async (
    sessionId: string,
    studentId: string,
    score: number,
    note?: string,
  ): Promise<void> => {
    const nowIso = new Date().toISOString();
    const clamped = Math.max(0, Math.min(100, Math.round(score)));

    await db.transaction('rw', db.activityGradeSessions, db.syncOutbox, async () => {
      const session = await db.activityGradeSessions.get(sessionId);
      if (!session) return;

      const nextScores = { ...session.scores };
      nextScores[studentId] = {
        score: clamped,
        note: note !== undefined ? note.trim() || undefined : nextScores[studentId]?.note,
        updatedAt: nowIso,
      };

      await db.activityGradeSessions.update(sessionId, {
        scores: nextScores,
        updatedAt: nowIso,
      });
      await enqueueOutbox('grade', sessionId, nowIso);
    });
  };

  const setBulkActivityGrades = async (
    sessionId: string,
    studentIds: string[],
    score: number,
  ): Promise<void> => {
    if (studentIds.length === 0) return;
    const nowIso = new Date().toISOString();
    const clamped = Math.max(0, Math.min(100, Math.round(score)));

    await db.transaction('rw', db.activityGradeSessions, db.syncOutbox, async () => {
      const session = await db.activityGradeSessions.get(sessionId);
      if (!session) return;

      const nextScores = { ...session.scores };
      for (const stuId of studentIds) {
        nextScores[stuId] = {
          score: clamped,
          note: nextScores[stuId]?.note,
          updatedAt: nowIso,
        };
      }

      await db.activityGradeSessions.update(sessionId, {
        scores: nextScores,
        updatedAt: nowIso,
      });
      await enqueueOutbox('grade', sessionId, nowIso);
    });
  };

  const deleteActivityGradeSession = async (sessionId: string): Promise<void> => {
    const nowIso = new Date().toISOString();
    await db.transaction('rw', db.activityGradeSessions, db.syncOutbox, async () => {
      const existing = await db.activityGradeSessions.get(sessionId);
      if (!existing) return;
      await db.activityGradeSessions.update(sessionId, {
        deletedAt: nowIso,
        updatedAt: nowIso,
      });
      await enqueueOutbox('grade', sessionId, nowIso);
    });
  };

  return {
    students,
    attendanceSessions,
    teachingJournals,
    activityGradeSessions,
    addStudent,
    updateStudent,
    deleteStudent,
    importStudentsFromExcelRows,
    setStudentAttendance,
    clearStudentAttendance,
    resetAttendanceSession,
    setStudentAttendanceNote,
    markAllStudentsPresent,
    saveAttendanceSessionNotes,
    createJournal,
    updateJournal,
    deleteJournal,
    createActivityGradeSession,
    updateActivityGradeSessionTitle,
    setStudentActivityGrade,
    setBulkActivityGrades,
    deleteActivityGradeSession,
  };
}

  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

async function enqueueOutbox(
  entityType: SyncEntityType,
  entityId: string,
  updatedAt: string,
): Promise<void> {
  await db.syncOutbox.put({
    key: `${entityType}:${entityId}`,
    entityType,
    entityId,
    updatedAt,
  });
}

export interface JournalDraft {
  rombelId: string;
  date: string;
  period?: string;
  meetingNumber?: number;
  topic: string;
  activities: string;
  outcomeStatus: JournalOutcomeStatus;
  reflection?: string;
  presentCount?: number;
  totalStudents?: number;
}

export function useSchoolData() {
  const students = useLiveQuery(
    () => db.students.filter((s) => !s.deletedAt).toArray(),
    [],
    [] as Student[],
  );

  const attendanceSessions = useLiveQuery(
    () => db.attendanceSessions.filter((a) => !a.deletedAt).toArray(),
    [],
    [] as AttendanceSession[],
  );

  const teachingJournals = useLiveQuery(
    () => db.teachingJournals.filter((j) => !j.deletedAt).toArray(),
    [],
    [] as TeachingJournal[],
  );

  const activityGradeSessions = useLiveQuery(
    () => db.activityGradeSessions.filter((g) => !g.deletedAt).toArray(),
    [],
    [] as ActivityGradeSession[],
  );

  // --- MANAJEMEN SISWA & IMPORT EXCEL ---
  const addStudent = async (input: {
    rombelId: string;
    nis: string;
    name: string;
    gender?: 'L' | 'P';
  }): Promise<string> => {
    const nowIso = new Date().toISOString();
    const id = makeId('stu');
    const student: Student = {
      id,
      rombelId: input.rombelId,
      nis: input.nis.trim() || `${input.rombelId}-${Date.now().toString().slice(-4)}`,
      name: input.name.trim(),
      gender: input.gender,
      active: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    await db.transaction('rw', db.students, db.syncOutbox, async () => {
      await db.students.add(student);
      await enqueueOutbox('student', id, nowIso);
    });
    return id;
  };

  const updateStudent = async (
    id: string,
    patch: Partial<Pick<Student, 'rombelId' | 'nis' | 'name' | 'gender' | 'active'>>,
  ): Promise<void> => {
    const nowIso = new Date().toISOString();
    await db.transaction('rw', db.students, db.syncOutbox, async () => {
      const existing = await db.students.get(id);
      if (!existing) return;
      await db.students.update(id, { ...patch, updatedAt: nowIso });
      await enqueueOutbox('student', id, nowIso);
    });
  };

  const deleteStudent = async (id: string): Promise<void> => {
    const nowIso = new Date().toISOString();
    await db.transaction('rw', db.students, db.syncOutbox, async () => {
      const existing = await db.students.get(id);
      if (!existing) return;
      await db.students.update(id, { deletedAt: nowIso, updatedAt: nowIso });
      await enqueueOutbox('student', id, nowIso);
    });
  };

  const importStudentsFromExcelRows = async (
    rows: ParsedStudentRow[],
    mode: 'merge' | 'replace-rombels',
  ): Promise<{ inserted: number; updated: number; removed: number }> => {
    const nowIso = new Date().toISOString();
    let inserted = 0;
    let updated = 0;
    let removed = 0;

    const affectedRombels = new Set(rows.map((r) => r.rombelId));

    await db.transaction('rw', db.students, db.syncOutbox, async () => {
      const currentActive = await db.students.filter((s) => !s.deletedAt).toArray();

      if (mode === 'replace-rombels') {
        for (const existing of currentActive) {
          if (affectedRombels.has(existing.rombelId)) {
            await db.students.update(existing.id, {
              deletedAt: nowIso,
              updatedAt: nowIso,
            });
            await enqueueOutbox('student', existing.id, nowIso);
            removed += 1;
          }
        }
      }

      const activeAfterReplace =
        mode === 'replace-rombels'
          ? currentActive.filter((s) => !affectedRombels.has(s.rombelId))
          : currentActive;

      const byNisRombel = new Map<string, Student>();
      const byNameRombel = new Map<string, Student>();
      for (const s of activeAfterReplace) {
        if (s.nis) {
          byNisRombel.set(`${s.rombelId}::${s.nis.toLowerCase()}`, s);
        }
        byNameRombel.set(`${s.rombelId}::${s.name.trim().toLowerCase()}`, s);
      }

      for (const row of rows) {
        const match =
          byNisRombel.get(`${row.rombelId}::${row.nis.toLowerCase()}`) ??
          byNameRombel.get(`${row.rombelId}::${row.name.trim().toLowerCase()}`);

        if (match) {
          await db.students.update(match.id, {
            nis: row.nis,
            name: row.name,
            gender: row.gender ?? match.gender,
            rombelId: row.rombelId,
            active: true,
            updatedAt: nowIso,
          });
          await enqueueOutbox('student', match.id, nowIso);
          updated += 1;
        } else {
          const id = makeId('stu');
          const newStu: Student = {
            id,
            rombelId: row.rombelId,
            nis: row.nis,
            name: row.name,
            gender: row.gender,
            active: true,
            createdAt: nowIso,
            updatedAt: nowIso,
          };
          await db.students.add(newStu);
          await enqueueOutbox('student', id, nowIso);
          byNisRombel.set(`${row.rombelId}::${row.nis.toLowerCase()}`, newStu);
          byNameRombel.set(`${row.rombelId}::${row.name.trim().toLowerCase()}`, newStu);
          inserted += 1;
        }
      }
    });

    return { inserted, updated, removed };
  };

  // --- ABSENSI SISWA ---
  const setStudentAttendance = async (
    rombelId: string,
    date: string,
    studentId: string,
    status: AttendanceStatus,
    note?: string,
  ): Promise<void> => {
    const nowIso = new Date().toISOString();
    const sessionId = `${rombelId}__${date}`;

    await db.transaction('rw', db.attendanceSessions, db.syncOutbox, async () => {
      const existing = await db.attendanceSessions.get(sessionId);
      const nextRecords = { ...(existing?.records ?? {}) };
      nextRecords[studentId] = {
        status,
        note: note?.trim() ? note.trim() : existing?.records[studentId]?.note,
      };

      const nextSession: AttendanceSession = {
        id: sessionId,
        rombelId,
        date,
        records: nextRecords,
        notes: existing?.notes,
        createdAt: existing?.createdAt ?? nowIso,
        updatedAt: nowIso,
      };

      await db.attendanceSessions.put(nextSession);
      await enqueueOutbox('attendance', sessionId, nowIso);
    });
  };

  const setStudentAttendanceNote = async (
    rombelId: string,
    date: string,
    studentId: string,
    note: string,
  ): Promise<void> => {
    const nowIso = new Date().toISOString();
    const sessionId = `${rombelId}__${date}`;

    await db.transaction('rw', db.attendanceSessions, db.syncOutbox, async () => {
      const existing = await db.attendanceSessions.get(sessionId);
      const nextRecords = { ...(existing?.records ?? {}) };
      const curr = nextRecords[studentId] ?? { status: 'H' as AttendanceStatus };
      nextRecords[studentId] = {
        status: curr.status,
        note: note.trim() || undefined,
      };

      await db.attendanceSessions.put({
        id: sessionId,
        rombelId,
        date,
        records: nextRecords,
        notes: existing?.notes,
        createdAt: existing?.createdAt ?? nowIso,
        updatedAt: nowIso,
      });
      await enqueueOutbox('attendance', sessionId, nowIso);
    });
  };

  const markAllStudentsPresent = async (
    rombelId: string,
    date: string,
    studentIds: string[],
  ): Promise<void> => {
    if (studentIds.length === 0) return;
    const nowIso = new Date().toISOString();
    const sessionId = `${rombelId}__${date}`;

    await db.transaction('rw', db.attendanceSessions, db.syncOutbox, async () => {
      const existing = await db.attendanceSessions.get(sessionId);
      const nextRecords = { ...(existing?.records ?? {}) };
      for (const stuId of studentIds) {
        nextRecords[stuId] = {
          status: 'H',
          note: nextRecords[stuId]?.note,
        };
      }

      await db.attendanceSessions.put({
        id: sessionId,
        rombelId,
        date,
        records: nextRecords,
        notes: existing?.notes,
        createdAt: existing?.createdAt ?? nowIso,
        updatedAt: nowIso,
      });
      await enqueueOutbox('attendance', sessionId, nowIso);
    });
  };

  const saveAttendanceSessionNotes = async (
    rombelId: string,
    date: string,
    notes: string,
  ): Promise<void> => {
    const nowIso = new Date().toISOString();
    const sessionId = `${rombelId}__${date}`;

    await db.transaction('rw', db.attendanceSessions, db.syncOutbox, async () => {
      const existing = await db.attendanceSessions.get(sessionId);
      await db.attendanceSessions.put({
        id: sessionId,
        rombelId,
        date,
        records: existing?.records ?? {},
        notes: notes.trim() || undefined,
        createdAt: existing?.createdAt ?? nowIso,
        updatedAt: nowIso,
      });
      await enqueueOutbox('attendance', sessionId, nowIso);
    });
  };

  // --- JURNAL AGENDA MENGAJAR ---
  const createJournal = async (draft: JournalDraft): Promise<string> => {
    const nowIso = new Date().toISOString();
    const id = makeId('jrn');
    const item: TeachingJournal = {
      ...draft,
      id,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    await db.transaction('rw', db.teachingJournals, db.syncOutbox, async () => {
      await db.teachingJournals.add(item);
      await enqueueOutbox('journal', id, nowIso);
    });
    return id;
  };

  const updateJournal = async (id: string, patch: Partial<JournalDraft>): Promise<void> => {
    const nowIso = new Date().toISOString();
    await db.transaction('rw', db.teachingJournals, db.syncOutbox, async () => {
      const existing = await db.teachingJournals.get(id);
      if (!existing) return;
      await db.teachingJournals.update(id, { ...patch, updatedAt: nowIso });
      await enqueueOutbox('journal', id, nowIso);
    });
  };

  const deleteJournal = async (id: string): Promise<void> => {
    const nowIso = new Date().toISOString();
    await db.transaction('rw', db.teachingJournals, db.syncOutbox, async () => {
      const existing = await db.teachingJournals.get(id);
      if (!existing) return;
      await db.teachingJournals.update(id, { deletedAt: nowIso, updatedAt: nowIso });
      await enqueueOutbox('journal', id, nowIso);
    });
  };

  // --- NILAI KEAKTIFAN SISWA ---
  const createActivityGradeSession = async (input: {
    rombelId: string;
    date: string;
    title: string;
  }): Promise<string> => {
    const nowIso = new Date().toISOString();
    const id = makeId('grd');
    const session: ActivityGradeSession = {
      id,
      rombelId: input.rombelId,
      date: input.date,
      title: input.title.trim() || 'Penilaian Keaktifan Kelas',
      scores: {},
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    await db.transaction('rw', db.activityGradeSessions, db.syncOutbox, async () => {
      await db.activityGradeSessions.add(session);
      await enqueueOutbox('grade', id, nowIso);
    });
    return id;
  };

  const updateActivityGradeSessionTitle = async (
    sessionId: string,
    title: string,
    date: string,
  ): Promise<void> => {
    const nowIso = new Date().toISOString();
    await db.transaction('rw', db.activityGradeSessions, db.syncOutbox, async () => {
      const existing = await db.activityGradeSessions.get(sessionId);
      if (!existing) return;
      await db.activityGradeSessions.update(sessionId, {
        title: title.trim() || existing.title,
        date,
        updatedAt: nowIso,
      });
      await enqueueOutbox('grade', sessionId, nowIso);
    });
  };

  const setStudentActivityGrade = async (
    sessionId: string,
    studentId: string,
    score: number,
    note?: string,
  ): Promise<void> => {
    const nowIso = new Date().toISOString();
    const clamped = Math.max(0, Math.min(100, Math.round(score)));

    await db.transaction('rw', db.activityGradeSessions, db.syncOutbox, async () => {
      const session = await db.activityGradeSessions.get(sessionId);
      if (!session) return;

      const nextScores = { ...session.scores };
      nextScores[studentId] = {
        score: clamped,
        note: note !== undefined ? note.trim() || undefined : nextScores[studentId]?.note,
        updatedAt: nowIso,
      };

      await db.activityGradeSessions.update(sessionId, {
        scores: nextScores,
        updatedAt: nowIso,
      });
      await enqueueOutbox('grade', sessionId, nowIso);
    });
  };

  const setBulkActivityGrades = async (
    sessionId: string,
    studentIds: string[],
    score: number,
  ): Promise<void> => {
    if (studentIds.length === 0) return;
    const nowIso = new Date().toISOString();
    const clamped = Math.max(0, Math.min(100, Math.round(score)));

    await db.transaction('rw', db.activityGradeSessions, db.syncOutbox, async () => {
      const session = await db.activityGradeSessions.get(sessionId);
      if (!session) return;

      const nextScores = { ...session.scores };
      for (const stuId of studentIds) {
        nextScores[stuId] = {
          score: clamped,
          note: nextScores[stuId]?.note,
          updatedAt: nowIso,
        };
      }

      await db.activityGradeSessions.update(sessionId, {
        scores: nextScores,
        updatedAt: nowIso,
      });
      await enqueueOutbox('grade', sessionId, nowIso);
    });
  };

  const deleteActivityGradeSession = async (sessionId: string): Promise<void> => {
    const nowIso = new Date().toISOString();
    await db.transaction('rw', db.activityGradeSessions, db.syncOutbox, async () => {
      const existing = await db.activityGradeSessions.get(sessionId);
      if (!existing) return;
      await db.activityGradeSessions.update(sessionId, {
        deletedAt: nowIso,
        updatedAt: nowIso,
      });
      await enqueueOutbox('grade', sessionId, nowIso);
    });
  };

  return {
    students,
    attendanceSessions,
    teachingJournals,
    activityGradeSessions,
    addStudent,
    updateStudent,
    deleteStudent,
    importStudentsFromExcelRows,
    setStudentAttendance,
    setStudentAttendanceNote,
    markAllStudentsPresent,
    saveAttendanceSessionNotes,
    createJournal,
    updateJournal,
    deleteJournal,
    createActivityGradeSession,
    updateActivityGradeSessionTitle,
    setStudentActivityGrade,
    setBulkActivityGrades,
    deleteActivityGradeSession,
  };
}
