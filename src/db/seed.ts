import { db } from './database';
import {
  ActivityGradeSession,
  AttendanceSession,
  Student,
  TeachingJournal,
} from '../types/school';
import { Rombel, RombelProgressItem, TargetPreset, TaskItem } from '../types/task';
import {
  daysFromNowAtHourIso,
  getTodayLocalDateString,
  hoursFromNowIso,
} from '../utils/dateUtils';

const SEED_FLAG_KEY = 'edusarpas_taskflow_seeded_v1';
const ACADEMIC_SEED_FLAG_KEY = 'edusarpas_academic_seeded_v1';
// Timestamp tetap di masa lalu agar seed bawaan di perangkat baru tidak menimpa penghapusan/editan perangkat lama saat sync
export const SEED_BASE_TIMESTAMP = '2026-01-01T00:00:00.000Z';

export const DEFAULT_ROMBELS: Rombel[] = [
  { id: 'X-1', name: 'X-1', grade: 'X', order: 1, scheduleHint: 'Senin 07:30 • Lab 1' },
  { id: 'X-2', name: 'X-2', grade: 'X', order: 2, scheduleHint: 'Senin 09:15 • Lab 1' },
  { id: 'X-3', name: 'X-3', grade: 'X', order: 3, scheduleHint: 'Senin 11:00 • Lab 2' },
  { id: 'X-4', name: 'X-4', grade: 'X', order: 4, scheduleHint: 'Selasa 07:30 • Lab 1' },
  { id: 'X-5', name: 'X-5', grade: 'X', order: 5, scheduleHint: 'Selasa 09:15 • Lab 2' },
  { id: 'X-6', name: 'X-6', grade: 'X', order: 6, scheduleHint: 'Selasa 13:00 • Lab 1' },
  { id: 'X-7', name: 'X-7', grade: 'X', order: 7, scheduleHint: 'Rabu 07:30 • Lab 1' },
  { id: 'X-8', name: 'X-8', grade: 'X', order: 8, scheduleHint: 'Rabu 09:15 • Lab 2' },
  { id: 'X-9', name: 'X-9', grade: 'X', order: 9, scheduleHint: 'Rabu 11:00 • Lab 1' },
  { id: 'X-10', name: 'X-10', grade: 'X', order: 10, scheduleHint: 'Kamis 07:30 • Lab 1' },
  { id: 'X-11', name: 'X-11', grade: 'X', order: 11, scheduleHint: 'Kamis 09:15 • Lab 2' },
  { id: 'X-12', name: 'X-12', grade: 'X', order: 12, scheduleHint: 'Jumat 07:30 • Lab 1' },
  { id: 'XI-1', name: 'XI-1', grade: 'XI', order: 13, scheduleHint: 'Kamis 13:00 • Lab 2' },
  { id: 'XI-2', name: 'XI-2', grade: 'XI', order: 14, scheduleHint: 'Jumat 09:30 • Lab 2' },
];

export function buildRombelProgressByPreset(
  preset: TargetPreset,
  rombels: Rombel[] = DEFAULT_ROMBELS,
): RombelProgressItem[] {
  const selected = rombels.filter((r) => {
    if (preset === 'ALL_X') return r.grade === 'X';
    if (preset === 'ALL_XI') return r.grade === 'XI';
    return true;
  });

  return selected.map((r) => ({
    rombelId: r.id,
    completed: false,
  }));
}

export function createSeedTasks(timestampIso: string = SEED_BASE_TIMESTAMP): TaskItem[] {
  const nowIso = timestampIso;

  // 14 kelas dengan 8 selesai (6 kelas X + 2 kelas XI) agar terlihat matriks progres 8/14 (57%)
  const completed14Ids = new Set(['X-1', 'X-2', 'X-3', 'X-4', 'X-5', 'X-6', 'XI-1', 'XI-2']);
  const progressPraktikumAll14: RombelProgressItem[] = DEFAULT_ROMBELS.map((rombel) => {
    const isDone = completed14Ids.has(rombel.id);
    const item: RombelProgressItem = {
      rombelId: rombel.id,
      completed: isDone,
      completedAt: isDone ? hoursFromNowIso(-18) : undefined,
    };
    if (rombel.id === 'X-7') {
      item.customDueAt = hoursFromNowIso(4);
      item.note = 'Pertemuan minggu lalu terpotong upacara; lanjut materi Flowchart.';
    }
    if (rombel.id === 'X-10') {
      item.note = 'Lab 1 butuh pengecekan 3 PC sebelum sesi dimulai.';
    }
    return item;
  });

  // 12 kelas X untuk Penilaian
  const completedXIds = new Set(['X-1', 'X-2', 'X-3', 'X-4', 'X-5']);
  const progressPenilaianX: RombelProgressItem[] = DEFAULT_ROMBELS.filter(
    (r) => r.grade === 'X',
  ).map((rombel) => ({
    rombelId: rombel.id,
    completed: completedXIds.has(rombel.id),
    completedAt: completedXIds.has(rombel.id) ? hoursFromNowIso(-10) : undefined,
    note:
      rombel.id === 'X-6'
        ? '2 siswa susulan belum submit proyek Scratch.'
        : undefined,
  }));

  // 2 kelas XI untuk proyek lanjut
  const progressXI: RombelProgressItem[] = DEFAULT_ROMBELS.filter((r) => r.grade === 'XI').map(
    (rombel) => ({
      rombelId: rombel.id,
      completed: rombel.id === 'XI-1',
      completedAt: rombel.id === 'XI-1' ? hoursFromNowIso(-24) : undefined,
      note:
        rombel.id === 'XI-2'
          ? 'Review basis data SQLite & normalisasi tabel.'
          : undefined,
    }),
  );

  return [
    {
      id: 'seed-sarpras-emergency-1',
      title: 'Access Point & Switch Utama Ruang Guru Mati Total',
      description:
        'Koneksi Wi-Fi dan LAN area Ruang Guru serta TU terputus. Cek PoE injector di rak server lantai 1 dan siapkan switch cadangan bila port uplink rusak.',
      context: 'SARPRAS',
      category: 'Insiden/Layanan',
      status: 'ACTIVE',
      isEmergency: true,
      urgency: 5,
      impact: 5,
      dueAt: hoursFromNowIso(2),
      location: 'Rak Server Lt. 1 / Ruang Guru',
      createdAt: hoursFromNowIso(-1),
      updatedAt: nowIso,
    },
    {
      id: 'seed-inf-overdue-1',
      title: 'Input Nilai Sumatif Tengah Semester Informatika Kelas X',
      description:
        'Rekap nilai praktikum algoritma dasar dan unggah ke e-Rapor sebelum rapat koordinasi kurikulum.',
      context: 'INFORMATIKA',
      category: 'Penilaian',
      status: 'ACTIVE',
      isEmergency: false,
      urgency: 5,
      impact: 4,
      dueAt: hoursFromNowIso(-6),
      location: '12 Rombel Kelas X',
      targetPreset: 'ALL_X',
      classProgress: progressPenilaianX,
      createdAt: hoursFromNowIso(-72),
      updatedAt: nowIso,
    },
    {
      id: 'seed-inf-mengajar-14',
      title: 'Praktikum Algoritma & Pemrograman Dasar (14 Rombel)',
      description:
        'Pendampingan modul praktik logika percabangan dan perulangan untuk seluruh kelas X dan pendalaman studi kasus kelas XI.',
      context: 'INFORMATIKA',
      category: 'Mengajar',
      status: 'ACTIVE',
      isEmergency: false,
      urgency: 4,
      impact: 5,
      dueAt: daysFromNowAtHourIso(2, 15, 30),
      location: 'Lab Komputer 1 & 2',
      targetPreset: 'ALL_14',
      classProgress: progressPraktikumAll14,
      createdAt: hoursFromNowIso(-96),
      updatedAt: nowIso,
    },
    {
      id: 'seed-sarpras-maint-1',
      title: 'Servis Proyektor & Kalibrasi Kabel HDMI Lab Komputer 1',
      description:
        'Proyektor utama Lab 1 sering berkedip saat resolusi Full HD. Bersihkan filter debu, ganti kabel HDMI 10m, dan uji tampilannya.',
      context: 'SARPRAS',
      category: 'Pemeliharaan',
      status: 'ACTIVE',
      isEmergency: false,
      urgency: 4,
      impact: 4,
      dueAt: daysFromNowAtHourIso(1, 14, 0),
      location: 'Lab Komputer 1',
      createdAt: hoursFromNowIso(-28),
      updatedAt: nowIso,
    },
    {
      id: 'seed-inf-xi-1',
      title: 'Bimbingan Proyek Mini Web & Basis Data Kelas XI',
      description:
        'Pendampingan desain ERD dan validasi rancangan aplikasi kelompok siswa kelas XI.',
      context: 'INFORMATIKA',
      category: 'Mengajar',
      status: 'ACTIVE',
      isEmergency: false,
      urgency: 3,
      impact: 4,
      dueAt: daysFromNowAtHourIso(3, 12, 0),
      location: 'Lab Komputer 2',
      targetPreset: 'ALL_XI',
      classProgress: progressXI,
      createdAt: hoursFromNowIso(-48),
      updatedAt: nowIso,
    },
    {
      id: 'seed-sarpras-inventaris-1',
      title: 'Audit Nomor Aset & Kondisi PC Client Triwulan',
      description:
        'Verifikasi label barcode inventaris 36 unit PC Lab 1 dan 34 unit PC Lab 2 serta catat unit dengan RAM/SSD bermasalah.',
      context: 'SARPRAS',
      category: 'Inventaris',
      status: 'ACTIVE',
      isEmergency: false,
      urgency: 2,
      impact: 3,
      dueAt: daysFromNowAtHourIso(6, 16, 0),
      location: 'Lab Komputer 1 & 2',
      createdAt: hoursFromNowIso(-36),
      updatedAt: nowIso,
    },
    {
      id: 'seed-sarpras-blocked-1',
      title: 'Pengadaan 2 Roll Kabel LAN Cat6 & 20 Unit Konektor RJ45',
      description:
        'Stok kabel cadangan menipis untuk peremajaan jaringan Lab 2 dan ruang kelas X-8 s.d. X-12.',
      context: 'SARPRAS',
      category: 'Inventaris',
      status: 'BLOCKED',
      isEmergency: false,
      urgency: 4,
      impact: 4,
      dueAt: daysFromNowAtHourIso(1, 12, 0),
      location: 'Gudang Sarpras',
      blockedReason: 'Menunggu persetujuan RAB dari Bendahara BOS & tanda tangan Kepala Sekolah.',
      createdAt: hoursFromNowIso(-60),
      updatedAt: nowIso,
    },
    {
      id: 'seed-inf-blocked-1',
      title: 'Sinkronisasi Akun LMS Ujian untuk 14 Rombel',
      description:
        'Import daftar peserta didik baru dan reset password massal siswa pindahan ke server LMS lokal.',
      context: 'INFORMATIKA',
      category: 'Administrasi',
      status: 'BLOCKED',
      isEmergency: false,
      urgency: 3,
      impact: 4,
      dueAt: daysFromNowAtHourIso(2, 10, 0),
      location: 'Server LMS Sekolah',
      blockedReason: 'Menunggu ekspor CSV Dapodik terbaru dari Operator Sekolah.',
      targetPreset: 'ALL_14',
      classProgress: buildRombelProgressByPreset('ALL_14'),
      createdAt: hoursFromNowIso(-40),
      updatedAt: nowIso,
    },
    {
      id: 'seed-sarpras-done-1',
      title: 'Pemasangan Stopkontak Tambahan & Pelindung Kabel Lab 2',
      description:
        'Pemasangan 4 titik stopkontak arde dan cable duct agar area meja siswa aman dari kabel menjuntai.',
      context: 'SARPRAS',
      category: 'Pemeliharaan',
      status: 'DONE',
      isEmergency: false,
      urgency: 3,
      impact: 4,
      dueAt: hoursFromNowIso(-24),
      location: 'Lab Komputer 2',
      createdAt: hoursFromNowIso(-120),
      updatedAt: nowIso,
      completedAt: hoursFromNowIso(-20),
    },
  ];
}

export function createSeedStudents(timestampIso: string = SEED_BASE_TIMESTAMP): Student[] {
  const nowIso = timestampIso;
  const sample: Array<{ id: string; nis: string; name: string; rombelId: string; gender: 'L' | 'P' }> = [
    { id: 'stu-x1-1', nis: '20261001', name: 'Aditya Pratama', rombelId: 'X-1', gender: 'L' },
    { id: 'stu-x1-2', nis: '20261002', name: 'Aisyah Putri Maharani', rombelId: 'X-1', gender: 'P' },
    { id: 'stu-x1-3', nis: '20261003', name: 'Bagas Saputra', rombelId: 'X-1', gender: 'L' },
    { id: 'stu-x1-4', nis: '20261004', name: 'Citra Dewi Lestari', rombelId: 'X-1', gender: 'P' },
    { id: 'stu-x1-5', nis: '20261005', name: 'Dimas Ramadhan', rombelId: 'X-1', gender: 'L' },
    { id: 'stu-x2-1', nis: '20261021', name: 'Eka Nurul Hidayah', rombelId: 'X-2', gender: 'P' },
    { id: 'stu-x2-2', nis: '20261022', name: 'Fajar Nugroho', rombelId: 'X-2', gender: 'L' },
    { id: 'stu-x2-3', nis: '20261023', name: 'Gita Permatasari', rombelId: 'X-2', gender: 'P' },
    { id: 'stu-xi1-1', nis: '20251101', name: 'Hendra Wijaya', rombelId: 'XI-1', gender: 'L' },
    { id: 'stu-xi1-2', nis: '20251102', name: 'Intan Kusuma', rombelId: 'XI-1', gender: 'P' },
    { id: 'stu-xi1-3', nis: '20251103', name: 'Joko Santoso', rombelId: 'XI-1', gender: 'L' },
  ];

  return sample.map((s) => ({
    ...s,
    active: true,
    createdAt: nowIso,
    updatedAt: nowIso,
  }));
}

export function createSeedAcademicRecords(
  timestampIso: string = SEED_BASE_TIMESTAMP,
): {
  attendance: AttendanceSession[];
  journals: TeachingJournal[];
  grades: ActivityGradeSession[];
} {
  const nowIso = timestampIso;
  const today = getTodayLocalDateString();

  const attendance: AttendanceSession[] = [
    {
      id: `X-1__${today}`,
      rombelId: 'X-1',
      date: today,
      records: {
        'stu-x1-1': { status: 'H' },
        'stu-x1-2': { status: 'H' },
        'stu-x1-3': { status: 'S', note: 'Surat izin orang tua' },
        'stu-x1-4': { status: 'H' },
        'stu-x1-5': { status: 'H' },
      },
      notes: 'Sesi praktikum Lab Komputer 1 berjalan lancar.',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  const journals: TeachingJournal[] = [
    {
      id: 'seed-journal-x1-1',
      rombelId: 'X-1',
      date: today,
      period: 'Jam 1-2 (07:30 - 09:00)',
      meetingNumber: 4,
      topic: 'Algoritma Percabangan & Flowchart',
      activities:
        'Diskusi studi kasus penentuan predikat nilai dan praktik menyusun flowchart di Lab Komputer 1.',
      outcomeStatus: 'TERCAPAI',
      reflection: '4 dari 5 siswa contoh hadir dan tuntas; 1 siswa sakit diberi modul susulan.',
      presentCount: 4,
      totalStudents: 5,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  const grades: ActivityGradeSession[] = [
    {
      id: 'seed-grade-x1-1',
      rombelId: 'X-1',
      date: today,
      title: 'Keaktifan Praktikum Flowchart',
      scores: {
        'stu-x1-1': { score: 90, note: 'Aktif bertanya & bantu teman', updatedAt: nowIso },
        'stu-x1-2': { score: 95, note: 'Presentasi hasil sangat baik', updatedAt: nowIso },
        'stu-x1-4': { score: 85, updatedAt: nowIso },
        'stu-x1-5': { score: 88, updatedAt: nowIso },
      },
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  return { attendance, journals, grades };
}

export async function ensureDatabaseSeeded(): Promise<void> {
  const rombelCount = await db.rombels.count();
  if (rombelCount === 0) {
    await db.rombels.bulkPut(
      DEFAULT_ROMBELS.map((r) => ({ ...r, updatedAt: SEED_BASE_TIMESTAMP })),
    );
  }

  const alreadySeeded = localStorage.getItem(SEED_FLAG_KEY) === 'true';
  const taskCount = await db.tasks.count();

  if (!alreadySeeded && taskCount === 0) {
    await db.tasks.bulkPut(createSeedTasks(SEED_BASE_TIMESTAMP));
    localStorage.setItem(SEED_FLAG_KEY, 'true');
  }

  const academicSeeded = localStorage.getItem(ACADEMIC_SEED_FLAG_KEY) === 'true';
  const studentCount = await db.students.count();
  if (!academicSeeded && studentCount === 0) {
    const students = createSeedStudents(SEED_BASE_TIMESTAMP);
    const { attendance, journals, grades } = createSeedAcademicRecords(
      SEED_BASE_TIMESTAMP,
    );
    await db.transaction(
      'rw',
      db.students,
      db.attendanceSessions,
      db.teachingJournals,
      db.activityGradeSessions,
      async () => {
        await db.students.bulkPut(students);
        await db.attendanceSessions.bulkPut(attendance);
        await db.teachingJournals.bulkPut(journals);
        await db.activityGradeSessions.bulkPut(grades);
      },
    );
    localStorage.setItem(ACADEMIC_SEED_FLAG_KEY, 'true');
  }
}

export async function resetToSeedData(): Promise<void> {
  const nowIso = new Date().toISOString();
  const seededRombels = DEFAULT_ROMBELS.map((r) => ({ ...r, updatedAt: nowIso }));
  const seededTasks = createSeedTasks(nowIso);
  const seededStudents = createSeedStudents(nowIso);
  const { attendance, journals, grades } = createSeedAcademicRecords(nowIso);

  await db.transaction(
    'rw',
    [
      db.rombels,
      db.tasks,
      db.students,
      db.attendanceSessions,
      db.teachingJournals,
      db.activityGradeSessions,
      db.syncOutbox,
    ],
    async () => {
      await db.rombels.clear();
      await db.tasks.clear();
      await db.students.clear();
      await db.attendanceSessions.clear();
      await db.teachingJournals.clear();
      await db.activityGradeSessions.clear();
      await db.syncOutbox.clear();

      await db.rombels.bulkPut(seededRombels);
      await db.tasks.bulkPut(seededTasks);
      await db.students.bulkPut(seededStudents);
      await db.attendanceSessions.bulkPut(attendance);
      await db.teachingJournals.bulkPut(journals);
      await db.activityGradeSessions.bulkPut(grades);

      const outboxItems = [
        ...seededRombels.map((r) => ({
          key: `rombel:${r.id}`,
          entityType: 'rombel' as const,
          entityId: r.id,
          updatedAt: nowIso,
        })),
        ...seededTasks.map((t) => ({
          key: `task:${t.id}`,
          entityType: 'task' as const,
          entityId: t.id,
          updatedAt: t.updatedAt,
        })),
        ...seededStudents.map((s) => ({
          key: `student:${s.id}`,
          entityType: 'student' as const,
          entityId: s.id,
          updatedAt: s.updatedAt,
        })),
        ...attendance.map((a) => ({
          key: `attendance:${a.id}`,
          entityType: 'attendance' as const,
          entityId: a.id,
          updatedAt: a.updatedAt,
        })),
        ...journals.map((j) => ({
          key: `journal:${j.id}`,
          entityType: 'journal' as const,
          entityId: j.id,
          updatedAt: j.updatedAt,
        })),
        ...grades.map((g) => ({
          key: `grade:${g.id}`,
          entityType: 'grade' as const,
          entityId: g.id,
          updatedAt: g.updatedAt,
        })),
      ];
      await db.syncOutbox.bulkPut(outboxItems);
    },
  );
  localStorage.setItem(SEED_FLAG_KEY, 'true');
  localStorage.setItem(ACADEMIC_SEED_FLAG_KEY, 'true');
}
