import React, { useMemo, useState } from 'react';
import {
  Ban,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eye,
  Flame,
  MapPin,
  Pencil,
  RotateCcw,
  Sparkles,
  Wrench,
} from 'lucide-react';
import {
  PriorityEvaluation,
  Rombel,
  RombelGrade,
  TaskItem,
  TaskStatus,
} from '../../types/task';
import { computeRombelStats } from '../../engine/priorityEngine';
import { formatRelativeDeadline, formatShortDateID } from '../../utils/dateUtils';
import { PriorityBadge } from '../common/PriorityBadge';
import { RombelMatrix } from './RombelMatrix';

interface TaskCardProps {
  task: TaskItem;
  priority: PriorityEvaluation;
  rombels: Rombel[];
  nowMs: number;
  selected: boolean;
  selectionMode: boolean;
  onToggleSelect: (taskId: string) => void;
  onOpenDetail: (taskId: string) => void;
  onEdit: (task: TaskItem) => void;
  onSetStatus: (taskId: string, status: TaskStatus, blockedReason?: string) => void;
  onRequestBlock: (task: TaskItem) => void;
  onToggleEmergency: (taskId: string) => void;
  onToggleRombel: (taskId: string, rombelId: string) => void;
  onSetGradeCompleted: (taskId: string, grade: RombelGrade, completed: boolean) => void;
  onUpdateRombelMeta: (
    taskId: string,
    rombelId: string,
    meta: { customDueAt?: string; note?: string },
  ) => void;
}

export const TaskCard: React.FC<TaskCardProps> = ({
  task,
  priority,
  rombels,
  nowMs,
  selected,
  selectionMode,
  onToggleSelect,
  onOpenDetail,
  onEdit,
  onSetStatus,
  onRequestBlock,
  onToggleEmergency,
  onToggleRombel,
  onSetGradeCompleted,
  onUpdateRombelMeta,
}) => {
  const [matrixExpanded, setMatrixExpanded] = useState(false);

  const rombelStats = useMemo(
    () => computeRombelStats(task.classProgress),
    [task.classProgress],
  );

  const hasRombels =
    task.context === 'INFORMATIKA' && Boolean(task.classProgress && task.classProgress.length > 0);

  const isDone = task.status === 'DONE';
  const isBlocked = task.status === 'BLOCKED';

  const cardAccentClass = isDone
    ? 'border-slate-200 bg-slate-50/80 opacity-85'
    : task.isEmergency
      ? 'border-rose-300 bg-white ring-1 ring-rose-200'
      : isBlocked
        ? 'border-amber-200 bg-amber-50/20'
        : 'border-slate-200 bg-white hover:border-slate-300';

  const handleQuickBlock = () => {
    if (isBlocked) {
      onSetStatus(task.id, 'ACTIVE');
      return;
    }
    onRequestBlock(task);
  };

  return (
    <article
      className={`rounded-2xl border p-3.5 shadow-soft transition-all sm:p-4 ${cardAccentClass} ${
        selected ? 'ring-2 ring-indigo-500 border-indigo-400' : ''
      }`}
    >
      <div className="flex items-start gap-2.5 sm:gap-3">
        {/* Checkbox pilih untuk Bulk Reschedule / status cepat */}
        {selectionMode ? (
          <button
            type="button"
            onClick={() => onToggleSelect(task.id)}
            aria-label={`Pilih tugas ${task.title}`}
            className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border text-xs font-bold transition sm:h-6 sm:w-6 ${
              selected
                ? 'border-indigo-600 bg-indigo-600 text-white'
                : 'border-slate-300 bg-white hover:border-indigo-500'
            }`}
          >
            {selected ? '✓' : ''}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onSetStatus(task.id, isDone ? 'ACTIVE' : 'DONE')}
            title={isDone ? 'Aktifkan kembali' : 'Tandai selesai'}
            aria-label={isDone ? 'Aktifkan kembali' : 'Tandai selesai'}
            className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border transition sm:h-6 sm:w-6 ${
              isDone
                ? 'border-emerald-500 bg-emerald-500 text-white hover:bg-emerald-600'
                : 'border-slate-300 bg-white text-transparent hover:border-emerald-500 hover:text-emerald-500'
            }`}
          >
            <CheckCircle2 className="h-4 w-4" />
          </button>
        )}

        <div className="min-w-0 flex-1">
          {/* Baris Badge Konteks, Kategori, Prioritas */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-bold tracking-wide ${
                  task.context === 'INFORMATIKA'
                    ? 'bg-indigo-50 text-indigo-700 border border-indigo-200/80'
                    : 'bg-teal-50 text-teal-700 border border-teal-200/80'
                }`}
              >
                {task.context === 'INFORMATIKA' ? (
                  <BookOpen className="h-3 w-3" />
                ) : (
                  <Wrench className="h-3 w-3" />
                )}
                {task.context}
              </span>

              <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                {task.category}
              </span>

              {isBlocked && (
                <span className="inline-flex items-center gap-1 rounded-lg bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800">
                  <Ban className="h-3 w-3" />
                  BLOCKED
                </span>
              )}

              {isDone && (
                <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                  SELESAI
                </span>
              )}
            </div>

            {!isDone && (
              <PriorityBadge
                level={priority.level}
                score={priority.score}
                isEmergency={task.isEmergency}
              />
            )}
          </div>

          {/* Judul & Deskripsi */}
          <div className="mt-2">
            <button
              type="button"
              onClick={() => onOpenDetail(task.id)}
              className="text-left group"
            >
              <h3
                className={`text-base font-bold leading-snug text-slate-900 group-hover:text-indigo-700 transition ${
                  isDone ? 'line-through text-slate-500' : ''
                }`}
              >
                {task.title}
              </h3>
            </button>
            {task.description && (
              <p className="mt-1 line-clamp-2 text-sm text-slate-600">{task.description}</p>
            )}
          </div>

          {/* Alasan Skor Prioritas Otomatis */}
          {!isDone && (
            <div className="mt-2.5 flex items-center gap-1.5 rounded-lg bg-slate-50 px-2.5 py-1.5 text-xs text-slate-600 border border-slate-200/70">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-indigo-500" />
              <span className="font-medium text-slate-700">Pemicu skor:</span>
              <span className="truncate">{priority.primaryReason}</span>
            </div>
          )}

          {/* Alasan Blocked */}
          {isBlocked && task.blockedReason && (
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
              <div>
                <span className="font-bold">Kendala: </span>
                <span>{task.blockedReason}</span>
              </div>
              <button
                type="button"
                onClick={() => onSetStatus(task.id, 'ACTIVE')}
                className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-amber-700"
              >
                <RotateCcw className="h-3 w-3" />
                Aktifkan Lagi
              </button>
            </div>
          )}

          {/* Metadata Tenggat, Lokasi, Urgensi/Dampak */}
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-500">
            <span
              className={`inline-flex items-center gap-1 font-medium ${
                priority.isOverdue && !isDone ? 'text-rose-600 font-semibold' : 'text-slate-600'
              }`}
            >
              <CalendarClock className="h-3.5 w-3.5 shrink-0" />
              <span>{formatShortDateID(priority.effectiveDueAt)}</span>
              {!isDone && (
                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] tabular-nums">
                  {formatRelativeDeadline(priority.effectiveDueAt, nowMs)}
                </span>
              )}
            </span>

            {task.location && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                <span>{task.location}</span>
              </span>
            )}

            <span className="inline-flex items-center gap-2 tabular-nums text-[11px] text-slate-500">
              <span>Urgensi {task.urgency}/5</span>
              <span>•</span>
              <span>Dampak {task.impact}/5</span>
            </span>
          </div>

          {/* Ringkasan & Matriks Progres Per Rombel (Informatika) */}
          {hasRombels && (
            <div className="mt-3">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-indigo-100 bg-indigo-50/50 px-3 py-2">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-indigo-900">
                      Progres Rombel: {rombelStats.completed}/{rombelStats.total} kelas selesai
                    </span>
                    <span className="font-bold tabular-nums text-indigo-700">
                      {rombelStats.percentage}%
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-indigo-100">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        rombelStats.percentage === 100 ? 'bg-emerald-500' : 'bg-indigo-600'
                      }`}
                      style={{ width: `${rombelStats.percentage}%` }}
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setMatrixExpanded((prev) => !prev)}
                  className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-50"
                >
                  {matrixExpanded ? (
                    <>
                      Tutup Matriks
                      <ChevronUp className="h-3.5 w-3.5" />
                    </>
                  ) : (
                    <>
                      Ceklist Kelas
                      <ChevronDown className="h-3.5 w-3.5" />
                    </>
                  )}
                </button>
              </div>

              {matrixExpanded && task.classProgress && (
                <div className="mt-2">
                  <RombelMatrix
                    taskId={task.id}
                    rombels={rombels}
                    classProgress={task.classProgress}
                    onToggleRombel={onToggleRombel}
                    onSetGradeCompleted={onSetGradeCompleted}
                    onUpdateRombelMeta={onUpdateRombelMeta}
                    onMarkTaskDone={() => onSetStatus(task.id, 'DONE')}
                    readOnly={isDone}
                  />
                </div>
              )}
            </div>
          )}

          {/* Footer Tombol Aksi */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              {!isDone && (
                <button
                  type="button"
                  onClick={() => onToggleEmergency(task.id)}
                  className={`inline-flex min-h-[36px] items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition ${
                    task.isEmergency
                      ? 'bg-rose-100 text-rose-800 hover:bg-rose-200'
                      : 'bg-slate-100 text-slate-600 hover:bg-rose-50 hover:text-rose-700'
                  }`}
                >
                  <Flame className="h-3.5 w-3.5" />
                  {task.isEmergency ? 'Cabut Darurat' : 'Darurat'}
                </button>
              )}

              {!isDone && (
                <button
                  type="button"
                  onClick={handleQuickBlock}
                  className={`inline-flex min-h-[36px] items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition ${
                    isBlocked
                      ? 'bg-amber-100 text-amber-800 hover:bg-amber-200'
                      : 'bg-slate-100 text-slate-600 hover:bg-amber-50 hover:text-amber-800'
                  }`}
                >
                  <Ban className="h-3.5 w-3.5" />
                  {isBlocked ? 'Buka Blocked' : 'Blocked'}
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onEdit(task)}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
              >
                <Pencil className="h-3.5 w-3.5" />
                Ubah
              </button>
              <button
                type="button"
                onClick={() => onOpenDetail(task.id)}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800"
              >
                <Eye className="h-3.5 w-3.5" />
                Detail
              </button>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
};
