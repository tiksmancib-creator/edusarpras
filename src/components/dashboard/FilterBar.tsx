import React from 'react';
import { CalendarRange, Search, X } from 'lucide-react';
import { ALL_CATEGORIES, QuickFilter, Rombel, TaskCategory } from '../../types/task';

interface FilterBarProps {
  activeFilter: QuickFilter;
  onFilterChange: (filter: QuickFilter) => void;
  categoryFilter: TaskCategory | 'ALL';
  onCategoryChange: (cat: TaskCategory | 'ALL') => void;
  rombels: Rombel[];
  rombelFilter: string;
  onRombelFilterChange: (rombelId: string) => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  selectionMode: boolean;
  onToggleSelectionMode: () => void;
  counts: Record<QuickFilter, number>;
}

const FILTER_TABS: Array<{ id: QuickFilter; label: string }> = [
  { id: 'ALL', label: 'Semua Aktif' },
  { id: 'INFORMATIKA', label: 'Informatika' },
  { id: 'SARPRAS', label: 'Sarpras' },
  { id: 'BLOCKED', label: 'Blocked' },
  { id: 'DONE', label: 'Selesai' },
];

export const FilterBar: React.FC<FilterBarProps> = ({
  activeFilter,
  onFilterChange,
  categoryFilter,
  onCategoryChange,
  rombels,
  rombelFilter,
  onRombelFilterChange,
  searchQuery,
  onSearchChange,
  selectionMode,
  onToggleSelectionMode,
  counts,
}) => {
  return (
    <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-3 shadow-soft">
      {/* Quick Filter Pills */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {FILTER_TABS.map((tab) => {
            const isActive = activeFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onFilterChange(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  isActive
                    ? tab.id === 'BLOCKED'
                      ? 'bg-amber-600 text-white shadow-sm'
                      : tab.id === 'SARPRAS'
                        ? 'bg-teal-600 text-white shadow-sm'
                        : 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : 'bg-white text-slate-600'
                  }`}
                >
                  {counts[tab.id]}
                </span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onToggleSelectionMode}
          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
            selectionMode
              ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
          }`}
        >
          <CalendarRange className="h-3.5 w-3.5" />
          {selectionMode ? 'Selesai Pilih' : 'Geser Jadwal Cepat'}
        </button>
      </div>

      {/* Search & Category */}
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Cari judul tugas, lokasi lab, atau kelas (misal: X-7)..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-8 text-sm text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-700"
              aria-label="Hapus pencarian"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => onCategoryChange(e.target.value as TaskCategory | 'ALL')}
          aria-label="Filter kategori"
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700 focus:border-indigo-500 focus:bg-white focus:outline-none sm:w-44"
        >
          <option value="ALL">Semua Kategori</option>
          {ALL_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>

        {activeFilter !== 'SARPRAS' && (
          <select
            value={rombelFilter}
            onChange={(e) => onRombelFilterChange(e.target.value)}
            aria-label="Filter rombel belum selesai"
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700 focus:border-indigo-500 focus:bg-white focus:outline-none sm:w-48"
          >
            <option value="ALL">Semua Rombel (14)</option>
            {rombels.map((rombel) => (
              <option key={rombel.id} value={rombel.id}>
                Belum selesai: {rombel.id}
              </option>
            ))}
          </select>
        )}
      </div>
    </div>
  );
};
