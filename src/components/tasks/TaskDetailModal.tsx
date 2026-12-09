import React, { useState } from 'react';
import {
  Ban,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Flame,
  MapPin,
  Pencil,
  Sparkles,
  Trash2,
  Wrench,
  X,
} from 'lucide-react';
import {
  PriorityEvaluation,
  Rombel,
  RombelGrade,
  TaskItem,
  TaskStatus,
} from '../../types/task';
import { formatDateTimeID, formatRelativeDeadline } from '../../utils/dateUtils';
import { PriorityBadge } from '../common/PriorityBadge';
import { RombelMatrix } from './RombelMatrix';

interface TaskDetailModalProps {
  task: TaskItem | null;
  priority: PriorityEvaluation | null;
  rombels: Rombel[];
  nowMs: number;
  onClose: () => void;
  onEdit: (task: TaskItem) => void;
  onRequestDelete: (task: TaskItem) => void;
  onSetStatus: (taskId: string, status: TaskStatus, blockedReason?: string) => void;
  onToggleEmergency: (taskId: string) => void;
  onToggleRombel: (taskId: string, rombelId: string) => void;
  onSetGradeCompleted: (taskId: string, grade: RombelGrade, completed: boolean) => void;
  onUpdateRombelMeta: (
    taskId: string,
    rombelId: string,
    meta: { customDueAt?: string; note?: string },
  ) => void;
}

export const TaskDetailModal: React.FC<TaskDetailModalProps> = ({
  task,
  priority,
  rombels,
  nowMs,
  onClose,
  onEdit,
  onRequestDelete,
  onSetStatus,
  onToggleEmergency,
  onToggleRombel,
  onSetGradeCompleted,
  onUpdateRombelMeta,
}) => {
  const [blockReasonInput, setBlockReasonInput] = useState('');
  const [showBlockForm, setShowBlockForm] = useState(false);

  if (!task || !priority) return null;

  const handleConfirmBlock = (e: React.FormEvent) => {
    e.preventDefault();
    onSetStatus(task.id, 'BLOCKED', blockReasonInput.trim() || 'Menunggu tindak lanjut');
    setShowBlockForm(false);
    setBlockReasonInput('');
  };

  const handleDelete = () => {
    onRequestDelete(task);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-0.5 text-xs font-bold ${
                  task.context === 'INFORMATIKA'
                    ? 'bg-indigo-50 text-indigo-700'
                    : 'bg-teal-50 text-teal-700'
                }`}
              >
                {task.context === 'INFORMATIKA' ? (
                  <BookOpen className="h-3.5 w-3.5" />
                ) : (
                  <Wrench className="h-3.5 w-3.5" />
                )}
                {task.context}
              </span>
              <span className="rounded-lg bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                {task.category}
              </span>
              {task.status !== 'DONE' && (
                <PriorityBadge
                  level={priority.level}
                  score={priority.score}
                  isEmergency={task.isEmergency}
                />
              )}
              {task.status === 'DONE' && (
                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                  SELESAI
                </span>
              )}
              {task.status === 'BLOCKED' && (
                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800">
                  BLOCKED
                </span>
              )}
            </div>
            <h2 className="text-lg font-bold text-slate-900 sm:text-xl">{task.title}</h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Tutup detail"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
          {/* Deskripsi */}
          {task.description && (
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Deskripsi
              </h3>
              <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                {task.description}
              </p>
            </div>
          )}

          {/* Ringkasan Auto-Priority Engine */}
          <div className="rounded-2xl border border-indigo-100 bg-indigo-50/50 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-800">
                <Sparkles className="h-4 w-4 text-indigo-600" />
                Analisis Mesin Skor Prioritas
              </div>
              <span className="text-sm font-extrabold tabular-nums text-indigo-900">
                Skor {priority.score}/100
              </span>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {priority.reasons.map((reason) => (
                <span
                  key={reason}
                  className="rounded-lg border border-indigo-200/80 bg-white px-2.5 py-1 text-xs font-medium text-slate-700"
                >
                  {reason}
                </span>
              ))}
            </div>
          </div>

          {/* Grid Metadata */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 p-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Tenggat Utama & Efektif
              </p>
              <div className="mt-1 flex items-center gap-2 text-sm font-semibold text-slate-800">
                <CalendarClock className="h-4 w-4 text-indigo-600" />
                <span>{formatDateTimeID(priority.effectiveDueAt)}</span>
              </div>
              {task.status !== 'DONE' && (
                <p
                  className={`mt-1 text-xs font-medium ${
                    priority.isOverdue ? 'text-rose-600' : 'text-slate-500'
                  }`}
                >
                  {formatRelativeDeadline(priority.effectiveDueAt, nowMs)}
                </p>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 p-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Lokasi & Parameter
              </p>
              <div className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-slate-800">
                <MapPin className="h-4 w-4 text-teal-600" />
                <span>{task.location || 'Tidak ditentukan'}</span>
              </div>
              <p className="mt-1 text-xs text-slate-500 tabular-nums">
                Urgensi: {task.urgency}/5 • Dampak: {task.impact}/5
              </p>
            </div>
          </div>

          {/* Info Blocked */}
          {task.status === 'BLOCKED' && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3.5">
              <p className="text-xs font-bold uppercase tracking-wider text-amber-800">
                Status Menunggu Tindak Lanjut / Blocked
              </p>
              <p className="mt-1 text-sm text-amber-950">
                {task.blockedReason || 'Belum ada catatan kendala.'}
              </p>
            </div>
          )}

          {/* Form inline untuk ubah ke BLOCKED */}
          {showBlockForm && (
            <form
              onSubmit={handleConfirmBlock}
              className="rounded-2xl border border-amber-300 bg-amber-50/70 p-3.5"
            >
              <label className="block text-xs font-bold text-amber-900">
                Alasan / Pihak yang Ditunggu
              </label>
              <input
                type="text"
                value={blockReasonInput}
                onChange={(e) => setBlockReasonInput(e.target.value)}
                placeholder="Contoh: Menunggu persetujuan RAB / jadwal teknisi / data operator"
                className="mt-1.5 w-full rounded-xl border border-amber-300 bg-white px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
                autoFocus
              />
              <div className="mt-2.5 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowBlockForm(false)}
                  className="rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-white"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700"
                >
                  Simpan Status Blocked
                </button>
              </div>
            </form>
          )}

          {/* Matriks Rombel untuk Informatika */}
          {task.context === 'INFORMATIKA' &&
            task.classProgress &&
            task.classProgress.length > 0 && (
              <RombelMatrix
                taskId={task.id}
                rombels={rombels}
                classProgress={task.classProgress}
                onToggleRombel={onToggleRombel}
                onSetGradeCompleted={onSetGradeCompleted}
                onUpdateRombelMeta={onUpdateRombelMeta}
                onMarkTaskDone={() => onSetStatus(task.id, 'DONE')}
                readOnly={task.status === 'DONE'}
              />
            )}
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3.5 pb-safe">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                onSetStatus(task.id, task.status === 'DONE' ? 'ACTIVE' : 'DONE')
              }
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                task.status === 'DONE'
                  ? 'bg-slate-200 text-slate-800 hover:bg-slate-300'
                  : 'bg-emerald-600 text-white hover:bg-emerald-700'
              }`}
            >
              <CheckCircle2 className="h-4 w-4" />
              {task.status === 'DONE' ? 'Aktifkan Lagi' : 'Tandai Selesai'}
            </button>

            {task.status !== 'DONE' && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    if (task.status === 'BLOCKED') {
                      onSetStatus(task.id, 'ACTIVE');
                    } else {
                      setBlockReasonInput(task.blockedReason ?? '');
                      setShowBlockForm((prev) => !prev);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                >
                  <Ban className="h-4 w-4" />
                  {task.status === 'BLOCKED' ? 'Buka Blocked' : 'Tandai Blocked'}
                </button>

                <button
                  type="button"
                  onClick={() => onToggleEmergency(task.id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                    task.isEmergency
                      ? 'border-rose-300 bg-rose-600 text-white hover:bg-rose-700'
                      : 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                  }`}
                >
                  <Flame className="h-4 w-4" />
                  {task.isEmergency ? 'Darurat Aktif' : 'Mode Darurat'}
                </button>
              </>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDelete}
              className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-white px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"
            >
              <Trash2 className="h-4 w-4" />
              Hapus
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onEdit(task);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              <Pencil className="h-4 w-4" />
              Edit Tugas
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
