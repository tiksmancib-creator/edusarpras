import React from 'react';
import {
  Cloud,
  CloudOff,
  Database,
  Download,
  Flame,
  Plus,
  RefreshCw,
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
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-3.5 py-2.5 sm:gap-3 sm:px-6 sm:py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <img
            src="/favicon.svg"
            alt="EduSarpras"
            className="h-9 w-9 shrink-0 rounded-xl shadow-sm lg:hidden"
          />
          <div className="min-w-0">
            <h2 className="truncate text-[15px] font-extrabold leading-tight text-slate-900 sm:text-lg">
              {title}
            </h2>
            <p className="truncate text-[11px] text-slate-500 sm:text-xs">{subtitle}</p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {/* Status offline hanya ditampilkan menonjol saat offline di mobile agar header tidak penuh */}
          {!isOnline && (
            <span
              className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-1 text-[11px] font-bold text-amber-800"
              title="Mode Offline — perubahan tersimpan lokal"
            >
              <WifiOff className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Offline</span>
            </span>
          )}

          {/* Status sync pill ringkas */}
          <button
            type="button"
            onClick={() => onOpenDataManager('sync')}
            className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-2.5 text-xs font-semibold transition ${
              syncState === 'error'
                ? 'bg-rose-100 text-rose-800 hover:bg-rose-200'
                : syncState === 'disabled'
                  ? 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
            }`}
            title="Pengaturan Auto-Sync Laptop ↔ HP"
            aria-label="Pengaturan Auto-Sync"
          >
            {syncState === 'syncing' ? (
              <RefreshCw className="h-4 w-4 animate-spin" />
            ) : syncState === 'disabled' ? (
              <CloudOff className="h-4 w-4" />
            ) : (
              <Cloud className="h-4 w-4" />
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
              <span className="rounded-full bg-amber-500 px-1.5 py-0.5 text-[10px] font-bold text-white tabular-nums">
                {pendingSyncCount}
              </span>
            )}
          </button>

          {canInstall && (
            <button
              type="button"
              onClick={onInstall}
              className="inline-flex h-9 items-center gap-1 rounded-xl border border-indigo-200 bg-indigo-50 px-2.5 text-xs font-bold text-indigo-700 hover:bg-indigo-100 lg:hidden"
              title="Install Aplikasi PWA"
            >
              <Download className="h-4 w-4" />
              <span className="hidden sm:inline">Install</span>
            </button>
          )}

          {/* Data & Backup di Mobile */}
          <button
            type="button"
            onClick={() => onOpenDataManager('backup')}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900 lg:hidden"
            title="Data, Backup & Jadwal Rombel"
            aria-label="Data, Backup dan Jadwal Rombel"
          >
            <Database className="h-4 w-4" />
          </button>

          {/* Desktop action shortcuts */}
          <button
            type="button"
            onClick={onNewEmergency}
            className="hidden items-center gap-1.5 rounded-xl bg-rose-600 px-3 py-2 text-xs font-bold text-white shadow-sm hover:bg-rose-700 sm:inline-flex lg:hidden"
          >
            <Flame className="h-4 w-4" />
            Darurat
          </button>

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
