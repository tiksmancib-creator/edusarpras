import React, { useState } from 'react';
import { CalendarClock, CalendarPlus, CheckSquare, X } from 'lucide-react';
import { fromLocalDateTimeInputValue, toLocalDateTimeInputValue } from '../../utils/dateUtils';

interface BulkActionBarProps {
  selectedCount: number;
  totalVisibleCount: number;
  onSelectAll: () => void;
  onClearSelection: () => void;
  onShiftDays: (days: number) => Promise<void>;
  onSetExactDate: (isoDate: string) => Promise<void>;
}

export const BulkActionBar: React.FC<BulkActionBarProps> = ({
  selectedCount,
  totalVisibleCount,
  onSelectAll,
  onClearSelection,
  onShiftDays,
  onSetExactDate,
}) => {
  const [customDate, setCustomDate] = useState(() =>
    toLocalDateTimeInputValue(new Date(Date.now() + 86400000).toISOString()),
  );
  const [busy, setBusy] = useState(false);

  const handleShift = async (days: number) => {
    if (selectedCount === 0) return;
    setBusy(true);
    try {
      await onShiftDays(days);
    } finally {
      setBusy(false);
    }
  };

  const handleApplyExact = async () => {
    if (selectedCount === 0 || !customDate) return;
    setBusy(true);
    try {
      await onSetExactDate(fromLocalDateTimeInputValue(customDate));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-2xl border border-indigo-200 bg-indigo-50/90 p-3 shadow-soft">
      <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-2.5 py-1 text-xs font-bold text-white tabular-nums">
            <CheckSquare className="h-3.5 w-3.5" />
            {selectedCount} dipilih
          </span>
          <button
            type="button"
            onClick={onSelectAll}
            className="rounded-lg border border-indigo-200 bg-white px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
          >
            Pilih Semua ({totalVisibleCount})
          </button>
          {selectedCount > 0 && (
            <button
              type="button"
              onClick={onClearSelection}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-slate-600 hover:bg-white"
            >
              <X className="h-3.5 w-3.5" />
              Kosongkan
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 inline-flex items-center gap-1 text-xs font-semibold text-indigo-900">
            <CalendarPlus className="h-3.5 w-3.5" />
            Geser Tenggat:
          </span>
          {[
            { label: '+1 Hari', days: 1 },
            { label: '+3 Hari', days: 3 },
            { label: '+7 Hari', days: 7 },
          ].map((opt) => (
            <button
              key={opt.days}
              type="button"
              disabled={busy || selectedCount === 0}
              onClick={() => handleShift(opt.days)}
              className="rounded-lg border border-indigo-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-indigo-800 transition hover:bg-indigo-600 hover:text-white disabled:opacity-40"
            >
              {opt.label}
            </button>
          ))}

          <div className="flex items-center gap-1.5 pl-0 sm:pl-2">
            <input
              type="datetime-local"
              value={customDate}
              onChange={(e) => setCustomDate(e.target.value)}
              className="rounded-lg border border-indigo-200 bg-white px-2 py-1 text-xs text-slate-700 focus:border-indigo-500 focus:outline-none"
            />
            <button
              type="button"
              disabled={busy || selectedCount === 0}
              onClick={handleApplyExact}
              className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-40"
            >
              <CalendarClock className="h-3.5 w-3.5" />
              Terapkan
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
