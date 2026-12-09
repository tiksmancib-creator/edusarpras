import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, Check, Flame, Wrench, X } from 'lucide-react';
import {
  ALL_CATEGORIES,
  INFORMATIKA_CATEGORIES,
  Rombel,
  RombelProgressItem,
  SARPRAS_CATEGORIES,
  TargetPreset,
  TaskCategory,
  TaskContext,
  TaskItem,
  TaskStatus,
} from '../../types/task';
import { TaskDraft } from '../../hooks/useTasks';
import {
  daysFromNowAtHourIso,
  fromLocalDateTimeInputValue,
  hoursFromNowIso,
  toLocalDateTimeInputValue,
} from '../../utils/dateUtils';

interface TaskFormModalProps {
  isOpen: boolean;
  editingTask: TaskItem | null;
  initialContext?: TaskContext;
  initialEmergency?: boolean;
  rombels: Rombel[];
  onClose: () => void;
  onSave: (draft: TaskDraft, existingId?: string) => Promise<void>;
}

const SCALE_LABELS: Record<1 | 2 | 3 | 4 | 5, string> = {
  1: 'Sangat Rendah',
  2: 'Rendah',
  3: 'Sedang',
  4: 'Tinggi',
  5: 'Sangat Tinggi',
};

export const TaskFormModal: React.FC<TaskFormModalProps> = ({
  isOpen,
  editingTask,
  initialContext = 'INFORMATIKA',
  initialEmergency = false,
  rombels,
  onClose,
  onSave,
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [context, setContext] = useState<TaskContext>('INFORMATIKA');
  const [category, setCategory] = useState<TaskCategory>('Mengajar');
  const [status, setStatus] = useState<TaskStatus>('ACTIVE');
  const [isEmergency, setIsEmergency] = useState(false);
  const [urgency, setUrgency] = useState<1 | 2 | 3 | 4 | 5>(3);
  const [impact, setImpact] = useState<1 | 2 | 3 | 4 | 5>(3);
  const [dueInput, setDueInput] = useState('');
  const [location, setLocation] = useState('');
  const [blockedReason, setBlockedReason] = useState('');
  const [targetPreset, setTargetPreset] = useState<TargetPreset>('ALL_14');
  const [selectedRombelIds, setSelectedRombelIds] = useState<string[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    if (editingTask) {
      setTitle(editingTask.title);
      setDescription(editingTask.description);
      setContext(editingTask.context);
      setCategory(editingTask.category);
      setStatus(editingTask.status);
      setIsEmergency(editingTask.isEmergency);
      setUrgency(editingTask.urgency);
      setImpact(editingTask.impact);
      setDueInput(toLocalDateTimeInputValue(editingTask.dueAt));
      setLocation(editingTask.location ?? '');
      setBlockedReason(editingTask.blockedReason ?? '');
      setTargetPreset(editingTask.targetPreset ?? 'MANUAL');
      setSelectedRombelIds(
        editingTask.classProgress?.map((item) => item.rombelId) ??
          rombels.map((r) => r.id),
      );
    } else {
      const ctx = initialEmergency ? 'SARPRAS' : initialContext;
      setTitle('');
      setDescription('');
      setContext(ctx);
      setCategory(
        initialEmergency
          ? 'Insiden/Layanan'
          : ctx === 'INFORMATIKA'
            ? 'Mengajar'
            : 'Pemeliharaan',
      );
      setStatus('ACTIVE');
      setIsEmergency(initialEmergency);
      setUrgency(initialEmergency ? 5 : 3);
      setImpact(initialEmergency ? 5 : 3);
      setDueInput(
        toLocalDateTimeInputValue(
          initialEmergency ? hoursFromNowIso(2) : daysFromNowAtHourIso(1, 14, 0),
        ),
      );
      setLocation(ctx === 'INFORMATIKA' ? 'Lab Komputer 1' : '');
      setBlockedReason('');
      setTargetPreset('ALL_14');
      setSelectedRombelIds(rombels.map((r) => r.id));
    }
  }, [isOpen, editingTask, initialContext, initialEmergency, rombels]);

  const suggestedCategories = useMemo(
    () => (context === 'INFORMATIKA' ? INFORMATIKA_CATEGORIES : SARPRAS_CATEGORIES),
    [context],
  );

  if (!isOpen) return null;

  const handleContextChange = (nextContext: TaskContext) => {
    setContext(nextContext);
    if (!editingTask) {
      setCategory(nextContext === 'INFORMATIKA' ? 'Mengajar' : 'Pemeliharaan');
    }
  };

  const applyTargetPreset = (preset: TargetPreset) => {
    setTargetPreset(preset);
    if (preset === 'ALL_X') {
      setSelectedRombelIds(rombels.filter((r) => r.grade === 'X').map((r) => r.id));
    } else if (preset === 'ALL_XI') {
      setSelectedRombelIds(rombels.filter((r) => r.grade === 'XI').map((r) => r.id));
    } else if (preset === 'ALL_14') {
      setSelectedRombelIds(rombels.map((r) => r.id));
    }
  };

  const toggleManualRombel = (rombelId: string) => {
    setTargetPreset('MANUAL');
    setSelectedRombelIds((prev) =>
      prev.includes(rombelId) ? prev.filter((id) => id !== rombelId) : [...prev, rombelId],
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    setIsSaving(true);
    try {
      const existingProgressMap = new Map<string, RombelProgressItem>();
      if (editingTask?.classProgress) {
        for (const item of editingTask.classProgress) {
          existingProgressMap.set(item.rombelId, item);
        }
      }

      const orderedIds = rombels
        .filter((r) => selectedRombelIds.includes(r.id))
        .map((r) => r.id);

      const classProgress: RombelProgressItem[] | undefined =
        context === 'INFORMATIKA'
          ? orderedIds.map((id) => existingProgressMap.get(id) ?? { rombelId: id, completed: false })
          : undefined;

      await onSave(
        {
          title: title.trim(),
          description: description.trim(),
          context,
          category,
          status,
          isEmergency,
          urgency,
          impact,
          dueAt: fromLocalDateTimeInputValue(dueInput),
          location: location.trim() || undefined,
          blockedReason:
            status === 'BLOCKED'
              ? blockedReason.trim() || 'Menunggu tindak lanjut'
              : undefined,
          targetPreset: context === 'INFORMATIKA' ? targetPreset : undefined,
          classProgress,
        },
        editingTask?.id,
      );
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[94vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2">
            {isEmergency && (
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-600 px-2.5 py-0.5 text-xs font-bold text-white">
                <Flame className="h-3.5 w-3.5" />
                Darurat
              </span>
            )}
            <h2 className="text-lg font-bold text-slate-900">
              {editingTask ? 'Edit Tugas' : 'Tambah Tugas Baru'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
          <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
            {/* Konteks Utama & Mode Darurat */}
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Konteks Utama
                </label>
                <div className="mt-1.5 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleContextChange('INFORMATIKA')}
                    className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold transition ${
                      context === 'INFORMATIKA'
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-800 ring-1 ring-indigo-600'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <BookOpen className="h-4 w-4" />
                    INFORMATIKA
                  </button>
                  <button
                    type="button"
                    onClick={() => handleContextChange('SARPRAS')}
                    className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold transition ${
                      context === 'SARPRAS'
                        ? 'border-teal-600 bg-teal-50 text-teal-800 ring-1 ring-teal-600'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <Wrench className="h-4 w-4" />
                    SARPRAS
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Prioritas Khusus
                </label>
                <button
                  type="button"
                  onClick={() => setIsEmergency((prev) => !prev)}
                  className={`mt-1.5 flex w-full items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-bold transition ${
                    isEmergency
                      ? 'border-rose-600 bg-rose-600 text-white shadow-sm'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-rose-300 hover:text-rose-700'
                  }`}
                >
                  <Flame className="h-4 w-4" />
                  {isEmergency ? 'Darurat Aktif' : 'Mode Darurat'}
                </button>
              </div>
            </div>

            {/* Judul */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                Judul Tugas *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  context === 'INFORMATIKA'
                    ? 'Contoh: Praktikum Pemrograman Python Pertemuan 3'
                    : 'Contoh: Perbaikan Proyektor Lab Komputer 2'
                }
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            {/* Kategori & Status */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Kategori / Sub-Label
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as TaskCategory)}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                >
                  <optgroup label={`Rekomendasi ${context}`}>
                    {suggestedCategories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Kategori Lainnya">
                    {ALL_CATEGORIES.filter(
                      (cat) => !(suggestedCategories as readonly TaskCategory[]).includes(cat),
                    ).map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </optgroup>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Status Tugas
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as TaskStatus)}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                >
                  <option value="ACTIVE">ACTIVE — Siap Dikerjakan</option>
                  <option value="BLOCKED">BLOCKED — Menunggu Tindak Lanjut</option>
                  <option value="DONE">DONE — Selesai</option>
                </select>
              </div>
            </div>

            {status === 'BLOCKED' && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
                <label className="block text-xs font-bold text-amber-900">
                  Alasan Blocked / Kendala
                </label>
                <input
                  type="text"
                  value={blockedReason}
                  onChange={(e) => setBlockedReason(e.target.value)}
                  placeholder="Contoh: Menunggu persetujuan RAB / sparepart datang"
                  className="mt-1.5 w-full rounded-lg border border-amber-300 bg-white px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
                />
              </div>
            )}

            {/* Tenggat & Lokasi */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Tenggat Waktu
                </label>
                <input
                  type="datetime-local"
                  value={dueInput}
                  onChange={(e) => setDueInput(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                />
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {[
                    { label: '+2 Jam', iso: () => hoursFromNowIso(2) },
                    { label: 'Besok 09:00', iso: () => daysFromNowAtHourIso(1, 9, 0) },
                    { label: '+3 Hari', iso: () => daysFromNowAtHourIso(3, 15, 0) },
                    { label: '+1 Minggu', iso: () => daysFromNowAtHourIso(7, 15, 0) },
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setDueInput(toLocalDateTimeInputValue(preset.iso()))}
                      className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 hover:bg-indigo-50 hover:text-indigo-700"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Lokasi / Ruangan (Opsional)
                </label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Contoh: Lab Komputer 1, Ruang Guru"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                />
              </div>
            </div>

            {/* Urgensi & Dampak */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200 p-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Urgensi
                  </span>
                  <span className="text-xs font-semibold text-indigo-700">
                    {urgency}/5 ({SCALE_LABELS[urgency]})
                  </span>
                </div>
                <div className="mt-2 grid grid-cols-5 gap-1.5">
                  {([1, 2, 3, 4, 5] as const).map((val) => (
                    <button
                      key={`u-${val}`}
                      type="button"
                      onClick={() => setUrgency(val)}
                      className={`rounded-lg py-1.5 text-xs font-bold transition ${
                        urgency === val
                          ? 'bg-indigo-600 text-white shadow-sm'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {val}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 p-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Dampak
                  </span>
                  <span className="text-xs font-semibold text-teal-700">
                    {impact}/5 ({SCALE_LABELS[impact]})
                  </span>
                </div>
                <div className="mt-2 grid grid-cols-5 gap-1.5">
                  {([1, 2, 3, 4, 5] as const).map((val) => (
                    <button
                      key={`i-${val}`}
                      type="button"
                      onClick={() => setImpact(val)}
                      className={`rounded-lg py-1.5 text-xs font-bold transition ${
                        impact === val
                          ? 'bg-teal-600 text-white shadow-sm'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {val}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Target Rombel untuk Tugas INFORMATIKA */}
            {context === 'INFORMATIKA' && (
              <div className="rounded-2xl border border-indigo-200 bg-indigo-50/50 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-indigo-800">
                      Target Rombel Informatika ({selectedRombelIds.length}/14 dipilih)
                    </p>
                    <p className="text-[11px] text-slate-600">
                      Pilih cepat atau tentukan manual kelas yang menjadi target tugas ini.
                    </p>
                  </div>
                </div>

                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {[
                    { id: 'ALL_X' as TargetPreset, label: 'Semua Kelas X (12)' },
                    { id: 'ALL_XI' as TargetPreset, label: 'Semua Kelas XI (2)' },
                    { id: 'ALL_14' as TargetPreset, label: 'Semua 14 Kelas' },
                    { id: 'MANUAL' as TargetPreset, label: 'Pilih Manual' },
                  ].map((btn) => (
                    <button
                      key={btn.id}
                      type="button"
                      onClick={() => applyTargetPreset(btn.id)}
                      className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                        targetPreset === btn.id
                          ? 'border-indigo-600 bg-indigo-600 text-white'
                          : 'border-indigo-200 bg-white text-indigo-800 hover:bg-indigo-100'
                      }`}
                    >
                      {btn.label}
                    </button>
                  ))}
                </div>

                <div className="mt-3 grid grid-cols-4 gap-1.5 sm:grid-cols-7">
                  {rombels.map((rombel) => {
                    const active = selectedRombelIds.includes(rombel.id);
                    return (
                      <button
                        key={rombel.id}
                        type="button"
                        onClick={() => toggleManualRombel(rombel.id)}
                        className={`flex items-center justify-center gap-1 rounded-lg border px-2 py-1.5 text-xs font-bold transition ${
                          active
                            ? 'border-indigo-600 bg-white text-indigo-800 ring-1 ring-indigo-500'
                            : 'border-slate-200 bg-slate-100/70 text-slate-400 hover:text-slate-600'
                        }`}
                      >
                        {active && <Check className="h-3 w-3 text-indigo-600" />}
                        {rombel.id}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Deskripsi */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                Catatan / Deskripsi
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Rincian langkah kerja, perangkat yang dibutuhkan, atau bahan ajar..."
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3.5 pb-safe">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-200/70"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSaving || !title.trim()}
              className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-50"
            >
              {isSaving ? 'Menyimpan...' : editingTask ? 'Simpan Perubahan' : 'Buat Tugas'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
