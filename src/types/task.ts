export type TaskContext = 'INFORMATIKA' | 'SARPRAS';

export type InformatikaCategory = 'Mengajar' | 'Penilaian' | 'Administrasi';
export type SarprasCategory = 'Pemeliharaan' | 'Inventaris' | 'Insiden/Layanan';
export type TaskCategory = InformatikaCategory | SarprasCategory;

export type TaskStatus = 'ACTIVE' | 'BLOCKED' | 'DONE';

export type PriorityLevel = 'KRITIS' | 'TINGGI' | 'SEDANG' | 'RENDAH';

export type RombelGrade = 'X' | 'XI';

export type TargetPreset = 'ALL_X' | 'ALL_XI' | 'ALL_14' | 'MANUAL';

export type QuickFilter = 'ALL' | 'INFORMATIKA' | 'SARPRAS' | 'BLOCKED' | 'DONE';

export interface Rombel {
  id: string;
  name: string;
  grade: RombelGrade;
  order: number;
  scheduleHint?: string;
  updatedAt?: string;
}

export interface RombelProgressItem {
  rombelId: string;
  completed: boolean;
  completedAt?: string;
  customDueAt?: string;
  note?: string;
}

export interface TaskItem {
  id: string;
  title: string;
  description: string;
  context: TaskContext;
  category: TaskCategory;
  status: TaskStatus;
  isEmergency: boolean;
  urgency: 1 | 2 | 3 | 4 | 5;
  impact: 1 | 2 | 3 | 4 | 5;
  dueAt: string;
  location?: string;
  blockedReason?: string;
  targetPreset?: TargetPreset;
  classProgress?: RombelProgressItem[];
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
  deletedAt?: string;
}

export type SyncMode = 'disabled' | 'supabase' | 'custom-server';

export interface SyncConfig {
  mode: SyncMode;
  workspaceCode: string;
  supabaseUrl: string;
  supabaseAnonKey: string;
  serverUrl: string;
}

export type SyncEntityType =
  | 'task'
  | 'rombel'
  | 'student'
  | 'attendance'
  | 'journal'
  | 'grade';

export interface SyncOutboxItem {
  key: string; // `${entityType}:${entityId}`
  entityType: SyncEntityType;
  entityId: string;
  updatedAt: string;
}

export interface SyncMetaItem {
  key: string;
  value: string;
}

export interface PriorityEvaluation {
  score: number;
  level: PriorityLevel;
  reasons: string[];
  primaryReason: string;
  effectiveDueAt: string;
  isOverdue: boolean;
  overdueHours: number;
}

export interface TaskWithPriority {
  task: TaskItem;
  priority: PriorityEvaluation;
}

export const INFORMATIKA_CATEGORIES: InformatikaCategory[] = [
  'Mengajar',
  'Penilaian',
  'Administrasi',
];

export const SARPRAS_CATEGORIES: SarprasCategory[] = [
  'Pemeliharaan',
  'Inventaris',
  'Insiden/Layanan',
];

export const ALL_CATEGORIES: TaskCategory[] = [
  ...INFORMATIKA_CATEGORIES,
  ...SARPRAS_CATEGORIES,
];
