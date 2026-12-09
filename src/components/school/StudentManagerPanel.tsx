import React, { useMemo, useState } from 'react';
import {
  Download,
  FileSpreadsheet,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { Student } from '../../types/school';
import { Rombel } from '../../types/task';
import { downloadStudentTemplateExcel } from '../../utils/excelUtils';

interface StudentManagerPanelProps {
  rombels: Rombel[];
  students: Student[];
  onOpenImportExcel: (defaultRombelId?: string) => void;
  onAddStudent: (input: {
    rombelId: string;
    nis: string;
    name: string;
    gender?: 'L' | 'P';
  }) => Promise<string>;
  onUpdateStudent: (
    id: string,
    patch: Partial<Pick<Student, 'rombelId' | 'nis' | 'name' | 'gender'>>,
  ) => Promise<void>;
  onRequestDeleteStudent: (student: Student) => void;
}

export const StudentManagerPanel: React.FC<StudentManagerPanelProps> = ({
  rombels,
  students,
  onOpenImportExcel,
  onAddStudent,
  onUpdateStudent,
  onRequestDeleteStudent,
}) => {
  const [selectedRombel, setSelectedRombel] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);

  const [newRombelId, setNewRombelId] = useState('X-1');
  const [newNis, setNewNis] = useState('');
  const [newName, setNewName] = useState('');
  const [newGender, setNewGender] = useState<'L' | 'P' | ''>('L');

  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [editName, setEditName] = useState('');
  const [editNis, setEditNis] = useState('');
  const [editRombelId, setEditRombelId] = useState('X-1');
  const [editGender, setEditGender] = useState<'L' | 'P' | ''>('');

  const countByRombel = useMemo(() => {
    const map: Record<string, number> = {};
    for (const s of students) {
      map[s.rombelId] = (map[s.rombelId] ?? 0) + 1;
    }
    return map;
  }, [students]);

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return students
      .filter((s) => {
        if (selectedRombel !== 'ALL' && s.rombelId !== selectedRombel) {
          return false;
        }
        if (!q) return true;
        return (
          s.name.toLowerCase().includes(q) ||
          s.nis.toLowerCase().includes(q) ||
          s.rombelId.toLowerCase().includes(q)
        );
      })
      .sort((a, b) =>
        a.rombelId === b.rombelId
          ? a.name.localeCompare(b.name, 'id')
          : a.rombelId.localeCompare(b.rombelId, 'id'),
      );
  }, [students, selectedRombel, searchQuery]);

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    await onAddStudent({
      rombelId: newRombelId,
      nis: newNis,
      name: newName,
      gender: newGender || undefined,
    });
    setNewName('');
    setNewNis('');
    setShowAddForm(false);
  };

  const startEdit = (student: Student) => {
    setEditingStudent(student);
    setEditName(student.name);
    setEditNis(student.nis);
    setEditRombelId(student.rombelId);
    setEditGender(student.gender ?? '');
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStudent || !editName.trim()) return;
    await onUpdateStudent(editingStudent.id, {
      name: editName.trim(),
      nis: editNis.trim(),
      rombelId: editRombelId,
      gender: editGender || undefined,
    });
    setEditingStudent(null);
  };

  return (
    <div className="space-y-4">
      {/* Banner Aksi Import Excel & Tambah Siswa */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-soft sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
            <Users className="h-5 w-5" />
          </span>
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Direktori Siswa Dinamis ({students.length} siswa aktif)
            </h3>
            <p className="text-xs text-slate-500">
              Impor massal dari Excel (.xlsx/.xls/.csv) atau kelola manual per rombel.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => downloadStudentTemplateExcel(rombels)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" />
            Template Excel
          </button>
          <button
            type="button"
            onClick={() =>
              onOpenImportExcel(selectedRombel !== 'ALL' ? selectedRombel : undefined)
            }
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-700"
          >
            <FileSpreadsheet className="h-4 w-4" />
            Import Excel
          </button>
          <button
            type="button"
            onClick={() => {
              if (selectedRombel !== 'ALL') setNewRombelId(selectedRombel);
              setShowAddForm((prev) => !prev);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-indigo-700"
          >
            <UserPlus className="h-4 w-4" />
            Tambah Manual
          </button>
        </div>
      </div>

      {/* Form Tambah Siswa Manual */}
      {showAddForm && (
        <form
          onSubmit={(e) => {
            void handleAddSubmit(e);
          }}
          className="rounded-2xl border border-indigo-200 bg-indigo-50/40 p-4 shadow-soft"
        >
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-800">
              Tambah Siswa Baru
            </h4>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="rounded-lg p-1 text-slate-400 hover:bg-white hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-3 grid gap-2.5 sm:grid-cols-4">
            <select
              value={newRombelId}
              onChange={(e) => setNewRombelId(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            >
              {rombels.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.id}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={newNis}
              onChange={(e) => setNewNis(e.target.value)}
              placeholder="NIS / NISN"
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
            <input
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Nama Lengkap Siswa *"
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
            <div className="flex gap-2">
              <select
                value={newGender}
                onChange={(e) => setNewGender(e.target.value as 'L' | 'P' | '')}
                className="w-24 rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              >
                <option value="L">L</option>
                <option value="P">P</option>
                <option value="">-</option>
              </select>
              <button
                type="submit"
                className="flex flex-1 items-center justify-center gap-1 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-bold text-white hover:bg-indigo-700"
              >
                <Plus className="h-4 w-4" />
                Simpan
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Chip Sebaran Siswa 14 Rombel */}
      <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-soft">
        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
          <button
            type="button"
            onClick={() => setSelectedRombel('ALL')}
            className={`shrink-0 rounded-xl px-3 py-2 text-xs font-semibold transition sm:py-1.5 ${
              selectedRombel === 'ALL'
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Semua ({students.length})
          </button>
          {rombels.map((r) => {
            const count = countByRombel[r.id] ?? 0;
            const active = selectedRombel === r.id;
            return (
              <button
                key={r.id}
                type="button"
                onClick={() => setSelectedRombel(r.id)}
                className={`shrink-0 rounded-xl px-2.5 py-2 text-xs font-semibold tabular-nums transition sm:py-1.5 ${
                  active
                    ? 'bg-indigo-600 text-white'
                    : count > 0
                      ? 'bg-indigo-50 text-indigo-800 hover:bg-indigo-100'
                      : 'bg-slate-100 text-slate-400 hover:text-slate-700'
                }`}
              >
                {r.id} ({count})
              </button>
            );
          })}
        </div>

        <div className="relative mt-2.5">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama siswa atau NIS..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-base focus:border-indigo-500 focus:bg-white focus:outline-none sm:text-sm"
          />
        </div>
      </div>

      {/* Editor inline jika sedang mengedit siswa */}
      {editingStudent && (
        <form
          onSubmit={(e) => {
            void handleSaveEdit(e);
          }}
          className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 shadow-soft"
        >
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold uppercase tracking-wider text-amber-900">
              Edit Data Siswa
            </h4>
            <button
              type="button"
              onClick={() => setEditingStudent(null)}
              className="rounded-lg p-1 text-slate-500 hover:bg-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-2.5 grid gap-2.5 sm:grid-cols-4">
            <select
              value={editRombelId}
              onChange={(e) => setEditRombelId(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              {rombels.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.id}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={editNis}
              onChange={(e) => setEditNis(e.target.value)}
              placeholder="NIS"
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
            />
            <input
              type="text"
              required
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              placeholder="Nama Siswa"
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
            />
            <div className="flex gap-2">
              <select
                value={editGender}
                onChange={(e) => setEditGender(e.target.value as 'L' | 'P' | '')}
                className="w-24 rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-sm"
              >
                <option value="L">L</option>
                <option value="P">P</option>
                <option value="">-</option>
              </select>
              <button
                type="submit"
                className="flex-1 rounded-xl bg-amber-600 px-3 py-2 text-xs font-bold text-white hover:bg-amber-700"
              >
                Simpan
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Daftar Siswa */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-soft">
        {filteredStudents.length === 0 ? (
          <div className="px-6 py-10 text-center">
            <p className="text-sm font-semibold text-slate-700">
              Belum ada data siswa pada filter ini
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Klik <strong>Import Excel</strong> untuk memasukkan daftar siswa dari file
              Excel sekolah Anda.
            </p>
          </div>
        ) : (
          <>
            {/* Kartu Mobile (bebas scroll samping) */}
            <div className="divide-y divide-slate-100 sm:hidden">
              {filteredStudents.map((stu) => (
                <div
                  key={stu.id}
                  className="flex items-center justify-between gap-2 p-3.5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="shrink-0 rounded-lg bg-indigo-50 px-2 py-0.5 text-[11px] font-bold text-indigo-700">
                        {stu.rombelId}
                      </span>
                      <p className="truncate text-sm font-bold text-slate-900">
                        {stu.name}
                      </p>
                    </div>
                    <p className="mt-1 font-mono text-[11px] text-slate-500">
                      NIS: {stu.nis} {stu.gender ? `• ${stu.gender}` : ''}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => startEdit(stu)}
                      className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-indigo-600"
                      title="Edit siswa"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onRequestDeleteStudent(stu)}
                      className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                      title="Hapus siswa"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Tabel Desktop */}
            <div className="hidden overflow-x-auto sm:block">
              <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Rombel</th>
                  <th className="px-4 py-3">NIS</th>
                  <th className="px-4 py-3">Nama Siswa</th>
                  <th className="px-4 py-3">L/P</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredStudents.map((stu) => (
                  <tr key={stu.id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-2.5">
                      <span className="rounded-lg bg-indigo-50 px-2 py-0.5 text-xs font-bold text-indigo-700">
                        {stu.rombelId}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 font-mono text-xs text-slate-500">
                      {stu.nis}
                    </td>
                    <td className="px-4 py-2.5 font-semibold text-slate-800">
                      {stu.name}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-slate-600">
                      {stu.gender ?? '-'}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => startEdit(stu)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600"
                          title="Edit siswa"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onRequestDeleteStudent(stu)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                          title="Hapus siswa"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
