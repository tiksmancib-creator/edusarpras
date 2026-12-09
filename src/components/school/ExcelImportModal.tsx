import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Upload,
  X,
} from 'lucide-react';
import { Rombel } from '../../types/task';
import {
  downloadStudentTemplateExcel,
  ExcelImportPreview,
  parseStudentsFromExcel,
} from '../../utils/excelUtils';

interface ExcelImportModalProps {
  isOpen: boolean;
  rombels: Rombel[];
  defaultRombelId?: string;
  onClose: () => void;
  onConfirmImport: (
    rows: ExcelImportPreview['rows'],
    mode: 'merge' | 'replace-rombels',
  ) => Promise<{ inserted: number; updated: number; removed: number }>;
}

export const ExcelImportModal: React.FC<ExcelImportModalProps> = ({
  isOpen,
  rombels,
  defaultRombelId,
  onClose,
  onConfirmImport,
}) => {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [fallbackRombel, setFallbackRombel] = useState<string>(defaultRombelId ?? '');
  const [importMode, setImportMode] = useState<'merge' | 'replace-rombels'>('merge');
  const [preview, setPreview] = useState<ExcelImportPreview | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const validRombelIds = useMemo(() => rombels.map((r) => r.id), [rombels]);

  if (!isOpen) return null;

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setError(null);
    setFileName(file.name);
    try {
      const result = await parseStudentsFromExcel(
        file,
        validRombelIds,
        fallbackRombel || undefined,
      );
      if (result.rows.length === 0) {
        setError(
          'Tidak ada data siswa yang terbaca. Pastikan kolom "Nama Siswa" dan "Rombel" (misal X-1) tersedia.',
        );
        setPreview(result);
        return;
      }
      setPreview(result);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Gagal membaca file Excel. Pastikan format .xlsx, .xls, atau .csv valid.',
      );
      setPreview(null);
    }
  };

  const handleConfirm = async () => {
    if (!preview || preview.rows.length === 0) return;
    setBusy(true);
    setError(null);
    try {
      await onConfirmImport(preview.rows, importMode);
      setPreview(null);
      setFileName('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengimpor siswa.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <FileSpreadsheet className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Import Data Siswa dari Excel
              </h2>
              <p className="text-xs text-slate-500">
                Mendukung file .xlsx, .xls, dan .csv (1 sheet atau multi-sheet per kelas)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {/* Langkah 1: Template */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
            <div>
              <p className="text-xs font-bold text-slate-800">
                Format Kolom yang Didukung Otomatis
              </p>
              <p className="mt-0.5 text-[11px] text-slate-600">
                Kolom: <strong>NIS / NISN</strong>, <strong>Nama Siswa</strong>,{' '}
                <strong>Rombel / Kelas</strong> (X-1 s.d. XI-2), dan{' '}
                <strong>L/P</strong> (opsional).
              </p>
            </div>
            <button
              type="button"
              onClick={() => downloadStudentTemplateExcel(rombels)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-white px-3 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-50"
            >
              <Download className="h-3.5 w-3.5" />
              Unduh Template .xlsx
            </button>
          </div>

          {/* Rombel fallback opsional */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                Rombel Default (Jika kolom Kelas kosong)
              </label>
              <select
                value={fallbackRombel}
                onChange={(e) => setFallbackRombel(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              >
                <option value="">Otomatis dari kolom Rombel / nama sheet</option>
                {rombels.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.id}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                Mode Import Data
              </label>
              <select
                value={importMode}
                onChange={(e) =>
                  setImportMode(e.target.value as 'merge' | 'replace-rombels')
                }
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              >
                <option value="merge">Gabungkan & Perbarui (Aman untuk data lama)</option>
                <option value="replace-rombels">
                  Ganti Seluruh Siswa pada Rombel Terimpor
                </option>
              </select>
            </div>
          </div>

          {/* Drop / Pilih File */}
          <div>
            <input
              ref={fileRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={(e) => {
                void handleFileSelected(e);
              }}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="flex w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-indigo-200 bg-indigo-50/40 px-4 py-6 text-center transition hover:border-indigo-400 hover:bg-indigo-50"
            >
              <Upload className="h-7 w-7 text-indigo-600" />
              <div>
                <p className="text-sm font-bold text-indigo-900">
                  {fileName ? `File dipilih: ${fileName}` : 'Pilih File Excel (.xlsx / .xls / .csv)'}
                </p>
                <p className="text-xs text-slate-500">
                  Diproses langsung di browser Anda (bisa tanpa internet)
                </p>
              </div>
            </button>
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          {preview && preview.rows.length > 0 && (
            <div className="space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50/40 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-900">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  <span>
                    {preview.rows.length} siswa siap diimpor ke{' '}
                    {Object.keys(preview.byRombel).length} rombel
                  </span>
                </div>
                {preview.skippedCount > 0 && (
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                    {preview.skippedCount} baris dilewati
                  </span>
                )}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {Object.entries(preview.byRombel).map(([rombelId, count]) => (
                  <span
                    key={rombelId}
                    className="rounded-lg border border-emerald-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 tabular-nums"
                  >
                    {rombelId}: <strong className="text-emerald-700">{count}</strong> siswa
                  </span>
                ))}
              </div>

              {/* Pratinjau 6 baris pertama */}
              <div className="max-h-40 overflow-auto rounded-xl border border-slate-200 bg-white">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-[11px] uppercase text-slate-500">
                    <tr>
                      <th className="px-3 py-2">NIS</th>
                      <th className="px-3 py-2">Nama Siswa</th>
                      <th className="px-3 py-2">Rombel</th>
                      <th className="px-3 py-2">L/P</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {preview.rows.slice(0, 6).map((row, idx) => (
                      <tr key={`${row.rombelId}-${row.nis}-${idx}`}>
                        <td className="px-3 py-1.5 font-mono text-[11px] text-slate-500">
                          {row.nis}
                        </td>
                        <td className="px-3 py-1.5 font-medium text-slate-800">
                          {row.name}
                        </td>
                        <td className="px-3 py-1.5 font-bold text-indigo-700">
                          {row.rombelId}
                        </td>
                        <td className="px-3 py-1.5 text-slate-600">{row.gender ?? '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {preview.rows.length > 6 && (
                  <p className="border-t border-slate-100 bg-slate-50 px-3 py-1.5 text-[11px] text-slate-500">
                    ...dan {preview.rows.length - 6} siswa lainnya.
                  </p>
                )}
              </div>

              {preview.warnings.length > 0 && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-2.5 text-[11px] text-amber-900">
                  {preview.warnings.map((w) => (
                    <p key={w}>• {w}</p>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3.5 pb-safe">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-200/70"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={busy || !preview || preview.rows.length === 0}
            onClick={() => {
              void handleConfirm();
            }}
            className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-40"
          >
            {busy
              ? 'Mengimpor...'
              : `Simpan ${preview?.rows.length ?? 0} Siswa ke IndexedDB`}
          </button>
        </div>
      </div>
    </div>
  );
};
