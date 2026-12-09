import React, { useMemo, useState } from 'react';
import {
  Award,
  BarChart3,
  Download,
  FileSpreadsheet,
  Plus,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  ActivityGradeSession,
  AttendanceSession,
  Student,
} from '../../types/school';
import { Rombel } from '../../types/task';
import { getTodayLocalDateString } from '../../utils/dateUtils';
import { exportRombelRecapExcel } from '../../utils/excelUtils';

interface ActivityGradesPanelProps {
  rombels: Rombel[];
  students: Student[];
  attendanceSessions: AttendanceSession[];
  gradeSessions: ActivityGradeSession[];
  onCreateSession: (input: {
    rombelId: string;
    date: string;
    title: string;
  }) => Promise<string>;
  onSetStudentGrade: (
    sessionId: string,
    studentId: string,
    score: number,
    note?: string,
  ) => Promise<void>;
  onBulkSetGrades: (
    sessionId: string,
    studentIds: string[],
    score: number,
  ) => Promise<void>;
  onRequestDeleteSession: (session: ActivityGradeSession) => void;
  onOpenImportExcel: (defaultRombelId?: string) => void;
}

const QUICK_SCORES = [75, 80, 85, 90, 95];

export const ActivityGradesPanel: React.FC<ActivityGradesPanelProps> = ({
  rombels,
  students,
  attendanceSessions,
  gradeSessions,
  onCreateSession,
  onSetStudentGrade,
  onBulkSetGrades,
  onRequestDeleteSession,
  onOpenImportExcel,
}) => {
  const [selectedRombel, setSelectedRombel] = useState<string>('X-1');
  const [subTab, setSubTab] = useState<'input' | 'recap'>('input');
  const [selectedSessionId, setSelectedSessionId] = useState<string>('');
  const [showNewSession, setShowNewSession] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDate, setNewDate] = useState(() => getTodayLocalDateString());
  const [scoreDrafts, setScoreDrafts] = useState<Record<string, string>>({});

  const rombelStudents = useMemo(
    () =>
      students
        .filter((s) => s.rombelId === selectedRombel)
        .sort((a, b) => a.name.localeCompare(b.name, 'id')),
    [students, selectedRombel],
  );

  const rombelSessions = useMemo(
    () =>
      gradeSessions
        .filter((g) => g.rombelId === selectedRombel)
        .sort((a, b) =>
          a.date === b.date
            ? b.updatedAt.localeCompare(a.updatedAt)
            : b.date.localeCompare(a.date),
        ),
    [gradeSessions, selectedRombel],
  );

  const activeSession = useMemo(() => {
    if (rombelSessions.length === 0) return null;
    return (
      rombelSessions.find((s) => s.id === selectedSessionId) ?? rombelSessions[0]
    );
  }, [rombelSessions, selectedSessionId]);

  const recapRows = useMemo(() => {
    return rombelStudents.map((stu) => {
      let hadir = 0;
      let totalAtt = 0;
      for (const att of attendanceSessions) {
        if (att.rombelId !== selectedRombel) continue;
        const rec = att.records[stu.id];
        if (!rec) continue;
        totalAtt += 1;
        if (rec.status === 'H') hadir += 1;
      }

      const scores: number[] = [];
      for (const sess of rombelSessions) {
        const entry = sess.scores[stu.id];
        if (entry) scores.push(entry.score);
      }

      const avgScore =
        scores.length > 0
          ? Math.round(
              (scores.reduce((acc, v) => acc + v, 0) / scores.length) * 10,
            ) / 10
          : null;

      return {
        student: stu,
        hadir,
        totalAtt,
        attPct: totalAtt > 0 ? Math.round((hadir / totalAtt) * 100) : 0,
        gradedCount: scores.length,
        avgScore,
      };
    });
  }, [rombelStudents, attendanceSessions, rombelSessions, selectedRombel]);

  const handleCreateSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const id = await onCreateSession({
      rombelId: selectedRombel,
      date: newDate,
      title: newTitle.trim(),
    });
    setSelectedSessionId(id);
    setNewTitle('');
    setShowNewSession(false);
  };

  return (
    <div className="space-y-4">
      {/* Header Kontrol */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-soft">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex-1 sm:max-w-xs">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
              Pilih Rombel
            </label>
            <select
              value={selectedRombel}
              onChange={(e) => {
                setSelectedRombel(e.target.value);
                setSelectedSessionId('');
              }}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-800 focus:border-indigo-500 focus:outline-none"
            >
              {rombels.map((r) => {
                const count = students.filter((s) => s.rombelId === r.id).length;
                return (
                  <option key={r.id} value={r.id}>
                    {r.id} ({count} siswa)
                  </option>
                );
              })}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSubTab('input')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                subTab === 'input'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <Award className="h-4 w-4" />
              Input Nilai Keaktifan
            </button>
            <button
              type="button"
              onClick={() => setSubTab('recap')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                subTab === 'recap'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <BarChart3 className="h-4 w-4" />
              Rekap Nilai & Hadir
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
              Export .xlsx
            </button>
          </div>
        </div>
      </div>

      {rombelStudents.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center">
          <Users className="mx-auto h-8 w-8 text-slate-400" />
          <h3 className="mt-2 text-sm font-bold text-slate-800">
            Belum ada siswa di kelas {selectedRombel}
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            Impor daftar siswa dari Excel terlebih dahulu agar bisa memberi nilai keaktifan.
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
      ) : subTab === 'input' ? (
        <div className="space-y-4">
          {/* Pemilih Sesi Penilaian */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-soft">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-1 flex-wrap items-center gap-2">
                <select
                  value={activeSession?.id ?? ''}
                  onChange={(e) => setSelectedSessionId(e.target.value)}
                  className="min-w-[220px] flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-800 focus:border-indigo-500 focus:outline-none"
                >
                  {rombelSessions.length === 0 ? (
                    <option value="">Belum ada sesi penilaian keaktifan</option>
                  ) : (
                    rombelSessions.map((sess) => (
                      <option key={sess.id} value={sess.id}>
                        {sess.title} ({sess.date})
                      </option>
                    ))
                  )}
                </select>
                {activeSession && (
                  <button
                    type="button"
                    onClick={() => onRequestDeleteSession(activeSession)}
                    className="rounded-xl border border-rose-200 p-2 text-rose-600 hover:bg-rose-50"
                    title="Hapus sesi penilaian ini"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setShowNewSession((prev) => !prev)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-indigo-700"
              >
                <Plus className="h-4 w-4" />
                Sesi Penilaian Baru
              </button>
            </div>

            {showNewSession && (
              <form
                onSubmit={(e) => {
                  void handleCreateSession(e);
                }}
                className="mt-3 rounded-xl border border-indigo-200 bg-indigo-50/50 p-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-indigo-900">
                    Buat Sesi Penilaian Keaktifan ({selectedRombel})
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowNewSession(false)}
                    className="rounded p-1 text-slate-400 hover:bg-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="mt-2 grid gap-2 sm:grid-cols-3">
                  <input
                    type="text"
                    required
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="Contoh: Diskusi & Praktik Python"
                    className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm sm:col-span-2"
                  />
                  <div className="flex gap-2">
                    <input
                      type="date"
                      value={newDate}
                      onChange={(e) => setNewDate(e.target.value)}
                      className="flex-1 rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs"
                    />
                    <button
                      type="submit"
                      className="rounded-xl bg-indigo-600 px-3 py-2 text-xs font-bold text-white hover:bg-indigo-700"
                    >
                      Buat
                    </button>
                  </div>
                </div>
              </form>
            )}

            {activeSession && (
              <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3">
                <span className="mr-1 text-xs font-semibold text-slate-600">
                  Isi Massal Kelas {selectedRombel}:
                </span>
                {[80, 85, 90].map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => {
                      void onBulkSetGrades(
                        activeSession.id,
                        rombelStudents.map((s) => s.id),
                        val,
                      );
                    }}
                    className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-700 hover:bg-indigo-100"
                  >
                    Semua {val}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Daftar Input Nilai Siswa */}
          {activeSession && (
            <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white p-4 shadow-soft">
              {rombelStudents.map((stu, idx) => {
                const entry = activeSession.scores[stu.id];
                const score = entry?.score;

                return (
                  <div
                    key={stu.id}
                    className="flex flex-col gap-2.5 py-3 first:pt-1 last:pb-1 lg:flex-row lg:items-center lg:justify-between"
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
                          <p className="text-[11px] text-slate-500">NIS: {stu.nis}</p>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {/* Preset cepat */}
                      <div className="flex flex-wrap items-center gap-1.5">
                        {QUICK_SCORES.map((val) => (
                          <button
                            key={val}
                            type="button"
                            onClick={() => {
                              void onSetStudentGrade(activeSession.id, stu.id, val);
                            }}
                            className={`min-h-[38px] rounded-xl border px-2.5 py-1.5 text-xs font-bold tabular-nums transition active:scale-[0.97] sm:min-h-0 sm:rounded-lg sm:px-2 sm:py-1 ${
                              score === val
                                ? 'border-indigo-600 bg-indigo-600 text-white'
                                : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-indigo-50 hover:text-indigo-700'
                            }`}
                          >
                            {val}
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={() => {
                            void onSetStudentGrade(
                              activeSession.id,
                              stu.id,
                              Math.min(100, (score ?? 75) + 5),
                            );
                          }}
                          className="min-h-[38px] rounded-xl border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-100 sm:min-h-0 sm:rounded-lg sm:px-2 sm:py-1"
                          title="Tambah +5 poin"
                        >
                          +5
                        </button>
                      </div>

                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={
                          scoreDrafts[`${activeSession.id}:${stu.id}`] ??
                          (score !== undefined ? String(score) : '')
                        }
                        onChange={(e) => {
                          const raw = e.target.value;
                          const key = `${activeSession.id}:${stu.id}`;
                          setScoreDrafts((prev) => ({ ...prev, [key]: raw }));
                          if (raw === '') return;
                          const num = Number(raw);
                          if (!Number.isNaN(num)) {
                            void onSetStudentGrade(activeSession.id, stu.id, num);
                          }
                        }}
                        onBlur={() => {
                          const key = `${activeSession.id}:${stu.id}`;
                          setScoreDrafts((prev) => {
                            if (!(key in prev)) return prev;
                            const next = { ...prev };
                            delete next[key];
                            return next;
                          });
                        }}
                        placeholder="0-100"
                        className="w-24 rounded-xl border border-slate-300 px-2.5 py-2 text-center text-base font-bold tabular-nums text-slate-900 focus:border-indigo-500 focus:outline-none sm:w-20 sm:py-1.5 sm:text-sm"
                      />

                      <input
                        key={`${activeSession.id}-${stu.id}-${entry?.note ?? ''}`}
                        type="text"
                        defaultValue={entry?.note ?? ''}
                        onBlur={(e) => {
                          const val = e.target.value;
                          if (val !== (entry?.note ?? '')) {
                            void onSetStudentGrade(
                              activeSession.id,
                              stu.id,
                              score ?? 80,
                              val,
                            );
                          }
                        }}
                        placeholder="Catatan keaktifan"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-base focus:border-indigo-500 focus:bg-white focus:outline-none sm:w-40 sm:py-1.5 sm:text-xs"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* Rekap Nilai Rata-Rata & Kehadiran */
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-soft">
          {/* Tampilan Kartu Mobile (bebas scroll samping) */}
          <div className="divide-y divide-slate-100 sm:hidden">
            {recapRows.map((row, idx) => (
              <div key={row.student.id} className="flex items-center justify-between gap-3 p-3.5">
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-slate-900">
                    {idx + 1}. {row.student.name}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                    <span>NIS: {row.student.nis}</span>
                    <span>•</span>
                    <span>
                      Hadir:{' '}
                      <strong className="text-emerald-700">
                        {row.totalAtt > 0 ? `${row.hadir}/${row.totalAtt} (${row.attPct}%)` : '-'}
                      </strong>
                    </span>
                    <span>•</span>
                    <span>
                      Sesi: {row.gradedCount}/{rombelSessions.length}
                    </span>
                  </div>
                </div>
                <div className="shrink-0">
                  {row.avgScore !== null ? (
                    <span
                      className={`inline-flex rounded-xl px-3 py-1.5 text-sm font-extrabold tabular-nums ${
                        row.avgScore >= 85
                          ? 'bg-emerald-100 text-emerald-800'
                          : row.avgScore >= 75
                            ? 'bg-indigo-100 text-indigo-800'
                            : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {row.avgScore}
                    </span>
                  ) : (
                    <span className="rounded-lg bg-slate-100 px-2 py-1 text-[11px] text-slate-500">
                      -
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Tampilan Tabel Desktop */}
          <div className="hidden overflow-x-auto sm:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">No</th>
                  <th className="px-4 py-3">Nama Siswa</th>
                  <th className="px-4 py-3 text-center">Kehadiran</th>
                  <th className="px-4 py-3 text-center">Sesi Dinilai</th>
                  <th className="px-4 py-3 text-right">Rata-Rata Keaktifan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recapRows.map((row, idx) => (
                  <tr key={row.student.id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-2.5 text-xs font-bold tabular-nums text-slate-400">
                      {idx + 1}
                    </td>
                    <td className="px-4 py-2.5">
                      <p className="font-semibold text-slate-900">{row.student.name}</p>
                      <p className="text-[11px] text-slate-500">NIS: {row.student.nis}</p>
                    </td>
                    <td className="px-4 py-2.5 text-center text-xs tabular-nums">
                      {row.totalAtt > 0 ? (
                        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-semibold text-emerald-700">
                          {row.hadir}/{row.totalAtt} ({row.attPct}%)
                        </span>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-center text-xs font-semibold tabular-nums text-slate-600">
                      {row.gradedCount}/{rombelSessions.length}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      {row.avgScore !== null ? (
                        <span
                          className={`inline-flex rounded-xl px-2.5 py-1 text-xs font-extrabold tabular-nums ${
                            row.avgScore >= 85
                              ? 'bg-emerald-100 text-emerald-800'
                              : row.avgScore >= 75
                                ? 'bg-indigo-100 text-indigo-800'
                                : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {row.avgScore}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">Belum dinilai</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
