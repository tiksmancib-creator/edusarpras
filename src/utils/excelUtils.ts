import * as XLSX from 'xlsx';
import {
  ActivityGradeSession,
  AttendanceSession,
  Student,
} from '../types/school';
import { Rombel } from '../types/task';
import { getTodayLocalDateString } from './dateUtils';

export interface ParsedStudentRow {
  nis: string;
  name: string;
  rombelId: string;
  gender?: 'L' | 'P';
}

export interface ExcelImportPreview {
  rows: ParsedStudentRow[];
  byRombel: Record<string, number>;
  warnings: string[];
  skippedCount: number;
}

function normalizeHeader(raw: string): string {
  return raw.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
}

export function normalizeRombelId(
  raw: string,
  validRombelIds: string[],
): string | null {
  const cleaned = raw.trim().toUpperCase().replace(/[\s._]+/g, '-');
  if (!cleaned) return null;

  if (validRombelIds.includes(cleaned)) return cleaned;

  // Tangani variasi seperti X1 -> X-1, XI2 -> XI-2, 10-1 -> X-1, 11-1 -> XI-1
  const matchRoman = cleaned.match(/^(XI|X)-?(\d{1,2})$/);
  if (matchRoman) {
    const candidate = `${matchRoman[1]}-${Number(matchRoman[2])}`;
    if (validRombelIds.includes(candidate)) return candidate;
  }

  const matchNumeric = cleaned.match(/^(10|11)-?(\d{1,2})$/);
  if (matchNumeric) {
    const grade = matchNumeric[1] === '10' ? 'X' : 'XI';
    const candidate = `${grade}-${Number(matchNumeric[2])}`;
    if (validRombelIds.includes(candidate)) return candidate;
  }

  return null;
}

function normalizeGender(raw: string): 'L' | 'P' | undefined {
  const val = raw.trim().toUpperCase();
  if (!val) return undefined;
  if (val === 'L' || val.startsWith('LAKI') || val === 'M' || val === 'PRIA') {
    return 'L';
  }
  if (val === 'P' || val.startsWith('PEREM') || val === 'F' || val === 'WANITA') {
    return 'P';
  }
  return undefined;
}

function findColumnKey(headers: string[], candidates: string[]): string | null {
  const normalizedMap = new Map<string, string>();
  for (const h of headers) {
    normalizedMap.set(normalizeHeader(h), h);
  }
  for (const cand of candidates) {
    const found = normalizedMap.get(cand);
    if (found) return found;
  }
  for (const [norm, original] of normalizedMap.entries()) {
    if (candidates.some((cand) => norm.includes(cand))) {
      return original;
    }
  }
  return null;
}

export async function parseStudentsFromExcel(
  file: File,
  validRombelIds: string[],
  fallbackRombelId?: string,
): Promise<ExcelImportPreview> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });

  const parsedRows: ParsedStudentRow[] = [];
  const byRombel: Record<string, number> = {};
  const warnings: string[] = [];
  let skippedCount = 0;

  for (const sheetName of workbook.SheetNames) {
    if (normalizeHeader(sheetName).includes('daftarrombel')) {
      continue;
    }

    const sheet = workbook.Sheets[sheetName];
    if (!sheet) continue;

    const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
      defval: '',
    });
    if (rawRows.length === 0) continue;

    const headers = Object.keys(rawRows[0]);
    const nameKey = findColumnKey(headers, [
      'namasiswa',
      'namalengkap',
      'nama',
      'siswa',
      'studentname',
    ]);
    const nisKey = findColumnKey(headers, ['nisn', 'nis', 'noinduk', 'nomorinduk']);
    const rombelKey = findColumnKey(headers, ['rombel', 'kelas', 'class']);
    const genderKey = findColumnKey(headers, ['jeniskelamin', 'jk', 'lp', 'kelamin', 'gender']);

    if (!nameKey) {
      warnings.push(
        `Sheet "${sheetName}" dilewati karena kolom Nama Siswa tidak ditemukan.`,
      );
      continue;
    }

    const sheetRombel = normalizeRombelId(sheetName, validRombelIds);

    rawRows.forEach((row, index) => {
      const rawName = String(row[nameKey] ?? '').trim();
      if (!rawName) {
        return;
      }

      const rawRombel = rombelKey ? String(row[rombelKey] ?? '').trim() : '';
      const resolvedRombel =
        (rawRombel ? normalizeRombelId(rawRombel, validRombelIds) : null) ??
        sheetRombel ??
        fallbackRombelId ??
        null;

      if (!resolvedRombel) {
        skippedCount += 1;
        if (warnings.length < 8) {
          warnings.push(
            `Baris ${index + 2} (${rawName}) pada sheet "${sheetName}": rombel "${rawRombel || '-'}" tidak dikenali.`,
          );
        }
        return;
      }

      const rawNis = nisKey ? String(row[nisKey] ?? '').trim() : '';
      const rawGender = genderKey ? String(row[genderKey] ?? '').trim() : '';

      parsedRows.push({
        nis: rawNis || `${resolvedRombel}-${String(index + 1).padStart(2, '0')}`,
        name: rawName,
        rombelId: resolvedRombel,
        gender: normalizeGender(rawGender),
      });
      byRombel[resolvedRombel] = (byRombel[resolvedRombel] ?? 0) + 1;
    });
  }

  return {
    rows: parsedRows,
    byRombel,
    warnings,
    skippedCount,
  };
}

export function downloadStudentTemplateExcel(rombels: Rombel[]): void {
  const sampleData = [
    { NIS: '20261001', 'Nama Siswa': 'Ahmad Fauzan', Rombel: 'X-1', 'L/P': 'L' },
    { NIS: '20261002', 'Nama Siswa': 'Aulia Rahmawati', Rombel: 'X-1', 'L/P': 'P' },
    { NIS: '20261003', 'Nama Siswa': 'Bagas Pratama', Rombel: 'X-2', 'L/P': 'L' },
    { NIS: '20261101', 'Nama Siswa': 'Citra Lestari', Rombel: 'XI-1', 'L/P': 'P' },
  ];

  const wb = XLSX.utils.book_new();
  const wsData = XLSX.utils.json_to_sheet(sampleData);
  wsData['!cols'] = [{ wch: 14 }, { wch: 28 }, { wch: 12 }, { wch: 8 }];
  XLSX.utils.book_append_sheet(wb, wsData, 'Data Siswa');

  const rombelRef = rombels.map((r) => ({
    Rombel: r.id,
    Tingkat: r.grade,
    'Jadwal Default': r.scheduleHint ?? '',
  }));
  const wsRef = XLSX.utils.json_to_sheet(rombelRef);
  wsRef['!cols'] = [{ wch: 12 }, { wch: 10 }, { wch: 26 }];
  XLSX.utils.book_append_sheet(wb, wsRef, 'Daftar Rombel');

  XLSX.writeFile(wb, 'Template_Import_Siswa_EduSarpras.xlsx');
}

export function exportRombelRecapExcel(params: {
  rombelLabel: string;
  students: Student[];
  attendanceSessions: AttendanceSession[];
  gradeSessions: ActivityGradeSession[];
}): void {
  const { rombelLabel, students, attendanceSessions, gradeSessions } = params;

  const sortedStudents = [...students].sort((a, b) =>
    a.rombelId === b.rombelId
      ? a.name.localeCompare(b.name, 'id')
      : a.rombelId.localeCompare(b.rombelId, 'id'),
  );

  const sortedGradeSessions = [...gradeSessions].sort((a, b) =>
    a.date.localeCompare(b.date),
  );

  const rows = sortedStudents.map((student, idx) => {
    let h = 0;
    let s = 0;
    let i = 0;
    let a = 0;

    for (const session of attendanceSessions) {
      if (session.rombelId !== student.rombelId) continue;
      const entry = session.records[student.id];
      if (!entry) continue;
      if (entry.status === 'H') h += 1;
      else if (entry.status === 'S') s += 1;
      else if (entry.status === 'I') i += 1;
      else if (entry.status === 'A') a += 1;
    }

    const totalAtt = h + s + i + a;
    const pctHadir = totalAtt > 0 ? Math.round((h / totalAtt) * 100) : 0;

    const studentScores: number[] = [];
    const gradeCols: Record<string, number | string> = {};
    for (const gSession of sortedGradeSessions) {
      if (gSession.rombelId !== student.rombelId) continue;
      let colName = `${gSession.title} (${gSession.date})`;
      if (colName in gradeCols) {
        let suffix = 2;
        while (`${colName} #${suffix}` in gradeCols) {
          suffix += 1;
        }
        colName = `${colName} #${suffix}`;
      }
      const scoreEntry = gSession.scores[student.id];
      if (scoreEntry) {
        studentScores.push(scoreEntry.score);
        gradeCols[colName] = scoreEntry.score;
      } else {
        gradeCols[colName] = '-';
      }
    }

    const avgScore =
      studentScores.length > 0
        ? Math.round(
            (studentScores.reduce((acc, val) => acc + val, 0) / studentScores.length) * 10,
          ) / 10
        : 0;

    return {
      No: idx + 1,
      NIS: student.nis,
      'Nama Siswa': student.name,
      Rombel: student.rombelId,
      'L/P': student.gender ?? '-',
      Hadir: h,
      Sakit: s,
      Izin: i,
      Alpa: a,
      '% Kehadiran': `${pctHadir}%`,
      'Rata-Rata Keaktifan': avgScore,
      ...gradeCols,
    };
  });

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(rows);
  ws['!cols'] = [
    { wch: 5 },
    { wch: 14 },
    { wch: 28 },
    { wch: 10 },
    { wch: 6 },
    { wch: 8 },
    { wch: 8 },
    { wch: 8 },
    { wch: 8 },
    { wch: 13 },
    { wch: 18 },
  ];
  XLSX.utils.book_append_sheet(wb, ws, 'Rekap Siswa');

  const safeLabel = rombelLabel.replace(/[^a-zA-Z0-9_-]/g, '_');
  const today = getTodayLocalDateString();
  XLSX.writeFile(wb, `Rekap_Absensi_Keaktifan_${safeLabel}_${today}.xlsx`);
}
