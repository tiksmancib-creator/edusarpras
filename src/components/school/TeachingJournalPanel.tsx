import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Pencil,
  Plus,
  Search,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  AttendanceSession,
  JournalOutcomeStatus,
  Student,
  TeachingJournal,
} from '../../types/school';
import { Rombel } from '../../types/task';
import { JournalDraft } from '../../hooks/useSchoolData';
import { getTodayLocalDateString } from '../../utils/dateUtils';

interface TeachingJournalPanelProps {
  rombels: Rombel[];
  students: Student[];
  attendanceSessions: AttendanceSession[];
  journals: TeachingJournal[];
  onCreateJournal: (draft: JournalDraft) => Promise<string>;
  onUpdateJournal: (id: string, patch: Partial<JournalDraft>) => Promise<void>;
  onRequestDeleteJournal: (journal: TeachingJournal) => void;
}

const OUTCOME_BADGES: Record<
  JournalOutcomeStatus,
  { label: string; className: string }
> = {
  TERCAPAI: {
    label: 'Materi Tercapai',
    className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  SEBAGIAN: {
    label: 'Tercapai Sebagian',
    className: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  TERTUNDA: {
    label: 'Tertunda',
    className: 'bg-rose-50 text-rose-700 border-rose-200',
  },
};

export const TeachingJournalPanel: React.FC<TeachingJournalPanelProps> = ({
  rombels,
  students,
  attendanceSessions,
  journals,
  onCreateJournal,
  onUpdateJournal,
  onRequestDeleteJournal,
}) => {
  const [filterRombel, setFilterRombel] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingJournal, setEditingJournal] = useState<TeachingJournal | null>(null);

  const [rombelId, setRombelId] = useState('X-1');
  const [date, setDate] = useState(() => getTodayLocalDateString());
  const [period, setPeriod] = useState('');
  const [meetingNumber, setMeetingNumber] = useState<string>('1');
  const [topic, setTopic] = useState('');
  const [activities, setActivities] = useState('');
  const [outcomeStatus, setOutcomeStatus] =
    useState<JournalOutcomeStatus>('TERCAPAI');
  const [reflection, setReflection] = useState('');

  const filteredJournals = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return journals
      .filter((j) => {
        if (filterRombel !== 'ALL' && j.rombelId !== filterRombel) return false;
        if (!q) return true;
        return (
          j.topic.toLowerCase().includes(q) ||
          j.activities.toLowerCase().includes(q) ||
          j.rombelId.toLowerCase().includes(q) ||
          (j.reflection && j.reflection.toLowerCase().includes(q))
        );
      })
      .sort((a, b) =>
        a.date === b.date
          ? b.updatedAt.localeCompare(a.updatedAt)
          : b.date.localeCompare(a.date),
      );
  }, [journals, filterRombel, searchQuery]);

  const matchedAttendance = useMemo(() => {
    const rombelStudents = students.filter((s) => s.rombelId === rombelId);
    const session = attendanceSessions.find(
      (a) => a.rombelId === rombelId && a.date === date,
    );
    const presentCount = session
      ? Object.values(session.records).filter((r) => r.status === 'H').length
      : undefined;
    return {
      totalStudents: rombelStudents.length,
      presentCount,
      hasSession: Boolean(session),
    };
  }, [students, attendanceSessions, rombelId, date]);

  const openNewForm = () => {
    const defaultRombel = filterRombel !== 'ALL' ? filterRombel : 'X-1';
    const info = rombels.find((r) => r.id === defaultRombel);
    setEditingJournal(null);
    setRombelId(defaultRombel);
    setDate(getTodayLocalDateString());
    setPeriod(info?.scheduleHint ?? '');
    setMeetingNumber(
      String(journals.filter((j) => j.rombelId === defaultRombel).length + 1),
    );
    setTopic('');
    setActivities('');
    setOutcomeStatus('TERCAPAI');
    setReflection('');
    setFormOpen(true);
  };

  const openEditForm = (journal: TeachingJournal) => {
    setEditingJournal(journal);
    setRombelId(journal.rombelId);
    setDate(journal.date);
    setPeriod(journal.period ?? '');
    setMeetingNumber(journal.meetingNumber ? String(journal.meetingNumber) : '');
    setTopic(journal.topic);
    setActivities(journal.activities);
    setOutcomeStatus(journal.outcomeStatus);
    setReflection(journal.reflection ?? '');
    setFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) return;

    const draft: JournalDraft = {
      rombelId,
      date,
      period: period.trim() || undefined,
      meetingNumber: meetingNumber ? Number(meetingNumber) : undefined,
      topic: topic.trim(),
      activities: activities.trim(),
      outcomeStatus,
      reflection: reflection.trim() || undefined,
      presentCount: matchedAttendance.presentCount,
      totalStudents: matchedAttendance.totalStudents || undefined,
    };

    if (editingJournal) {
      await onUpdateJournal(editingJournal.id, draft);
    } else {
      await onCreateJournal(draft);
    }
    setFormOpen(false);
    setEditingJournal(null);
  };

  return (
    <div className="space-y-4">
      {/* Header & Filter */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-soft">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Jurnal Agenda Mengajar Informatika ({journals.length} catatan)
            </h3>
            <p className="text-xs text-slate-500">
              Catat materi, pertemuan ke-, aktivitas lab, dan ketercapaian tiap rombel.
            </p>
          </div>
          <button
            type="button"
            onClick={openNewForm}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Catat Agenda Mengajar
          </button>
        </div>

        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari materi, kegiatan, atau catatan lab..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none"
            />
          </div>
          <select
            value={filterRombel}
            onChange={(e) => setFilterRombel(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-700 focus:border-indigo-500 focus:bg-white focus:outline-none sm:w-48"
          >
            <option value="ALL">Semua 14 Rombel</option>
            {rombels.map((r) => (
              <option key={r.id} value={r.id}>
                Kelas {r.id}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Form Tambah / Edit Jurnal */}
      {formOpen && (
        <form
          onSubmit={(e) => {
            void handleSubmit(e);
          }}
          className="space-y-3 rounded-2xl border border-indigo-200 bg-white p-4 shadow-soft"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
            <h4 className="text-sm font-bold text-indigo-900">
              {editingJournal ? 'Edit Jurnal Mengajar' : 'Agenda Mengajar Baru'}
            </h4>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-4">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Rombel
              </label>
              <select
                value={rombelId}
                onChange={(e) => {
                  const nextId = e.target.value;
                  setRombelId(nextId);
                  if (!editingJournal) {
                    const info = rombels.find((r) => r.id === nextId);
                    if (info?.scheduleHint) setPeriod(info.scheduleHint);
                  }
                }}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold"
              >
                {rombels.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.id}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Tanggal
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Pertemuan Ke-
              </label>
              <input
                type="number"
                min={1}
                value={meetingNumber}
                onChange={(e) => setMeetingNumber(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Jam / Jadwal Lab
              </label>
              <input
                type="text"
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
                placeholder="Jam 1-2 • Lab 1"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          {/* Info otomatis dari absensi */}
          <div className="flex flex-wrap items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-600">
            <Users className="h-3.5 w-3.5 text-indigo-600" />
            {matchedAttendance.hasSession ? (
              <span>
                Data absensi {rombelId} ({date}) terdeteksi:{' '}
                <strong className="text-emerald-700">
                  {matchedAttendance.presentCount}/{matchedAttendance.totalStudents} siswa hadir
                </strong>
              </span>
            ) : (
              <span>
                Belum ada sesi absensi untuk {rombelId} pada tanggal {date} (total{' '}
                {matchedAttendance.totalStudents} siswa terdaftar).
              </span>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Materi / Topik Pembelajaran *
              </label>
              <input
                type="text"
                required
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Contoh: Struktur Kontrol Perulangan For & While"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Ketercapaian
              </label>
              <select
                value={outcomeStatus}
                onChange={(e) =>
                  setOutcomeStatus(e.target.value as JournalOutcomeStatus)
                }
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold"
              >
                <option value="TERCAPAI">Materi Tercapai</option>
                <option value="SEBAGIAN">Tercapai Sebagian</option>
                <option value="TERTUNDA">Tertunda</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Kegiatan Pembelajaran & Praktikum
            </label>
            <textarea
              rows={2}
              value={activities}
              onChange={(e) => setActivities(e.target.value)}
              placeholder="Contoh: Penjelasan konsep, latihan live coding, dan diskusi kelompok..."
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Refleksi / Kendala Kelas & Lab (Opsional)
            </label>
            <input
              type="text"
              value={reflection}
              onChange={(e) => setReflection(e.target.value)}
              placeholder="Contoh: PC nomor 12 perlu instal ulang Python"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-indigo-700"
            >
              {editingJournal ? 'Simpan Perubahan' : 'Simpan Jurnal'}
            </button>
          </div>
        </form>
      )}

      {/* Daftar Jurnal */}
      {filteredJournals.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center">
          <BookOpen className="mx-auto h-8 w-8 text-slate-400" />
          <p className="mt-2 text-sm font-bold text-slate-800">
            Belum ada catatan jurnal mengajar
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Klik <strong>Catat Agenda Mengajar</strong> untuk mendokumentasikan kegiatan
            mengajar Anda.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredJournals.map((j) => {
            const badge = OUTCOME_BADGES[j.outcomeStatus];
            return (
              <article
                key={j.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-soft"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-lg bg-indigo-600 px-2.5 py-0.5 text-xs font-bold text-white">
                      {j.rombelId}
                    </span>
                    {j.meetingNumber && (
                      <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                        Pertemuan ke-{j.meetingNumber}
                      </span>
                    )}
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badge.className}`}
                    >
                      <CheckCircle2 className="h-3 w-3" />
                      {badge.label}
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditForm(j)}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600"
                      title="Edit jurnal"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onRequestDeleteJournal(j)}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                      title="Hapus jurnal"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <h4 className="mt-2 text-base font-bold text-slate-900">{j.topic}</h4>
                {j.activities && (
                  <p className="mt-1 whitespace-pre-line text-sm text-slate-600">
                    {j.activities}
                  </p>
                )}
                {j.reflection && (
                  <p className="mt-2 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-900">
                    <strong>Catatan / Tindak Lanjut:</strong> {j.reflection}
                  </p>
                )}

                <div className="mt-3 flex flex-wrap items-center gap-4 border-t border-slate-100 pt-2.5 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                    <Calendar className="h-3.5 w-3.5 text-indigo-500" />
                    {j.date}
                  </span>
                  {j.period && (
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-slate-400" />
                      {j.period}
                    </span>
                  )}
                  {typeof j.presentCount === 'number' && (
                    <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                      <Users className="h-3.5 w-3.5" />
                      Hadir {j.presentCount}/{j.totalStudents ?? j.presentCount} siswa
                    </span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
