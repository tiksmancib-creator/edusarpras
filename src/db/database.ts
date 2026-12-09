import Dexie, { Table } from 'dexie';
import {
  AttendanceSession,
  ActivityGradeSession,
  Student,
  TeachingJournal,
} from '../types/school';
import { Rombel, SyncMetaItem, SyncOutboxItem, TaskItem } from '../types/task';

export class EduSarprasDatabase extends Dexie {
  rombels!: Table<Rombel, string>;
  tasks!: Table<TaskItem, string>;
  students!: Table<Student, string>;
  attendanceSessions!: Table<AttendanceSession, string>;
  teachingJournals!: Table<TeachingJournal, string>;
  activityGradeSessions!: Table<ActivityGradeSession, string>;
  syncOutbox!: Table<SyncOutboxItem, string>;
  syncMeta!: Table<SyncMetaItem, string>;

  constructor() {
    super('EduSarprasTaskFlowDB');

    this.version(1).stores({
      rombels: 'id, grade, order',
      tasks: 'id, context, category, status, isEmergency, dueAt, updatedAt',
    });

    this.version(2).stores({
      rombels: 'id, grade, order, updatedAt',
      tasks: 'id, context, category, status, isEmergency, dueAt, updatedAt, deletedAt',
      syncOutbox: 'key, entityType, entityId, updatedAt',
      syncMeta: 'key',
    });

    this.version(3).stores({
      rombels: 'id, grade, order, updatedAt',
      tasks: 'id, context, category, status, isEmergency, dueAt, updatedAt, deletedAt',
      students: 'id, rombelId, nis, name, updatedAt, deletedAt',
      attendanceSessions: 'id, rombelId, date, updatedAt, deletedAt',
      teachingJournals: 'id, rombelId, date, updatedAt, deletedAt',
      activityGradeSessions: 'id, rombelId, date, updatedAt, deletedAt',
      syncOutbox: 'key, entityType, entityId, updatedAt',
      syncMeta: 'key',
    });
  }
}

export const db = new EduSarprasDatabase();
