import React, { useMemo, useState } from 'react';
import {
  CheckCheck,
  Download,
  FileSpreadsheet,
  RotateCcw,
  Search,
  Users,
} from 'lucide-react';
import {
  ActivityGradeSession,
  AttendanceSession,
  AttendanceStatus,
  Student,
} from '../../types/school';
import { Rombel } from '../../types/task';
import { getTodayLocalDateString } from '../../utils/dateUtils';
import { exportRombelRecapExcel } from '../../utils/excelUtils';

interface AttendancePanelProps {
  rombels: Rombel[];
  students: Student[];
  attendanceSessions: AttendanceSession[];
  gradeSessions: ActivityGradeSession[];
  onSetStudentAttendance: (
    rombelId: string,
    date: string,
    studentId: string,
    status: AttendanceStatus,
  ) => Promise<void>;
  onClearStudentAttendance: (
    rombelId: string,
    date: string,
    studentId: string,
  ) => Promise<void>;
  onRequestResetSession: (rombelId: string, date: string) => void;
  onSetStudentNote: (
    rombelId: string,
    date: string,
    studentId: string,
    note: string,
  ) => Promise<void>;
  onMarkAllPresent: (
    rombelId: string,
    date: string,
    studentIds: string[],
  ) => Promise<void>;
  onSaveSessionNotes: (rombelId: string, date: string, notes: string) => Promise<void>;
  onOpenImportExcel: (defaultRombelId?: string) => void;
}

const STATUS_OPTIONS: Array<{
  id: AttendanceStatus;
  label: string;
  activeClass: string;
}> = [
  { id: 'H', label: 'Hadir', activeClass: 'bg-emerald-600 text-white border-emerald-600' },
  { id: 'S', label: 'Sakit', activeClass: 'bg-sky-600 text-white border-sky-600' },
  { id: 'I', label: 'Izin', activeClass: 'bg-amber-500 text-white border-amber-500' },
  { id: 'A', label: 'Alpa', activeClass: 'bg-rose-600 text-white border-rose-600' },
];

export const AttendancePanel: React.FC<AttendancePanelProps> = ({
  rombels,
  students,
  attendanceSessions,
  gradeSessions,
  onSetStudentAttendance,
  onClearStudentAttendance,
  onRequestResetSession,
  onSetStudentNote,
  onMarkAllPresent,
  onSaveSessionNotes,
  onOpenImportExcel,
}) => {
  const [selectedRombel, setSelectedRombel] = useState<string>('X-1');
  const [selectedDate, setSelectedDate] = useState<string>(() =>
    getTodayLocalDateString(),
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [sessionNoteDraft, setSessionNoteDraft] = useState<string | null>(null);

  const rombelStudents = useMemo(
    () =>
      students
        .filter((s) => s.rombelId === selectedRombel)
        .sort((a, b) => a.name.localeCompare(b.name, 'id')),
    [students, selectedRombel],
  );

  const currentSession = useMemo(
    () =>
      attendanceSessions.find(
        (s) => s.rombelId === selectedRombel && s.date === selectedDate,
      ) ?? null,
    [attendanceSessions, selectedRombel, selectedDate],
  );

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return rombelStudents;
    return rombelStudents.filter(
      (s) => s.name.toLowerCase().includes(q) || s.nis.toLowerCase().includes(q),
    );
  }, [rombelStudents, searchQuery]);

  const summary = useMemo(() => {
    let h = 0;
    let s = 0;
    let i = 0;
    let a = 0;
    let unmarked = 0;

    for (const stu of rombelStudents) {
      const st = currentSession?.records[stu.id]?.status;
      if (st === 'H') h += 1;
      else if (st === 'S') s += 1;
      else if (st === 'I') i += 1;
      else if (st === 'A') a += 1;
      else unmarked += 1;
    }
    const pct =
      rombelStudents.length > 0 ? Math.round((h / rombelStudents.length) * 100) : 0;

    return { total: rombelStudents.length, h, s, i, a, unmarked, pct };
  }, [rombelStudents, currentSession]);

  const selectedRombelInfo = rombels.find((r) => r.id === selectedRombel);
  const displayedSessionNote =
    sessionNoteDraft !== null ? sessionNoteDraft : currentSession?.notes ?? '';

  return (
    <div className="space-y-4">
      {/* Kontrol Rombel & Tanggal */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-soft">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="grid flex-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                Pilih Rombel
              </label>
              <select
                value={selectedRombel}
                onChange={(e) => {
                  setSelectedRombel(e.target.value);
                  setSessionNoteDraft(null);
                }}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-800 focus:border-indigo-500 focus:outline-none"
              >
                {rombels.map((r) => {
                  const count = students.filter((s) => s.rombelId === r.id).length;
                  return (
                    <option key={r.id} value={r.id}>
                      {r.id} ({count} siswa){r.scheduleHint ? ` — ${r.scheduleHint}` : ''}
                    </option>
                  );
                })}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                Tanggal Pertemuan
              </label>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => {
                  setSelectedDate(e.target.value);
                  setSessionNoteDraft(null);
                }}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-800 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={rombelStudents.length === 0}
              onClick={() => {
                void onMarkAllPresent(
                  selectedRombel,
                  selectedDate,
                  rombelStudents.map((s) => s.id),
                );
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-40"
            >
              <CheckCheck className="h-4 w-4" />
              Hadir Semua
            </button>
            {Object.keys(currentSession?.records ?? {}).length > 0 && (
              <button
                type="button"
                onClick={() => onRequestResetSession(selectedRombel, selectedDate)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Sesi
              </button>
            )}
            <button
              type="button"
              onClick={() => onOpenImportExcel(selectedRombel)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-100"
            >
              <FileSpreadsheet className="h-4 w-4" />
              Import Excel
            </button>
            <button
              type="button"
              disabled={rombelStudents.length === 0}
              onClick={() =>
                exportRombelRecapExcel({
                  rombelLabel: selectedRombel,
                  students: rombelStudents,
                  attendanceSessions,
                  gradeSessions,
                })
              }
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              <Download className="h-3.5 w-3.5" />
              Rekap .xlsx
            </button>
          </div>
        </div>

        {selectedRombelInfo?.scheduleHint && (
          <p className="mt-2 text-xs text-slate-500">
            Jadwal kelas {selectedRombel}: <strong>{selectedRombelInfo.scheduleHint}</strong>
          </p>
        )}
      </div>

      {/* Ringkasan Kehadiran */}
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
        <div className="rounded-xl border border-slate-200 bg-white p-3 text-center">
          <p className="text-[11px] font-semibold text-slate-500">Total</p>
          <p className="mt-0.5 text-lg font-extrabold tabular-nums text-slate-900">
            {summary.total}
          </p>
        </div>
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-center">
          <p className="text-[11px] font-semibold text-emerald-700">Hadir</p>
          <p className="mt-0.5 text-lg font-extrabold tabular-nums text-emerald-800">
            {summary.h}
          </p>
        </div>
        <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-3 text-center">
          <p className="text-[11px] font-semibold text-sky-700">Sakit</p>
          <p className="mt-0.5 text-lg font-extrabold tabular-nums text-sky-800">
            {summary.s}
          </p>
        </div>
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-center">
          <p className="text-[11px] font-semibold text-amber-700">Izin</p>
          <p className="mt-0.5 text-lg font-extrabold tabular-nums text-amber-800">
            {summary.i}
          </p>
        </div>
        <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-3 text-center">
          <p className="text-[11px] font-semibold text-rose-700">Alpa</p>
          <p className="mt-0.5 text-lg font-extrabold tabular-nums text-rose-800">
            {summary.a}
          </p>
        </div>
        <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-3 text-center">
          <p className="text-[11px] font-semibold text-indigo-700">Kehadiran</p>
          <p className="mt-0.5 text-lg font-extrabold tabular-nums text-indigo-800">
            {summary.pct}%
          </p>
        </div>
      </div>

      {/* Daftar Absensi Siswa */}
      {rombelStudents.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center">
          <Users className="mx-auto h-8 w-8 text-slate-400" />
          <h3 className="mt-2 text-sm font-bold text-slate-800">
            Belum ada siswa di kelas {selectedRombel}
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            Impor daftar siswa dari file Excel atau tambahkan manual di menu Data Siswa.
          </p>
          <button
            type="button"
            onClick={() => onOpenImportExcel(selectedRombel)}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
          >
            <FileSpreadsheet className="h-4 w-4" />
            Import Siswa dari Excel
          </button>
        </div>
      ) : (
        <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-soft">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
            <span>Ketuk ulang status yang aktif (atau ikon reset) jika salah klik.</span>
            {summary.unmarked > 0 && (
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-semibold text-slate-700 tabular-nums">
                Belum diabsen: {summary.unmarked} siswa
              </span>
            )}
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Cari siswa di ${selectedRombel}...`}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="divide-y divide-slate-100">
            {filteredStudents.map((stu, idx) => {
              const rec = currentSession?.records[stu.id];
              const currentStatus = rec?.status;

              return (
                <div
                  key={stu.id}
                  className="flex flex-col gap-2.5 py-3 first:pt-1 last:pb-1 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="w-6 shrink-0 text-xs font-bold tabular-nums text-slate-400">
                        {idx + 1}.
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-slate-900">
                          {stu.name}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          NIS: {stu.nis} {stu.gender ? `• ${stu.gender}` : ''}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <div className="grid grid-cols-4 gap-1.5">
                      {STATUS_OPTIONS.map((opt) => {
                        const active = currentStatus === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              if (active) {
                                void onClearStudentAttendance(
                                  selectedRombel,
                                  selectedDate,
                                  stu.id,
                                );
                              } else {
                                void onSetStudentAttendance(
                                  selectedRombel,
                                  selectedDate,
                                  stu.id,
                                  opt.id,
                                );
                              }
                            }}
                            title={active ? `Batalkan status ${opt.label}` : opt.label}
                            className={`flex min-h-[42px] flex-col items-center justify-center rounded-xl border px-2 py-1.5 text-xs font-bold transition active:scale-[0.97] sm:min-h-[36px] sm:flex-row sm:gap-1 sm:px-3 ${
                              active
                                ? opt.activeClass
                                : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                            }`}
                          >
                            <span>{opt.id}</span>
                            <span className="text-[10px] font-medium opacity-85 sm:hidden">
                              {opt.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <input
                        key={`${selectedRombel}-${selectedDate}-${stu.id}-${rec?.note ?? ''}`}
                        type="text"
                        defaultValue={rec?.note ?? ''}
                        onBlur={(e) => {
                          const val = e.target.value;
                          if (val !== (rec?.note ?? '')) {
                            void onSetStudentNote(selectedRombel, selectedDate, stu.id, val);
                          }
                        }}
                        placeholder="Ket. (opsional)"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-base focus:border-indigo-500 focus:bg-white focus:outline-none sm:w-40 sm:py-1.5 sm:text-xs"
                      />
                      {currentStatus && (
                        <button
                          type="button"
                          onClick={() => {
                            void onClearStudentAttendance(
                              selectedRombel,
                              selectedDate,
                              stu.id,
                            );
                          }}
                          title="Reset status siswa ini"
                          aria-label={`Reset status ${stu.name}`}
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 sm:h-8 sm:w-8"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Catatan Sesi */}
          <div className="border-t border-slate-100 pt-3">
            <label className="block text-xs font-bold text-slate-600">
              Catatan Umum Pertemuan ({selectedRombel} — {selectedDate})
            </label>
            <div className="mt-1.5 flex gap-2">
              <input
                type="text"
                value={displayedSessionNote}
                onChange={(e) => setSessionNoteDraft(e.target.value)}
                placeholder="Contoh: 2 siswa mengikuti lomba LKS, lab berjalan lancar"
                className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  void onSaveSessionNotes(
                    selectedRombel,
                    selectedDate,
                    displayedSessionNote,
                  );
                  setSessionNoteDraft(null);
                }}
                className="rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
              >
                Simpan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
