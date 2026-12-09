import React from 'react';
import {
  Cloud,
  CloudOff,
  Database,
  Download,
  Flame,
  Plus,
  RefreshCw,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { SyncState } from '../../hooks/useAutoSync';

interface HeaderProps {
  title: string;
  subtitle: string;
  isOnline: boolean;
  syncState: SyncState;
  pendingSyncCount: number;
  canInstall: boolean;
  onInstall: () => void;
  onNewTask: () => void;
  onNewEmergency: () => void;
  onOpenDataManager: (tab?: 'sync' | 'backup' | 'rombels') => void;
}

export const Header: React.FC<HeaderProps> = ({
  title,
  subtitle,
  isOnline,
  syncState,
  pendingSyncCount,
  canInstall,
  onInstall,
  onNewTask,
  onNewEmergency,
  onOpenDataManager,
}) => {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          <img
            src="/favicon.svg"
            alt="EduSarpras"
            className="h-9 w-9 shrink-0 rounded-xl lg:hidden"
          />
          <div className="min-w-0">
            <h2 className="truncate text-base font-extrabold text-slate-900 sm:text-lg">
              {title}
            </h2>
            <p className="truncate text-xs text-slate-500">{subtitle}</p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {/* Status sync pill */}
          <button
            type="button"
            onClick={() => onOpenDataManager('sync')}
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
              syncState === 'error'
                ? 'bg-rose-100 text-rose-800 hover:bg-rose-200'
                : syncState === 'disabled'
                  ? 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
            }`}
            title="Pengaturan Auto-Sync Laptop ↔ HP"
          >
            {syncState === 'syncing' ? (
              <RefreshCw className="h-3.5 w-3.5 animate-spin" />
            ) : syncState === 'disabled' ? (
              <CloudOff className="h-3.5 w-3.5" />
            ) : (
              <Cloud className="h-3.5 w-3.5" />
            )}
            <span className="hidden sm:inline">
              {syncState === 'disabled'
                ? 'Lokal'
                : syncState === 'syncing'
                  ? 'Sync...'
                  : syncState === 'error'
                    ? 'Sync Error'
                    : 'Auto-Sync'}
            </span>
            {pendingSyncCount > 0 && (
              <span className="rounded-full bg-amber-500 px-1.5 text-[10px] font-bold text-white tabular-nums">
                {pendingSyncCount}
              </span>
            )}
          </button>

          {/* Status offline pill */}
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
              isOnline
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-amber-100 text-amber-800'
            }`}
            title={
              isOnline
                ? 'Terhubung & data lokal IndexedDB aktif'
                : 'Offline — semua perubahan tetap tersimpan lokal'
            }
          >
            {isOnline ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">{isOnline ? 'Offline-Ready' : 'Offline'}</span>
          </span>

          {canInstall && (
            <button
              type="button"
              onClick={onInstall}
              className="inline-flex items-center gap-1 rounded-xl border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-bold text-indigo-700 hover:bg-indigo-100 lg:hidden"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Install</span>
            </button>
          )}

          {/* Tombol Tambah & Darurat Cepat di Mobile */}
          <button
            type="button"
            onClick={onNewTask}
            className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-2.5 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-indigo-700 lg:hidden"
            title="Tambah Tugas Baru"
          >
            <Plus className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Tugas</span>
          </button>

          <button
            type="button"
            onClick={onNewEmergency}
            className="inline-flex items-center gap-1 rounded-xl bg-rose-600 px-2.5 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-rose-700 lg:hidden"
            title="Lapor Insiden Darurat"
          >
            <Flame className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Darurat</span>
          </button>

          {/* Data & Backup di Mobile */}
          <button
            type="button"
            onClick={() => onOpenDataManager('backup')}
            className="rounded-xl border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900 lg:hidden"
            title="Data, Backup & Jadwal Rombel"
            aria-label="Data, Backup dan Jadwal Rombel"
          >
            <Database className="h-4 w-4" />
          </button>

          {/* Desktop action shortcut */}
          <button
            type="button"
            onClick={onNewTask}
            className="hidden items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-indigo-700 lg:inline-flex"
          >
            <Plus className="h-4 w-4" />
            Tambah Tugas
          </button>
        </div>
      </div>
    </header>
  );
};
