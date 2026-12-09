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
    <div className="grid grid-cols-2 gap-2 lg:grid-cols-4 lg:gap-3">
      <button
        type="button"
        onClick={() => onSelectFilter('ALL')}
        className="rounded-2xl border border-slate-200 bg-white p-2.5 text-left shadow-soft transition hover:border-indigo-300 active:scale-[0.99] sm:p-3.5"
      >
        <div className="flex items-center justify-between gap-1.5">
          <span className="truncate text-[11px] font-semibold text-slate-500 sm:text-xs">
            Siap Jalan
          </span>
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 sm:h-7 sm:w-7 sm:rounded-xl">
            <CheckSquare className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </span>
        </div>
        <p className="mt-1 text-xl font-extrabold tabular-nums text-slate-900 sm:mt-2 sm:text-2xl">
          {activeCount}
        </p>
        <p className="mt-0.5 hidden text-[11px] text-slate-500 sm:block">
          Diurutkan skor otomatis
        </p>
      </button>

      <button
        type="button"
        onClick={() => onSelectFilter('ALL')}
        className="rounded-2xl border border-rose-200/80 bg-white p-2.5 text-left shadow-soft transition hover:border-rose-300 active:scale-[0.99] sm:p-3.5"
      >
        <div className="flex items-center justify-between gap-1.5">
          <span className="truncate text-[11px] font-semibold text-slate-500 sm:text-xs">
            Kritis & Darurat
          </span>
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-rose-50 text-rose-600 sm:h-7 sm:w-7 sm:rounded-xl">
            <AlertOctagon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </span>
        </div>
        <p className="mt-1 text-xl font-extrabold tabular-nums text-rose-600 sm:mt-2 sm:text-2xl">
          {criticalCount}
        </p>
        <p className="mt-0.5 hidden text-[11px] text-slate-500 sm:block">
          Butuh tindakan segera
        </p>
      </button>

      <button
        type="button"
        onClick={() => onSelectFilter('INFORMATIKA')}
        className="rounded-2xl border border-slate-200 bg-white p-2.5 text-left shadow-soft transition hover:border-indigo-300 active:scale-[0.99] sm:p-3.5"
      >
        <div className="flex items-center justify-between gap-1.5">
          <span className="truncate text-[11px] font-semibold text-slate-500 sm:text-xs">
            Progres Rombel
          </span>
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 sm:h-7 sm:w-7 sm:rounded-xl">
            <BookOpen className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </span>
        </div>
        <p className="mt-1 text-xl font-extrabold tabular-nums text-indigo-700 sm:mt-2 sm:text-2xl">
          {rombelCompletionAvg}%
        </p>
        <p className="mt-0.5 hidden text-[11px] text-slate-500 sm:block">
          Rata-rata kelas X & XI
        </p>
      </button>

      <button
        type="button"
        onClick={() => onSelectFilter('BLOCKED')}
        className="rounded-2xl border border-amber-200/80 bg-white p-2.5 text-left shadow-soft transition hover:border-amber-300 active:scale-[0.99] sm:p-3.5"
      >
        <div className="flex items-center justify-between gap-1.5">
          <span className="truncate text-[11px] font-semibold text-slate-500 sm:text-xs">
            Blocked
          </span>
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-600 sm:h-7 sm:w-7 sm:rounded-xl">
            <Ban className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </span>
        </div>
        <p className="mt-1 text-xl font-extrabold tabular-nums text-amber-700 sm:mt-2 sm:text-2xl">
          {blockedCount}
        </p>
        <p className="mt-0.5 hidden text-[11px] text-slate-500 sm:block">
          Dipisah dari antrean aktif
        </p>
      </button>
    </div>
  );
};
