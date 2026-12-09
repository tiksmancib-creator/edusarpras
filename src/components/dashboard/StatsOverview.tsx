import React from 'react';
import { AlertOctagon, Ban, BookOpen, CheckSquare } from 'lucide-react';

interface StatsOverviewProps {
  activeCount: number;
  criticalCount: number;
  blockedCount: number;
  rombelCompletionAvg: number;
  onSelectFilter: (filter: 'ALL' | 'BLOCKED' | 'INFORMATIKA') => void;
}

export const StatsOverview: React.FC<StatsOverviewProps> = ({
  activeCount,
  criticalCount,
  blockedCount,
  rombelCompletionAvg,
  onSelectFilter,
}) => {
  return (
    <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4 lg:gap-3">
      <button
        type="button"
        onClick={() => onSelectFilter('ALL')}
        className="rounded-2xl border border-slate-200 bg-white p-3.5 text-left shadow-soft transition hover:border-indigo-300"
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500">Tugas Siap Jalan</span>
          <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <CheckSquare className="h-4 w-4" />
          </span>
        </div>
        <p className="mt-2 text-2xl font-extrabold tabular-nums text-slate-900">
          {activeCount}
        </p>
        <p className="mt-0.5 text-[11px] text-slate-500">Diurutkan skor otomatis</p>
      </button>

      <button
        type="button"
        onClick={() => onSelectFilter('ALL')}
        className="rounded-2xl border border-rose-200/80 bg-white p-3.5 text-left shadow-soft transition hover:border-rose-300"
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500">Kritis & Darurat</span>
          <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
            <AlertOctagon className="h-4 w-4" />
          </span>
        </div>
        <p className="mt-2 text-2xl font-extrabold tabular-nums text-rose-600">
          {criticalCount}
        </p>
        <p className="mt-0.5 text-[11px] text-slate-500">Butuh tindakan segera</p>
      </button>

      <button
        type="button"
        onClick={() => onSelectFilter('INFORMATIKA')}
        className="rounded-2xl border border-slate-200 bg-white p-3.5 text-left shadow-soft transition hover:border-indigo-300"
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500">Progres 14 Rombel</span>
          <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <BookOpen className="h-4 w-4" />
          </span>
        </div>
        <p className="mt-2 text-2xl font-extrabold tabular-nums text-indigo-700">
          {rombelCompletionAvg}%
        </p>
        <p className="mt-0.5 text-[11px] text-slate-500">Rata-rata kelas X & XI</p>
      </button>

      <button
        type="button"
        onClick={() => onSelectFilter('BLOCKED')}
        className="rounded-2xl border border-amber-200/80 bg-white p-3.5 text-left shadow-soft transition hover:border-amber-300"
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500">Menunggu / Blocked</span>
          <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
            <Ban className="h-4 w-4" />
          </span>
        </div>
        <p className="mt-2 text-2xl font-extrabold tabular-nums text-amber-700">
          {blockedCount}
        </p>
        <p className="mt-0.5 text-[11px] text-slate-500">Dipisah dari antrean aktif</p>
      </button>
    </div>
  );
};
