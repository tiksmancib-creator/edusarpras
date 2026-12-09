import { db } from '../db/database';
import {
  ActivityGradeSession,
  AttendanceSession,
  Student,
  TeachingJournal,
} from '../types/school';
import {
  Rombel,
  RombelProgressItem,
  SyncConfig,
  SyncEntityType,
  TaskItem,
} from '../types/task';

const SYNC_CONFIG_STORAGE_KEY = 'edusarpas_sync_config_v1';

export type SyncPayload =
  | TaskItem
  | Rombel
  | Student
  | AttendanceSession
  | TeachingJournal
  | ActivityGradeSession;

export interface RemoteSyncRecord {
  workspace_id: string;
  entity_type: SyncEntityType;
  entity_id: string;
  payload: SyncPayload;
  updated_at: string;
  deleted_at: string | null;
}

export interface SyncRunResult {
  pushed: number;
  pulled: number;
  syncedAt: string;
}

export const SUPABASE_SETUP_SQL = `-- Jalankan sekali di Supabase SQL Editor
create table if not exists public.edusarpas_sync (
  workspace_id text not null,
  entity_type text not null check (entity_type in ('task', 'rombel', 'student', 'attendance', 'journal', 'grade')),
  entity_id text not null,
  payload jsonb not null,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz null,
  primary key (workspace_id, entity_type, entity_id)
);

-- Jika tabel sudah dibuat sebelumnya, jalankan alter check berikut:
alter table public.edusarpas_sync drop constraint if exists edusarpas_sync_entity_type_check;
alter table public.edusarpas_sync add constraint edusarpas_sync_entity_type_check
  check (entity_type in ('task', 'rombel', 'student', 'attendance', 'journal', 'grade'));

create index if not exists idx_edusarpas_sync_updated
  on public.edusarpas_sync (workspace_id, updated_at);

alter table public.edusarpas_sync enable row level security;

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on table public.edusarpas_sync to anon, authenticated;

drop policy if exists "edusarpas_sync_rw" on public.edusarpas_sync;
create policy "edusarpas_sync_rw"
  on public.edusarpas_sync
  for all
  to anon, authenticated
  using (true)
  with check (true);`;

export function getDefaultSyncConfig(): SyncConfig {
  const envUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '';
  const envKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ?? '';
  const envServer = (import.meta.env.VITE_SYNC_SERVER_URL as string | undefined)?.trim() ?? '';
  const envWorkspace =
    (import.meta.env.VITE_SYNC_WORKSPACE as string | undefined)?.trim() || 'sekolah-utama';

  if (envUrl && envKey) {
    return {
      mode: 'supabase',
      workspaceCode: envWorkspace,
      supabaseUrl: envUrl.replace(/\/+$/, ''),
      supabaseAnonKey: envKey,
      serverUrl: envServer,
    };
  }

  if (envServer) {
    return {
      mode: 'custom-server',
      workspaceCode: envWorkspace,
      supabaseUrl: '',
      supabaseAnonKey: '',
      serverUrl: envServer.replace(/\/+$/, ''),
    };
  }

  return {
    mode: 'disabled',
    workspaceCode: envWorkspace,
    supabaseUrl: '',
    supabaseAnonKey: '',
    serverUrl: 'http://localhost:4789',
  };
}

export function loadSyncConfig(): SyncConfig {
  const defaults = getDefaultSyncConfig();
  try {
    const raw = localStorage.getItem(SYNC_CONFIG_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<SyncConfig>;
    return {
      mode: parsed.mode ?? defaults.mode,
      workspaceCode: parsed.workspaceCode?.trim() || defaults.workspaceCode,
      supabaseUrl: (parsed.supabaseUrl ?? defaults.supabaseUrl).trim().replace(/\/+$/, ''),
      supabaseAnonKey: (parsed.supabaseAnonKey ?? defaults.supabaseAnonKey).trim(),
      serverUrl: (parsed.serverUrl ?? defaults.serverUrl).trim().replace(/\/+$/, ''),
    };
  } catch {
    return defaults;
  }
}

export function saveSyncConfig(config: SyncConfig): SyncConfig {
  const normalized: SyncConfig = {
    mode: config.mode,
    workspaceCode: config.workspaceCode.trim() || 'sekolah-utama',
    supabaseUrl: config.supabaseUrl.trim().replace(/\/+$/, ''),
    supabaseAnonKey: config.supabaseAnonKey.trim(),
    serverUrl: config.serverUrl.trim().replace(/\/+$/, ''),
  };
  localStorage.setItem(SYNC_CONFIG_STORAGE_KEY, JSON.stringify(normalized));
  return normalized;
}

export function isSyncConfigured(config: SyncConfig): boolean {
  if (config.mode === 'disabled') return false;
  if (!config.workspaceCode.trim()) return false;
  if (config.mode === 'supabase') {
    return Boolean(config.supabaseUrl && config.supabaseAnonKey);
  }
  if (config.mode === 'custom-server') {
    return Boolean(config.serverUrl);
  }
  return false;
}

export function buildPairingUrl(config: SyncConfig): string {
  const payload = JSON.stringify(config);
  const encoded = btoa(unescape(encodeURIComponent(payload)));
  const url = new URL(window.location.href);
  url.searchParams.set('sync', encoded);
  return url.toString();
}

export function tryConsumePairingUrl(): SyncConfig | null {
  try {
    const url = new URL(window.location.href);
    const param = url.searchParams.get('sync');
    if (!param) return null;
    const decoded = decodeURIComponent(escape(atob(param)));
    const parsed = JSON.parse(decoded) as SyncConfig;
    if (!parsed || typeof parsed !== 'object' || !parsed.mode) return null;
    const saved = saveSyncConfig(parsed);
    url.searchParams.delete('sync');
    window.history.replaceState({}, '', url.toString());
    return saved;
  } catch {
    return null;
  }
}

export async function queueAllLocalForSync(): Promise<void> {
  const nowIso = new Date().toISOString();
  const [tasks, rombels, students, attendance, journals, grades] = await Promise.all([
    db.tasks.toArray(),
    db.rombels.toArray(),
    db.students.toArray(),
    db.attendanceSessions.toArray(),
    db.teachingJournals.toArray(),
    db.activityGradeSessions.toArray(),
  ]);

  const items = [
    ...tasks.map((t) => ({
      key: `task:${t.id}`,
      entityType: 'task' as const,
      entityId: t.id,
      updatedAt: t.updatedAt || nowIso,
    })),
    ...rombels.map((r) => ({
      key: `rombel:${r.id}`,
      entityType: 'rombel' as const,
      entityId: r.id,
      updatedAt: r.updatedAt || nowIso,
    })),
    ...students.map((s) => ({
      key: `student:${s.id}`,
      entityType: 'student' as const,
      entityId: s.id,
      updatedAt: s.updatedAt || nowIso,
    })),
    ...attendance.map((a) => ({
      key: `attendance:${a.id}`,
      entityType: 'attendance' as const,
      entityId: a.id,
      updatedAt: a.updatedAt || nowIso,
    })),
    ...journals.map((j) => ({
      key: `journal:${j.id}`,
      entityType: 'journal' as const,
      entityId: j.id,
      updatedAt: j.updatedAt || nowIso,
    })),
    ...grades.map((g) => ({
      key: `grade:${g.id}`,
      entityType: 'grade' as const,
      entityId: g.id,
      updatedAt: g.updatedAt || nowIso,
    })),
  ];

  if (items.length > 0) {
    await db.syncOutbox.bulkPut(items);
  }
}

function mergeClassProgress(
  localList?: RombelProgressItem[],
  remoteList?: RombelProgressItem[],
  preferRemote = true,
): RombelProgressItem[] | undefined {
  if (!remoteList) return localList;
  if (!localList) return remoteList;

  const localMap = new Map(localList.map((item) => [item.rombelId, item]));
  const remoteMap = new Map(remoteList.map((item) => [item.rombelId, item]));
  const allIds = new Set([...localMap.keys(), ...remoteMap.keys()]);
  const merged: RombelProgressItem[] = [];

  for (const id of allIds) {
    const l = localMap.get(id);
    const r = remoteMap.get(id);
    if (l && !r) {
      merged.push(l);
    } else if (r && !l) {
      merged.push(r);
    } else if (l && r) {
      if (l.completed !== r.completed) {
        const lTime = l.completedAt ? new Date(l.completedAt).getTime() : 0;
        const rTime = r.completedAt ? new Date(r.completedAt).getTime() : 0;
        if (lTime !== rTime) {
          merged.push(rTime > lTime ? r : l);
        } else {
          merged.push(preferRemote ? r : l);
        }
      } else {
        merged.push(preferRemote ? r : l);
      }
    }
  }

  return merged;
}

function buildSupabaseHeaders(
  anonKey: string,
  extra: Record<string, string> = {},
): Record<string, string> {
  const headers: Record<string, string> = {
    apikey: anonKey,
    ...extra,
  };
  // Kunci sb_publishable_* bukan JWT, jadi hanya kirim Bearer untuk legacy JWT (eyJ...)
  if (!anonKey.startsWith('sb_publishable_')) {
    headers.Authorization = `Bearer ${anonKey}`;
  }
  return headers;
}

async function pushToSupabase(
  config: SyncConfig,
  records: RemoteSyncRecord[],
): Promise<void> {
  if (records.length === 0) return;
  const endpoint = `${config.supabaseUrl}/rest/v1/edusarpas_sync?on_conflict=workspace_id,entity_type,entity_id`;
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: buildSupabaseHeaders(config.supabaseAnonKey, {
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates,return=minimal',
    }),
    body: JSON.stringify(records),
  });

  if (!response.ok) {
    const text = await response.text().catch(() => '');
    if (text.includes('edusarpas_sync_entity_type_check')) {
      throw new Error(
        'Constraint tabel Supabase masih versi lama. Jalankan ulang SQL terbaru (Salin SQL) di SQL Editor Supabase agar data siswa, absensi, jurnal & keaktifan dapat disinkronkan.',
      );
    }
    throw new Error(`Supabase push gagal (${response.status}): ${text || response.statusText}`);
  }
}

async function pullFromSupabase(
  config: SyncConfig,
  sinceIso: string | null,
): Promise<RemoteSyncRecord[]> {
  const params = new URLSearchParams({
    workspace_id: `eq.${config.workspaceCode}`,
    select: 'workspace_id,entity_type,entity_id,payload,updated_at,deleted_at',
    order: 'updated_at.asc',
  });
  if (sinceIso) {
    params.append('updated_at', `gt.${sinceIso}`);
  }

  const endpoint = `${config.supabaseUrl}/rest/v1/edusarpas_sync?${params.toString()}`;
  const response = await fetch(endpoint, {
    method: 'GET',
    headers: buildSupabaseHeaders(config.supabaseAnonKey),
  });

  if (!response.ok) {
    const text = await response.text().catch(() => '');
    throw new Error(`Supabase pull gagal (${response.status}): ${text || response.statusText}`);
  }

  return (await response.json()) as RemoteSyncRecord[];
}

async function pushToCustomServer(
  config: SyncConfig,
  records: RemoteSyncRecord[],
): Promise<void> {
  if (records.length === 0) return;
  const response = await fetch(`${config.serverUrl}/sync`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      workspace_id: config.workspaceCode,
      records,
    }),
  });

  if (!response.ok) {
    const text = await response.text().catch(() => '');
    throw new Error(`Server sync push gagal (${response.status}): ${text || response.statusText}`);
  }
}

async function pullFromCustomServer(
  config: SyncConfig,
  sinceIso: string | null,
): Promise<RemoteSyncRecord[]> {
  const params = new URLSearchParams({
    workspace_id: config.workspaceCode,
  });
  if (sinceIso) {
    params.set('since', sinceIso);
  }

  const response = await fetch(`${config.serverUrl}/sync?${params.toString()}`, {
    method: 'GET',
  });

  if (!response.ok) {
    const text = await response.text().catch(() => '');
    throw new Error(`Server sync pull gagal (${response.status}): ${text || response.statusText}`);
  }

  const data = (await response.json()) as { records?: RemoteSyncRecord[] };
  return Array.isArray(data.records) ? data.records : [];
}

async function upsertSoftDeletableRecord<
  T extends { id: string; updatedAt: string; deletedAt?: string },
>(
  table: {
    get: (id: string) => Promise<T | undefined>;
    put: (item: T) => Promise<string>;
  },
  rec: RemoteSyncRecord,
): Promise<void> {
  const remoteItem = { ...(rec.payload as unknown as T) };
  if (rec.deleted_at && !remoteItem.deletedAt) {
    remoteItem.deletedAt = rec.deleted_at;
  }
  const localItem = await table.get(rec.entity_id);
  if (!localItem) {
    await table.put(remoteItem);
    return;
  }
  const remoteMs = new Date(remoteItem.updatedAt || rec.updated_at).getTime();
  const localMs = new Date(localItem.updatedAt).getTime();
  if (remoteMs >= localMs) {
    await table.put(remoteItem);
  }
}

export async function performSync(config: SyncConfig): Promise<SyncRunResult> {
  if (!isSyncConfigured(config)) {
    throw new Error('Konfigurasi sinkronisasi belum lengkap.');
  }

  const outbox = await db.syncOutbox.toArray();
  const recordsToPush: RemoteSyncRecord[] = [];
  const pushedKeys: string[] = [];

  for (const item of outbox) {
    if (item.entityType === 'task') {
      const task = await db.tasks.get(item.entityId);
      if (task) {
        recordsToPush.push({
          workspace_id: config.workspaceCode,
          entity_type: 'task',
          entity_id: task.id,
          payload: task,
          updated_at: task.updatedAt,
          deleted_at: task.deletedAt ?? null,
        });
      }
      pushedKeys.push(item.key);
    } else if (item.entityType === 'rombel') {
      const rombel = await db.rombels.get(item.entityId);
      if (rombel) {
        recordsToPush.push({
          workspace_id: config.workspaceCode,
          entity_type: 'rombel',
          entity_id: rombel.id,
          payload: rombel,
          updated_at: rombel.updatedAt ?? item.updatedAt,
          deleted_at: null,
        });
      }
      pushedKeys.push(item.key);
    } else if (item.entityType === 'student') {
      const student = await db.students.get(item.entityId);
      if (student) {
        recordsToPush.push({
          workspace_id: config.workspaceCode,
          entity_type: 'student',
          entity_id: student.id,
          payload: student,
          updated_at: student.updatedAt,
          deleted_at: student.deletedAt ?? null,
        });
      }
      pushedKeys.push(item.key);
    } else if (item.entityType === 'attendance') {
      const att = await db.attendanceSessions.get(item.entityId);
      if (att) {
        recordsToPush.push({
          workspace_id: config.workspaceCode,
          entity_type: 'attendance',
          entity_id: att.id,
          payload: att,
          updated_at: att.updatedAt,
          deleted_at: att.deletedAt ?? null,
        });
      }
      pushedKeys.push(item.key);
    } else if (item.entityType === 'journal') {
      const journal = await db.teachingJournals.get(item.entityId);
      if (journal) {
        recordsToPush.push({
          workspace_id: config.workspaceCode,
          entity_type: 'journal',
          entity_id: journal.id,
          payload: journal,
          updated_at: journal.updatedAt,
          deleted_at: journal.deletedAt ?? null,
        });
      }
      pushedKeys.push(item.key);
    } else if (item.entityType === 'grade') {
      const grade = await db.activityGradeSessions.get(item.entityId);
      if (grade) {
        recordsToPush.push({
          workspace_id: config.workspaceCode,
          entity_type: 'grade',
          entity_id: grade.id,
          payload: grade,
          updated_at: grade.updatedAt,
          deleted_at: grade.deletedAt ?? null,
        });
      }
      pushedKeys.push(item.key);
    }
  }

  if (config.mode === 'supabase') {
    await pushToSupabase(config, recordsToPush);
  } else {
    await pushToCustomServer(config, recordsToPush);
  }

  if (pushedKeys.length > 0) {
    // Hanya hapus key yang tidak berubah lagi selama proses push berlangsung
    await db.transaction('rw', db.syncOutbox, async () => {
      for (const item of outbox) {
        const current = await db.syncOutbox.get(item.key);
        if (current && current.updatedAt === item.updatedAt) {
          await db.syncOutbox.delete(item.key);
        }
      }
    });
  }

  const metaPullKey = `lastPulled:${config.mode}:${config.workspaceCode}`;
  const lastPulledMeta = await db.syncMeta.get(metaPullKey);
  const sinceIso = lastPulledMeta?.value ?? null;

  const remoteRecords =
    config.mode === 'supabase'
      ? await pullFromSupabase(config, sinceIso)
      : await pullFromCustomServer(config, sinceIso);

  let maxRemoteUpdatedAt = sinceIso ?? '';

  await db.transaction(
    'rw',
    [
      db.tasks,
      db.rombels,
      db.students,
      db.attendanceSessions,
      db.teachingJournals,
      db.activityGradeSessions,
      db.syncOutbox,
      db.syncMeta,
    ],
    async () => {
      for (const rec of remoteRecords) {
        if (rec.updated_at && rec.updated_at > maxRemoteUpdatedAt) {
          maxRemoteUpdatedAt = rec.updated_at;
        }

        const outboxKey = `${rec.entity_type}:${rec.entity_id}`;
        const pendingLocal = await db.syncOutbox.get(outboxKey);
        if (pendingLocal) {
          continue;
        }

        if (rec.entity_type === 'task') {
          const remoteTask = rec.payload as TaskItem;
          if (rec.deleted_at && !remoteTask.deletedAt) {
            remoteTask.deletedAt = rec.deleted_at;
          }
          const localTask = await db.tasks.get(rec.entity_id);

          if (!localTask) {
            await db.tasks.put(remoteTask);
          } else {
            const remoteMs = new Date(remoteTask.updatedAt || rec.updated_at).getTime();
            const localMs = new Date(localTask.updatedAt).getTime();

            if (remoteMs >= localMs) {
              const mergedProgress =
                remoteTask.context === 'INFORMATIKA' && localTask.context === 'INFORMATIKA'
                  ? mergeClassProgress(localTask.classProgress, remoteTask.classProgress, true)
                  : remoteTask.classProgress;

              await db.tasks.put({
                ...remoteTask,
                classProgress: mergedProgress,
              });
            }
          }
        } else if (rec.entity_type === 'rombel') {
          const remoteRombel = rec.payload as Rombel;
          const localRombel = await db.rombels.get(rec.entity_id);
          if (!localRombel) {
            await db.rombels.put(remoteRombel);
          } else {
            const remoteMs = new Date(remoteRombel.updatedAt ?? rec.updated_at).getTime();
            const localMs = new Date(localRombel.updatedAt ?? 0).getTime();
            if (remoteMs >= localMs) {
              await db.rombels.put(remoteRombel);
            }
          }
        } else if (rec.entity_type === 'student') {
          await upsertSoftDeletableRecord(db.students, rec);
        } else if (rec.entity_type === 'attendance') {
          await upsertSoftDeletableRecord(db.attendanceSessions, rec);
        } else if (rec.entity_type === 'journal') {
          await upsertSoftDeletableRecord(db.teachingJournals, rec);
        } else if (rec.entity_type === 'grade') {
          await upsertSoftDeletableRecord(db.activityGradeSessions, rec);
        }
      }

      const nowIso = new Date().toISOString();
      if (maxRemoteUpdatedAt) {
        await db.syncMeta.put({ key: metaPullKey, value: maxRemoteUpdatedAt });
      }
      await db.syncMeta.put({ key: 'lastSuccessAt', value: nowIso });
    },
  );

  return {
    pushed: pushedKeys.length,
    pulled: remoteRecords.length,
    syncedAt: new Date().toISOString(),
  };
}
