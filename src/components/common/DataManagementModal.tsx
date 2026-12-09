import React, { useEffect, useRef, useState } from 'react';
import {
  Calendar,
  Check,
  Cloud,
  CloudOff,
  Copy,
  Database,
  Download,
  Link2,
  RefreshCw,
  RotateCcw,
  Server,
  Upload,
  X,
} from 'lucide-react';
import { Rombel, SyncConfig, SyncMode } from '../../types/task';
import { SyncState } from '../../hooks/useAutoSync';
import {
  buildPairingUrl,
  isSyncConfigured,
  SUPABASE_SETUP_SQL,
} from '../../sync/syncService';
import { formatShortDateID, getTodayLocalDateString } from '../../utils/dateUtils';

export type DataModalTab = 'sync' | 'backup' | 'rombels';

interface DataManagementModalProps {
  isOpen: boolean;
  initialTab?: DataModalTab;
  rombels: Rombel[];
  taskCount: number;
  syncConfig: SyncConfig;
  syncState: SyncState;
  pendingCount: number;
  lastSyncedAt: string | null;
  lastSyncError: string | null;
  isOnline: boolean;
  onClose: () => void;
  onSaveSyncConfig: (config: SyncConfig) => Promise<void>;
  onSyncNow: () => Promise<void>;
  onExportJson: () => Promise<string>;
  onImportJson: (rawJson: string) => Promise<{ tasksImported: number; rombelsImported: number }>;
  onUpdateRombelSchedule: (rombelId: string, scheduleHint: string) => Promise<void>;
  onRequestResetSeed: () => void;
}

export const DataManagementModal: React.FC<DataManagementModalProps> = ({
  isOpen,
  initialTab = 'sync',
  rombels,
  taskCount,
  syncConfig,
  syncState,
  pendingCount,
  lastSyncedAt,
  lastSyncError,
  isOnline,
  onClose,
  onSaveSyncConfig,
  onSyncNow,
  onExportJson,
  onImportJson,
  onUpdateRombelSchedule,
  onRequestResetSeed,
}) => {
  const [activeTab, setActiveTab] = useState<DataModalTab>(initialTab);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [editingSchedules, setEditingSchedules] = useState<Record<string, string>>({});
  const [savedRombelId, setSavedRombelId] = useState<string | null>(null);
  const [draftSync, setDraftSync] = useState<SyncConfig>(syncConfig);
  const [copiedKey, setCopiedKey] = useState<'sql' | 'link' | null>(null);
  const [savingSync, setSavingSync] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      setFeedback(null);
      setEditingSchedules({});
    }
  }, [isOpen, initialTab]);

  useEffect(() => {
    if (isOpen) {
      setDraftSync(syncConfig);
    }
  }, [isOpen, syncConfig]);

  if (!isOpen) return null;

  const copyText = async (text: string, key: 'sql' | 'link') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      setFeedback({
        type: 'err',
        text: 'Gagal menyalin ke clipboard. Salin teks secara manual.',
      });
    }
  };

  const handleSaveSync = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSync(true);
    setFeedback(null);
    try {
      await onSaveSyncConfig(draftSync);
      setFeedback({
        type: 'ok',
        text:
          draftSync.mode === 'disabled'
            ? 'Sinkronisasi dinonaktifkan. Aplikasi berjalan lokal di perangkat ini.'
            : 'Pengaturan sinkronisasi disimpan & dijalankan.',
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal menyimpan pengaturan sync.',
      });
    } finally {
      setSavingSync(false);
    }
  };

  const handleExport = async () => {
    try {
      const json = await onExportJson();
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const dateStr = getTodayLocalDateString();
      a.href = url;
      a.download = `edusarpas-backup-${dateStr}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setFeedback({
        type: 'ok',
        text: `Berhasil mengekspor ${taskCount} tugas dan ${rombels.length} rombel ke file JSON.`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal mengekspor data.',
      });
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const result = await onImportJson(text);
      setFeedback({
        type: 'ok',
        text: `Impor berhasil: ${result.tasksImported} tugas & ${result.rombelsImported} rombel dipulihkan.`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'File backup JSON tidak valid.',
      });
    }
  };

  const handleSaveSchedule = async (rombel: Rombel) => {
    const nextHint =
      editingSchedules[rombel.id] !== undefined
        ? editingSchedules[rombel.id]
        : rombel.scheduleHint ?? '';
    await onUpdateRombelSchedule(rombel.id, nextHint);
    setSavedRombelId(rombel.id);
    window.setTimeout(() => {
      setSavedRombelId((curr) => (curr === rombel.id ? null : curr));
    }, 1500);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Database className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Sinkronisasi, Backup & Jadwal 14 Rombel
              </h2>
              <p className="text-xs text-slate-500">
                Offline-first IndexedDB ({taskCount} tugas aktif)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-1.5 border-b border-slate-100 bg-slate-50 px-5 py-2.5">
          <button
            type="button"
            onClick={() => setActiveTab('sync')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
              activeTab === 'sync'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-white text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Cloud className="h-3.5 w-3.5" />
            Auto-Sync Laptop ↔ HP
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('backup')}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
              activeTab === 'backup'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-white text-slate-600 hover:bg-slate-100'
            }`}
          >
            Backup JSON
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('rombels')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
              activeTab === 'rombels'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-white text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Calendar className="h-3.5 w-3.5" />
            Jadwal 14 Rombel
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {feedback && (
            <div
              className={`mb-4 rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
                feedback.type === 'ok'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-rose-200 bg-rose-50 text-rose-800'
              }`}
            >
              {feedback.text}
            </div>
          )}

          {activeTab === 'sync' && (
            <form onSubmit={handleSaveSync} className="space-y-4">
              {/* Status Card */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                    <span>
                      Status:{' '}
                      {syncState === 'disabled'
                        ? 'Lokal Saja (Sync Nonaktif)'
                        : syncState === 'syncing'
                          ? 'Sedang Menyinkronkan...'
                          : syncState === 'error'
                            ? 'Gagal Sinkronisasi'
                            : 'Auto-Sync Aktif'}
                    </span>
                    {pendingCount > 0 && (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800 tabular-nums">
                        {pendingCount} antrean offline
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500">
                    {lastSyncedAt
                      ? `Terakhir sinkron: ${formatShortDateID(lastSyncedAt)}`
                      : 'Belum pernah sinkron di perangkat ini'}
                  </p>
                  {lastSyncError && (
                    <p className="text-[11px] font-medium text-rose-600">{lastSyncError}</p>
                  )}
                </div>

                {isSyncConfigured(syncConfig) && (
                  <button
                    type="button"
                    disabled={!isOnline || syncState === 'syncing'}
                    onClick={() => {
                      void onSyncNow();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-40"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${syncState === 'syncing' ? 'animate-spin' : ''}`}
                    />
                    Sync Sekarang
                  </button>
                )}
              </div>

              {/* Pilih Mode Sync */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Metode Sinkronisasi
                </label>
                <div className="mt-1.5 grid gap-2 sm:grid-cols-3">
                  {[
                    {
                      id: 'disabled' as SyncMode,
                      label: 'Lokal Saja',
                      desc: 'Hanya IndexedDB perangkat ini',
                      icon: <CloudOff className="h-4 w-4" />,
                    },
                    {
                      id: 'supabase' as SyncMode,
                      label: 'Supabase Cloud',
                      desc: 'Sinkron via internet (HP & Laptop)',
                      icon: <Cloud className="h-4 w-4" />,
                    },
                    {
                      id: 'custom-server' as SyncMode,
                      label: 'Server Wi-Fi Lokal',
                      desc: 'Via npm run sync-server',
                      icon: <Server className="h-4 w-4" />,
                    },
                  ].map((opt) => {
                    const active = draftSync.mode === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setDraftSync((prev) => ({ ...prev, mode: opt.id }))}
                        className={`rounded-xl border p-2.5 text-left transition ${
                          active
                            ? 'border-indigo-600 bg-indigo-50 text-indigo-900 ring-1 ring-indigo-600'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 text-xs font-bold">
                          {opt.icon}
                          <span>{opt.label}</span>
                        </div>
                        <p className="mt-0.5 text-[11px] opacity-75">{opt.desc}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {draftSync.mode !== 'disabled' && (
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                    Kode Ruang Sync (Harus sama di Laptop & HP)
                  </label>
                  <input
                    type="text"
                    required
                    value={draftSync.workspaceCode}
                    onChange={(e) =>
                      setDraftSync((prev) => ({ ...prev, workspaceCode: e.target.value }))
                    }
                    placeholder="Contoh: smk-informatika-budi"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              )}

              {draftSync.mode === 'supabase' && (
                <div className="space-y-3 rounded-2xl border border-indigo-100 bg-indigo-50/40 p-3.5">
                  <div>
                    <label className="block text-xs font-bold text-slate-700">
                      Supabase Project URL
                    </label>
                    <input
                      type="url"
                      required
                      value={draftSync.supabaseUrl}
                      onChange={(e) =>
                        setDraftSync((prev) => ({ ...prev, supabaseUrl: e.target.value }))
                      }
                      placeholder="https://xxxxxxxxxxxx.supabase.co"
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700">
                      Supabase Anon Key
                    </label>
                    <input
                      type="password"
                      required
                      value={draftSync.supabaseAnonKey}
                      onChange={(e) =>
                        setDraftSync((prev) => ({
                          ...prev,
                          supabaseAnonKey: e.target.value,
                        }))
                      }
                      placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none"
                    />
                  </div>

                  <div className="rounded-xl border border-indigo-200 bg-white p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-indigo-900">
                        SQL Tabel Supabase (jalankan sekali di SQL Editor)
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          void copyText(SUPABASE_SETUP_SQL, 'sql');
                        }}
                        className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2 py-1 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100"
                      >
                        {copiedKey === 'sql' ? (
                          <>
                            <Check className="h-3 w-3" /> Tersalin
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" /> Salin SQL
                          </>
                        )}
                      </button>
                    </div>
                    <pre className="mt-2 max-h-28 overflow-auto rounded-lg bg-slate-900 p-2 text-[10px] text-slate-100">
                      {SUPABASE_SETUP_SQL}
                    </pre>
                  </div>
                </div>
              )}

              {draftSync.mode === 'custom-server' && (
                <div className="space-y-2 rounded-2xl border border-teal-100 bg-teal-50/40 p-3.5">
                  <label className="block text-xs font-bold text-slate-700">
                    URL Server Sync Lokal / LAN
                  </label>
                  <input
                    type="url"
                    required
                    value={draftSync.serverUrl}
                    onChange={(e) =>
                      setDraftSync((prev) => ({ ...prev, serverUrl: e.target.value }))
                    }
                    placeholder="http://192.168.1.10:4789"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs focus:border-teal-500 focus:outline-none"
                  />
                  <p className="text-[11px] text-slate-600">
                    Jalankan <code>npm run sync-server</code> di laptop, lalu masukkan alamat
                    IP LAN laptop (misal <code>http://192.168.1.10:4789</code>) di laptop & HP.
                  </p>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                {isSyncConfigured(draftSync) && (
                  <button
                    type="button"
                    onClick={() => {
                      void copyText(buildPairingUrl(draftSync), 'link');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-800 hover:bg-indigo-100"
                  >
                    {copiedKey === 'link' ? (
                      <>
                        <Check className="h-3.5 w-3.5" /> Tautan Pairing Tersalin!
                      </>
                    ) : (
                      <>
                        <Link2 className="h-3.5 w-3.5" /> Salin Tautan Pairing ke HP
                      </>
                    )}
                  </button>
                )}

                <button
                  type="submit"
                  disabled={savingSync}
                  className="ml-auto rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50"
                >
                  {savingSync ? 'Menyimpan...' : 'Simpan & Sinkronkan'}
                </button>
              </div>
            </form>
          )}

          {activeTab === 'backup' && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-slate-200 p-4">
                <h3 className="text-sm font-bold text-slate-900">
                  Ekspor Backup (.json)
                </h3>
                <p className="mt-1 text-xs text-slate-600">
                  Unduh seluruh tugas, status darurat, progres 14 rombel, dan jadwal kelas
                  sebagai cadangan offline.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    void handleExport();
                  }}
                  className="mt-3 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  <Download className="h-4 w-4" />
                  Unduh File Backup JSON
                </button>
              </div>

              <div className="rounded-2xl border border-slate-200 p-4">
                <h3 className="text-sm font-bold text-slate-900">
                  Impor Backup (.json)
                </h3>
                <p className="mt-1 text-xs text-slate-600">
                  Pilih file <code>.json</code> hasil ekspor EduSarpras TaskFlow. Data saat ini
                  akan diganti dengan isi file backup.
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={(e) => {
                    void handleFileChange(e);
                  }}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-3 inline-flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 text-xs font-semibold text-indigo-800 hover:bg-indigo-100"
                >
                  <Upload className="h-4 w-4" />
                  Pilih File Backup JSON
                </button>
              </div>

              <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4">
                <h3 className="text-sm font-bold text-amber-950">
                  Reset ke Data Contoh Awal
                </h3>
                <p className="mt-1 text-xs text-amber-900/80">
                  Mengembalikan 14 rombel standar dan 9 tugas contoh Informatika & Sarpras.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onRequestResetSeed();
                  }}
                  className="mt-3 inline-flex items-center gap-2 rounded-xl border border-amber-300 bg-white px-4 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                >
                  <RotateCcw className="h-4 w-4" />
                  Reset Data Contoh
                </button>
              </div>
            </div>
          )}

          {activeTab === 'rombels' && (
            <div className="space-y-2.5">
              <p className="text-xs text-slate-500">
                Sesuaikan jadwal mengajar & ruangan default untuk setiap rombel agar tampil di
                matriks tugas.
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                {rombels.map((rombel) => {
                  const val =
                    editingSchedules[rombel.id] !== undefined
                      ? editingSchedules[rombel.id]
                      : rombel.scheduleHint ?? '';
                  const isSaved = savedRombelId === rombel.id;
                  return (
                    <div
                      key={rombel.id}
                      className="flex items-center gap-2 rounded-xl border border-slate-200 p-2.5"
                    >
                      <span className="w-11 shrink-0 rounded-lg bg-indigo-50 py-1 text-center text-xs font-bold text-indigo-700">
                        {rombel.id}
                      </span>
                      <input
                        type="text"
                        value={val}
                        onChange={(e) =>
                          setEditingSchedules((prev) => ({
                            ...prev,
                            [rombel.id]: e.target.value,
                          }))
                        }
                        placeholder="Misal: Senin 07:30 • Lab 1"
                        className="min-w-0 flex-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs focus:border-indigo-500 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          void handleSaveSchedule(rombel);
                        }}
                        className={`shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                          isSaved
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-900 text-white hover:bg-slate-800'
                        }`}
                      >
                        {isSaved ? <Check className="h-3.5 w-3.5" /> : 'Simpan'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className="flex justify-end border-t border-slate-200 bg-slate-50 px-5 py-3 pb-safe">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
