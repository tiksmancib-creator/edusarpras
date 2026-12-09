import React from 'react';
import {
  Award,
  Ban,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Cloud,
  CloudOff,
  Database,
  Download,
  FileText,
  Flame,
  LayoutDashboard,
  Plus,
  RefreshCw,
  Users,
  Wifi,
  WifiOff,
  Wrench,
} from 'lucide-react';
import { QuickFilter } from '../../types/task';
import { SyncState } from '../../hooks/useAutoSync';

export type AppSection = 'TASKS' | 'ATTENDANCE' | 'JOURNAL' | 'GRADES' | 'STUDENTS';

interface SidebarProps {
  activeSection: AppSection;
  onSectionChange: (section: AppSection) => void;
  activeFilter: QuickFilter;
  onFilterChange: (filter: QuickFilter) => void;
  counts: Record<QuickFilter, number>;
  schoolCounts: {
    students: number;
    journals: number;
    gradeSessions: number;
  };
  isOnline: boolean;
  syncState: SyncState;
  pendingSyncCount: number;
  canInstall: boolean;
  onInstall: () => void;
  onNewTask: () => void;
  onNewEmergency: () => void;
  onOpenDataManager: (tab?: 'sync' | 'backup' | 'rombels') => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeSection,
  onSectionChange,
  activeFilter,
  onFilterChange,
  counts,
  schoolCounts,
  isOnline,
  syncState,
  pendingSyncCount,
  canInstall,
  onInstall,
  onNewTask,
  onNewEmergency,
  onOpenDataManager,
}) => {
  const navItems: Array<{
    id: QuickFilter;
    label: string;
    subtitle: string;
    icon: React.ReactNode;
  }> = [
    {
      id: 'ALL',
      label: 'Prioritas Aktif',
      subtitle: 'Semua tugas siap jalan',
      icon: <LayoutDashboard className="h-4 w-4" />,
    },
    {
      id: 'INFORMATIKA',
      label: 'Informatika',
      subtitle: '14 Rombel (X-1..XI-2)',
      icon: <BookOpen className="h-4 w-4" />,
    },
    {
      id: 'SARPRAS',
      label: 'Sarpras Sekolah',
      subtitle: 'Pemeliharaan & Layanan',
      icon: <Wrench className="h-4 w-4" />,
    },
    {
      id: 'BLOCKED',
      label: 'Blocked / Tertahan',
      subtitle: 'Menunggu tindak lanjut',
      icon: <Ban className="h-4 w-4" />,
    },
    {
      id: 'DONE',
      label: 'Selesai',
      subtitle: 'Arsip tugas tuntas',
      icon: <CheckCircle2 className="h-4 w-4" />,
    },
  ];

  return (
    <aside className="hidden lg:flex lg:w-72 lg:shrink-0 lg:flex-col lg:border-r lg:border-slate-200 lg:bg-white">
      {/* Brand */}
      <div className="border-b border-slate-100 px-5 py-5">
        <div className="flex items-center gap-3">
          <img
            src="/favicon.svg"
            alt="Logo EduSarpras TaskFlow"
            className="h-10 w-10 rounded-xl shadow-sm"
          />
          <div>
            <h1 className="text-base font-extrabold tracking-tight text-slate-900">
              EduSarpras TaskFlow
            </h1>
            <p className="text-xs text-slate-500">14 Rombel & Staf Sarpras</p>
          </div>
        </div>

        {/* Tombol Aksi Utama */}
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onNewTask}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Tugas Baru
          </button>
          <button
            type="button"
            onClick={onNewEmergency}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-3 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-rose-700"
          >
            <Flame className="h-4 w-4" />
            Darurat
          </button>
        </div>
      </div>

      {/* Navigasi */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        <p className="px-3 pb-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
          Ruang Kerja Tugas
        </p>
        {navItems.map((item) => {
          const active = activeSection === 'TASKS' && activeFilter === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSectionChange('TASKS');
                onFilterChange(item.id);
              }}
              className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left transition ${
                active
                  ? 'bg-indigo-50 text-indigo-900 ring-1 ring-indigo-200'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center gap-3">
                <span
                  className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                    active
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {item.icon}
                </span>
                <div>
                  <p className="text-sm font-semibold leading-tight">{item.label}</p>
                  <p className="text-[11px] text-slate-500">{item.subtitle}</p>
                </div>
              </div>
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-bold tabular-nums ${
                  active
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {counts[item.id]}
              </span>
            </button>
          );
        })}

        <p className="px-3 pb-1 pt-4 text-[11px] font-bold uppercase tracking-wider text-slate-400">
          Kelas & Siswa
        </p>
        {[
          {
            id: 'ATTENDANCE' as AppSection,
            label: 'Absensi Siswa',
            subtitle: 'Hadir, Sakit, Izin, Alpa',
            icon: <ClipboardCheck className="h-4 w-4" />,
            badge: undefined,
          },
          {
            id: 'JOURNAL' as AppSection,
            label: 'Jurnal Mengajar',
            subtitle: 'Agenda & refleksi kelas',
            icon: <FileText className="h-4 w-4" />,
            badge: schoolCounts.journals,
          },
          {
            id: 'GRADES' as AppSection,
            label: 'Nilai Keaktifan',
            subtitle: 'Skor & rekap per rombel',
            icon: <Award className="h-4 w-4" />,
            badge: schoolCounts.gradeSessions,
          },
          {
            id: 'STUDENTS' as AppSection,
            label: 'Data Siswa (Excel)',
            subtitle: 'Import .xlsx & direktori',
            icon: <Users className="h-4 w-4" />,
            badge: schoolCounts.students,
          },
        ].map((item) => {
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSectionChange(item.id)}
              className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left transition ${
                active
                  ? 'bg-emerald-50 text-emerald-950 ring-1 ring-emerald-200'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center gap-3">
                <span
                  className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                    active
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {item.icon}
                </span>
                <div>
                  <p className="text-sm font-semibold leading-tight">{item.label}</p>
                  <p className="text-[11px] text-slate-500">{item.subtitle}</p>
                </div>
              </div>
              {typeof item.badge === 'number' && (
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-bold tabular-nums ${
                    active
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Footer Offline & PWA */}
      <div className="space-y-2 border-t border-slate-100 p-4">
        <div
          className={`flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium ${
            isOnline
              ? 'bg-emerald-50 text-emerald-800'
              : 'bg-amber-50 text-amber-800'
          }`}
        >
          {isOnline ? (
            <Wifi className="h-4 w-4 text-emerald-600" />
          ) : (
            <WifiOff className="h-4 w-4 text-amber-600" />
          )}
          <span>
            {isOnline ? 'Online • Tersimpan di IndexedDB' : 'Mode Offline Aktif'}
          </span>
        </div>

        {canInstall && (
          <button
            type="button"
            onClick={onInstall}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-bold text-indigo-700 transition hover:bg-indigo-100"
          >
            <Download className="h-4 w-4" />
            Install Aplikasi (PWA)
          </button>
        )}

        <button
          type="button"
          onClick={() => onOpenDataManager('sync')}
          className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs font-semibold transition ${
            syncState === 'error'
              ? 'bg-rose-50 text-rose-700 hover:bg-rose-100'
              : syncState === 'disabled'
                ? 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                : 'bg-indigo-50 text-indigo-800 hover:bg-indigo-100'
          }`}
        >
          <span className="flex items-center gap-2">
            {syncState === 'syncing' ? (
              <RefreshCw className="h-4 w-4 animate-spin text-indigo-600" />
            ) : syncState === 'disabled' ? (
              <CloudOff className="h-4 w-4 text-slate-500" />
            ) : (
              <Cloud className="h-4 w-4 text-indigo-600" />
            )}
            <span>
              {syncState === 'disabled'
                ? 'Sync Belum Aktif'
                : syncState === 'syncing'
                  ? 'Menyinkronkan...'
                  : syncState === 'error'
                    ? 'Sync Gagal (Cek)'
                    : 'Auto-Sync Aktif'}
            </span>
          </span>
          {pendingSyncCount > 0 && (
            <span className="rounded-full bg-amber-500 px-1.5 py-0.5 text-[10px] font-bold text-white tabular-nums">
              {pendingSyncCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => onOpenDataManager('backup')}
          className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 hover:text-slate-900"
        >
          <Database className="h-3.5 w-3.5 text-indigo-600" />
          Data, Backup & Jadwal
        </button>
      </div>
    </aside>
  );
};
