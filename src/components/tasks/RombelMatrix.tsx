import React, { useMemo, useState } from 'react';
import {
  CalendarClock,
  Check,
  CheckCheck,
  MessageSquareText,
  Pencil,
  X,
} from 'lucide-react';
import { Rombel, RombelGrade, RombelProgressItem } from '../../types/task';
import { computeRombelStats } from '../../engine/priorityEngine';
import {
  formatShortDateID,
  fromLocalDateTimeInputValue,
  toLocalDateTimeInputValue,
} from '../../utils/dateUtils';

interface RombelMatrixProps {
  taskId: string;
  rombels: Rombel[];
  classProgress: RombelProgressItem[];
  onToggleRombel: (taskId: string, rombelId: string) => void;
  onSetGradeCompleted: (taskId: string, grade: RombelGrade, completed: boolean) => void;
  onUpdateRombelMeta: (
    taskId: string,
    rombelId: string,
    meta: { customDueAt?: string; note?: string },
  ) => void;
  onMarkTaskDone?: () => void;
  readOnly?: boolean;
}

export const RombelMatrix: React.FC<RombelMatrixProps> = ({
  taskId,
  rombels,
  classProgress,
  onToggleRombel,
  onSetGradeCompleted,
  onUpdateRombelMeta,
  onMarkTaskDone,
  readOnly = false,
}) => {
  const [editingRombelId, setEditingRombelId] = useState<string | null>(null);
  const [draftNote, setDraftNote] = useState('');
  const [draftDueAt, setDraftDueAt] = useState('');

  const stats = useMemo(() => computeRombelStats(classProgress), [classProgress]);

  const rombelLookup = useMemo(() => {
    const map = new Map<string, Rombel>();
    for (const r of rombels) {
      map.set(r.id, r);
    }
    return map;
  }, [rombels]);

  const { gradeXItems, gradeXIItems } = useMemo(() => {
    const x: RombelProgressItem[] = [];
    const xi: RombelProgressItem[] = [];
    for (const item of classProgress) {
      const info = rombelLookup.get(item.rombelId);
      const isXI = info ? info.grade === 'XI' : item.rombelId.startsWith('XI-');
      if (isXI) {
        xi.push(item);
      } else {
        x.push(item);
      }
    }
    return { gradeXItems: x, gradeXIItems: xi };
  }, [classProgress, rombelLookup]);

  const allXCompleted =
    gradeXItems.length > 0 && gradeXItems.every((item) => item.completed);
  const allXICompleted =
    gradeXIItems.length > 0 && gradeXIItems.every((item) => item.completed);

  const openEditor = (item: RombelProgressItem) => {
    if (editingRombelId === item.rombelId) {
      setEditingRombelId(null);
      return;
    }
    setEditingRombelId(item.rombelId);
    setDraftNote(item.note ?? '');
    setDraftDueAt(item.customDueAt ? toLocalDateTimeInputValue(item.customDueAt) : '');
  };

  const handleSaveMeta = (rombelId: string) => {
    onUpdateRombelMeta(taskId, rombelId, {
      note: draftNote,
      customDueAt: draftDueAt ? fromLocalDateTimeInputValue(draftDueAt) : undefined,
    });
    setEditingRombelId(null);
  };

  const renderChip = (item: RombelProgressItem) => {
    const info = rombelLookup.get(item.rombelId);
    const hasMeta = Boolean(item.note || item.customDueAt);
    const isEditing = editingRombelId === item.rombelId;

    return (
      <div
        key={item.rombelId}
        className={`group relative flex items-center justify-between rounded-xl border px-2.5 py-2 transition ${
          item.completed
            ? 'border-emerald-200 bg-emerald-50/80 text-emerald-900'
            : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300'
        } ${isEditing ? 'ring-2 ring-indigo-500' : ''}`}
      >
        <button
          type="button"
          disabled={readOnly}
          onClick={() => onToggleRombel(taskId, item.rombelId)}
          title={info?.scheduleHint ? `${item.rombelId} (${info.scheduleHint})` : item.rombelId}
          className="flex min-w-0 flex-1 items-center gap-2 text-left disabled:cursor-default"
        >
          <span
            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border text-xs transition ${
              item.completed
                ? 'border-emerald-600 bg-emerald-600 text-white'
                : 'border-slate-300 bg-slate-50 text-transparent group-hover:border-indigo-400'
            }`}
          >
            <Check className="h-3.5 w-3.5 stroke-[2.5]" />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-1">
              <span
                className={`text-xs font-bold tabular-nums ${
                  item.completed ? 'line-through opacity-75' : ''
                }`}
              >
                {item.rombelId}
              </span>
              {hasMeta && (
                <span
                  className="inline-block h-1.5 w-1.5 rounded-full bg-indigo-500"
                  title="Memiliki catatan atau penyesuaian tenggat"
                />
              )}
            </div>
            {item.customDueAt && !item.completed ? (
              <p className="truncate text-[10px] font-medium text-amber-700">
                {formatShortDateID(item.customDueAt)}
              </p>
            ) : (
              info?.scheduleHint && (
                <p className="truncate text-[10px] text-slate-400">{info.scheduleHint}</p>
              )
            )}
          </div>
        </button>

        {!readOnly && (
          <button
            type="button"
            onClick={() => openEditor(item)}
            title="Catatan / tenggat per rombel"
            className={`ml-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition ${
              hasMeta
                ? 'text-indigo-600 hover:bg-indigo-100'
                : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700'
            }`}
          >
            {hasMeta ? (
              <MessageSquareText className="h-3.5 w-3.5" />
            ) : (
              <Pencil className="h-3.5 w-3.5" />
            )}
          </button>
        )}
      </div>
    );
  };

  return (
    <div className="rounded-xl border border-indigo-100 bg-slate-50/80 p-3">
      {/* Header Progres + Tombol Cepat */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wide text-indigo-700">
              Matriks Progres Rombel
            </span>
            <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-bold tabular-nums text-indigo-800">
              {stats.completed}/{stats.total} kelas selesai ({stats.percentage}%)
            </span>
          </div>
          <div className="mt-1.5 h-2 w-full max-w-xs overflow-hidden rounded-full bg-slate-200">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                stats.percentage === 100 ? 'bg-emerald-500' : 'bg-indigo-600'
              }`}
              style={{ width: `${stats.percentage}%` }}
            />
          </div>
        </div>

        {!readOnly && (
          <div className="flex flex-wrap items-center gap-1.5">
            {gradeXItems.length > 0 && (
              <button
                type="button"
                onClick={() => onSetGradeCompleted(taskId, 'X', !allXCompleted)}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                  allXCompleted
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                    : 'border-indigo-200 bg-white text-indigo-700 hover:bg-indigo-50'
                }`}
              >
                <CheckCheck className="h-3.5 w-3.5" />
                {allXCompleted ? 'Batal Semua X' : 'Centang Semua X'}
              </button>
            )}
            {gradeXIItems.length > 0 && (
              <button
                type="button"
                onClick={() => onSetGradeCompleted(taskId, 'XI', !allXICompleted)}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                  allXICompleted
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                    : 'border-indigo-200 bg-white text-indigo-700 hover:bg-indigo-50'
                }`}
              >
                <CheckCheck className="h-3.5 w-3.5" />
                {allXICompleted ? 'Batal Semua XI' : 'Centang Semua XI'}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Grid Kelas X */}
      {gradeXItems.length > 0 && (
        <div className="mt-3">
          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Kelas X ({gradeXItems.filter((i) => i.completed).length}/{gradeXItems.length})
          </p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 md:grid-cols-6">
            {gradeXItems.map(renderChip)}
          </div>
        </div>
      )}

      {/* Grid Kelas XI */}
      {gradeXIItems.length > 0 && (
        <div className="mt-3">
          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Kelas XI ({gradeXIItems.filter((i) => i.completed).length}/{gradeXIItems.length})
          </p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 md:grid-cols-6">
            {gradeXIItems.map(renderChip)}
          </div>
        </div>
      )}

      {/* Ajak selesaikan tugas utama saat 100% kelas sudah dicentang */}
      {stats.total > 0 && stats.percentage === 100 && !readOnly && onMarkTaskDone && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
          <span className="font-semibold">
            Seluruh {stats.total} rombel telah selesai (100%)!
          </span>
          <button
            type="button"
            onClick={onMarkTaskDone}
            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-700"
          >
            <Check className="h-3.5 w-3.5" />
            Tandai Tugas Selesai (DONE)
          </button>
        </div>
      )}

      {/* Catatan aktif yang tersimpan */}
      {classProgress.some((item) => item.note || item.customDueAt) && !editingRombelId && (
        <div className="mt-3 space-y-1 border-t border-slate-200/80 pt-2">
          {classProgress
            .filter((item) => item.note || item.customDueAt)
            .map((item) => (
              <div
                key={`note-${item.rombelId}`}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white px-2.5 py-1.5 text-xs text-slate-600 border border-slate-200/70"
              >
                <div className="flex items-center gap-2">
                  <span className="font-bold text-indigo-700">{item.rombelId}:</span>
                  {item.note && <span>{item.note}</span>}
                  {item.customDueAt && (
                    <span className="inline-flex items-center gap-1 rounded bg-amber-50 px-1.5 py-0.5 text-[11px] font-medium text-amber-800">
                      <CalendarClock className="h-3 w-3" />
                      {formatShortDateID(item.customDueAt)}
                    </span>
                  )}
                </div>
                {!readOnly && (
                  <button
                    type="button"
                    onClick={() => openEditor(item)}
                    className="text-[11px] font-semibold text-indigo-600 hover:underline"
                  >
                    Ubah
                  </button>
                )}
              </div>
            ))}
        </div>
      )}

      {/* Editor Catatan & Tenggat Khusus Per Rombel */}
      {editingRombelId && !readOnly && (
        <div className="mt-3 rounded-xl border border-indigo-200 bg-white p-3 shadow-sm">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-slate-800">
              Catatan & Tenggat Khusus — {editingRombelId}
            </h4>
            <button
              type="button"
              onClick={() => setEditingRombelId(null)}
              className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-2 grid gap-2.5 sm:grid-cols-2">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600">
                Catatan Rombel
              </label>
              <input
                type="text"
                value={draftNote}
                onChange={(e) => setDraftNote(e.target.value)}
                placeholder="Contoh: Lanjut materi loop minggu depan"
                className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600">
                Penyesuaian Tenggat (Opsional)
              </label>
              <div className="mt-1 flex items-center gap-1.5">
                <input
                  type="datetime-local"
                  value={draftDueAt}
                  onChange={(e) => setDraftDueAt(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                />
                {draftDueAt && (
                  <button
                    type="button"
                    onClick={() => setDraftDueAt('')}
                    className="rounded-lg border border-slate-200 px-2 py-1.5 text-[11px] font-medium text-slate-600 hover:bg-slate-100"
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>
          </div>
          <div className="mt-2.5 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditingRombelId(null)}
              className="rounded-lg px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={() => handleSaveMeta(editingRombelId)}
              className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              Simpan Rombel
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
