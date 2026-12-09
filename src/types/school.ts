export type AttendanceStatus = 'H' | 'S' | 'I' | 'A';

export type JournalOutcomeStatus = 'TERCAPAI' | 'SEBAGIAN' | 'TERTUNDA';

export interface Student {
  id: string;
  rombelId: string;
  nis: string;
  name: string;
  gender?: 'L' | 'P';
  active: boolean;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
}

export interface AttendanceRecordEntry {
  status: AttendanceStatus;
  note?: string;
}

export interface AttendanceSession {
  id: string; // `${rombelId}__${date}`
  rombelId: string;
  date: string; // YYYY-MM-DD
  records: Record<string, AttendanceRecordEntry>;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
}

export interface TeachingJournal {
  id: string;
  rombelId: string;
  date: string; // YYYY-MM-DD
  period?: string;
  meetingNumber?: number;
  topic: string;
  activities: string;
  outcomeStatus: JournalOutcomeStatus;
  reflection?: string;
  presentCount?: number;
  totalStudents?: number;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
}

export interface ActivityGradeEntry {
  score: number; // 0..100
  note?: string;
  updatedAt: string;
}

export interface ActivityGradeSession {
  id: string;
  rombelId: string;
  date: string; // YYYY-MM-DD
  title: string;
  scores: Record<string, ActivityGradeEntry>;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
}
