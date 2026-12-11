import { useMemo, useState } from 'react';
import { Ban, Flame, Plus } from 'lucide-react';
import {
  ActivityGradeSession,
  Student,
  TeachingJournal,
} from './types/school';
import {
  QuickFilter,
  TaskCategory,
  TaskContext,
  TaskItem,
  TaskWithPriority,
} from './types/task';
import { useNow } from './hooks/useNow';
import { useTasksData } from './hooks/useTasks';
import { useSchoolData } from './hooks/useSchoolData';
import { usePwaStatus } from './hooks/usePwaStatus';
import { useAutoSync } from './hooks/useAutoSync';
import {
  computeRombelStats,
  evaluateTaskPriority,
  sortTasksByPriority,
} from './engine/priorityEngine';
import { AppSection, Sidebar } from './components/layout/Sidebar';
import { Header } from './components/layout/Header';
import { MobileBottomNav } from './components/layout/MobileBottomNav';
import { PwaBanner } from './components/layout/PwaBanner';
import { StatsOverview } from './components/dashboard/StatsOverview';
import { FilterBar } from './components/dashboard/FilterBar';
import { BulkActionBar } from './components/dashboard/BulkActionBar';
import { TaskList } from './components/tasks/TaskList';
import { TaskFormModal } from './components/tasks/TaskFormModal';
import { TaskDetailModal } from './components/tasks/TaskDetailModal';
import { ConfirmDialog } from './components/common/ConfirmDialog';
import { BlockReasonModal } from './components/common/BlockReasonModal';
import { DataManagementModal, DataModalTab } from './components/common/DataManagementModal';
import { AttendancePanel } from './components/school/AttendancePanel';
import { TeachingJournalPanel } from './components/school/TeachingJournalPanel';
import { ActivityGradesPanel } from './components/school/ActivityGradesPanel';
import { StudentManagerPanel } from './components/school/StudentManagerPanel';
import { ExcelImportModal } from './components/school/ExcelImportModal';

const SECTION_HEADERS: Record<
  Exclude<AppSection, 'TASKS'>,
  { title: string; subtitle: string }
> = {
  ATTENDANCE: {
    title: 'Absensi Siswa per Rombel',
    subtitle: 'Catat Hadir (H), Sakit (S), Izin (I), Alpa (A) & rekap kehadiran kelas',
  },
  JOURNAL: {
    title: 'Jurnal Agenda Mengajar',
    subtitle: 'Dokumentasi materi, kegiatan lab, refleksi, dan ketercapaian tiap rombel',
  },
  GRADES: {
    title: 'Nilai Keaktifan Siswa',
    subtitle: 'Input skor partisipasi praktikum/diskusi dan rekap rata-rata kelas',
  },
  STUDENTS: {
    title: 'Data Siswa & Import Excel',
    subtitle: 'Kelola daftar siswa dinamis untuk 14 rombel lewat file Excel (.xlsx/.xls/.csv)',
  },
};

const VIEW_HEADERS: Record<QuickFilter, { title: string; subtitle: string }> = {
  ALL: {
    title: 'Antrean Prioritas Aktif',
    subtitle: 'Skor otomatis berdasarkan darurat, tenggat, urgensi & dampak',
  },
  INFORMATIKA: {
    title: 'Tugas Guru Informatika',
    subtitle: 'Matriks progres mengajar & penilaian untuk 14 rombel (X-1 s.d. XI-2)',
  },
  SARPRAS: {
    title: 'Tugas Sarana & Prasarana',
    subtitle: 'Pemeliharaan, inventaris aset, dan penanganan insiden layanan',
  },
  BLOCKED: {
    title: 'Menunggu Tindak Lanjut / Blocked',
    subtitle: 'Dipisahkan otomatis agar tidak mengganjal tugas siap jalan',
  },
  DONE: {
    title: 'Riwayat Tugas Selesai',
    subtitle: 'Daftar pekerjaan Informatika dan Sarpras yang sudah tuntas',
  },
};

export function App() {
  const nowMs = useNow(30000);
  const {
    isReady,
    rombels,
    tasks,
    createTask,
    updateTask,
    deleteTask,
    setTaskStatus,
    toggleEmergency,
    toggleRombelCompletion,
    setGradeRombelsCompleted,
    updateRombelMeta,
    bulkShiftDueDates,
    resetSeed,
    updateRombelSchedule,
    exportBackupJson,
    importBackupJson,
  } = useTasksData();

  const {
    students,
    attendanceSessions,
    teachingJournals,
    activityGradeSessions,
    addStudent,
    updateStudent,
    deleteStudent,
    importStudentsFromExcelRows,
    setStudentAttendance,
    clearStudentAttendance,
    resetAttendanceSession,
    setStudentAttendanceNote,
    markAllStudentsPresent,
    saveAttendanceSessionNotes,
    createJournal,
    updateJournal,
    deleteJournal,
    createActivityGradeSession,
    setStudentActivityGrade,
    setBulkActivityGrades,
    deleteActivityGradeSession,
  } = useSchoolData();

  const {
    isOnline,
    canInstall,
    triggerInstall,
    offlineReady,
    needRefresh,
    dismissOfflineReady,
    dismissNeedRefresh,
    updateServiceWorker,
  } = usePwaStatus();

  const {
    syncConfig,
    syncState,
    pendingCount,
    lastSyncedAt,
    lastError,
    syncNow,
    updateSyncConfig,
  } = useAutoSync(isOnline, isReady);

  const [activeSection, setActiveSection] = useState<AppSection>('TASKS');
  const [activeFilter, setActiveFilter] = useState<QuickFilter>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<TaskCategory | 'ALL'>('ALL');
  const [rombelFilter, setRombelFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const [formOpen, setFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskItem | null>(null);
  const [formInitialContext, setFormInitialContext] = useState<TaskContext>('INFORMATIKA');
  const [formInitialEmergency, setFormInitialEmergency] = useState(false);
  const [detailTaskId, setDetailTaskId] = useState<string | null>(null);

  const [blockModalTask, setBlockModalTask] = useState<TaskItem | null>(null);
  const [deleteTargetTask, setDeleteTargetTask] = useState<TaskItem | null>(null);
  const [deleteTargetStudent, setDeleteTargetStudent] = useState<Student | null>(null);
  const [deleteTargetJournal, setDeleteTargetJournal] = useState<TeachingJournal | null>(null);
  const [deleteTargetGradeSession, setDeleteTargetGradeSession] =
    useState<ActivityGradeSession | null>(null);
  const [resetAttendanceTarget, setResetAttendanceTarget] = useState<{
    rombelId: string;
    date: string;
  } | null>(null);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [dataModalOpen, setDataModalOpen] = useState(false);
  const [dataModalTab, setDataModalTab] = useState<DataModalTab>('sync');
  const [excelModalOpen, setExcelModalOpen] = useState(false);
  const [excelDefaultRombel, setExcelDefaultRombel] = useState<string | undefined>(undefined);

  // Pisahkan tugas berdasarkan status & evaluasi prioritas real-time
  const { activeSorted, blockedSorted, doneSorted, counts, criticalCount, rombelAvg } =
    useMemo(() => {
      const activeTasks = tasks.filter((t) => t.status === 'ACTIVE');
      const blockedTasks = tasks.filter((t) => t.status === 'BLOCKED');
      const doneTasks = tasks
        .filter((t) => t.status === 'DONE')
        .sort(
          (a, b) =>
            new Date(b.completedAt ?? b.updatedAt).getTime() -
            new Date(a.completedAt ?? a.updatedAt).getTime(),
        );

      const activeEval = sortTasksByPriority(activeTasks, nowMs);
      const blockedEval = sortTasksByPriority(blockedTasks, nowMs);
      const doneEval: TaskWithPriority[] = doneTasks.map((task) => ({
        task,
        priority: evaluateTaskPriority(task, nowMs),
      }));

      const infActiveTasks = activeTasks.filter(
        (t) => t.context === 'INFORMATIKA' && t.classProgress && t.classProgress.length > 0,
      );
      const rombelCompletionAvg =
        infActiveTasks.length > 0
          ? Math.round(
              infActiveTasks.reduce(
                (acc, t) => acc + computeRombelStats(t.classProgress).percentage,
                0,
              ) / infActiveTasks.length,
            )
          : 0;

      const filterCounts: Record<QuickFilter, number> = {
        ALL: activeTasks.length,
        INFORMATIKA: activeTasks.filter((t) => t.context === 'INFORMATIKA').length,
        SARPRAS: activeTasks.filter((t) => t.context === 'SARPRAS').length,
        BLOCKED: blockedTasks.length,
        DONE: doneTasks.length,
      };

      const critCount = activeEval.filter(
        ({ task, priority }) => task.isEmergency || priority.level === 'KRITIS',
      ).length;

      return {
        activeSorted: activeEval,
        blockedSorted: blockedEval,
        doneSorted: doneEval,
        counts: filterCounts,
        criticalCount: critCount,
        rombelAvg: rombelCompletionAvg,
      };
    }, [tasks, nowMs]);

  const visibleItems = useMemo(() => {
    let base: TaskWithPriority[];
    if (activeFilter === 'BLOCKED') {
      base = blockedSorted;
    } else if (activeFilter === 'DONE') {
      base = doneSorted;
    } else if (activeFilter === 'INFORMATIKA') {
      base = activeSorted.filter(({ task }) => task.context === 'INFORMATIKA');
    } else if (activeFilter === 'SARPRAS') {
      base = activeSorted.filter(({ task }) => task.context === 'SARPRAS');
    } else {
      base = activeSorted;
    }

    const q = searchQuery.trim().toLowerCase();
    return base.filter(({ task }) => {
      if (categoryFilter !== 'ALL' && task.category !== categoryFilter) {
        return false;
      }

      if (rombelFilter !== 'ALL' && activeFilter !== 'SARPRAS') {
        const hasPendingRombel = task.classProgress?.some(
          (item) => item.rombelId === rombelFilter && !item.completed,
        );
        if (!hasPendingRombel) {
          return false;
        }
      }

      if (!q) return true;
      const rombelMatch = task.classProgress?.some(
        (c) =>
          c.rombelId.toLowerCase().includes(q) ||
          (c.note && c.note.toLowerCase().includes(q)),
      );
      return (
        task.title.toLowerCase().includes(q) ||
        task.description.toLowerCase().includes(q) ||
        (task.location && task.location.toLowerCase().includes(q)) ||
        task.category.toLowerCase().includes(q) ||
        Boolean(rombelMatch)
      );
    });
  }, [
    activeFilter,
    activeSorted,
    blockedSorted,
    doneSorted,
    categoryFilter,
    rombelFilter,
    searchQuery,
  ]);

  const detailItem = useMemo(() => {
    if (!detailTaskId) return null;
    const found = tasks.find((t) => t.id === detailTaskId);
    if (!found) return null;
    return {
      task: found,
      priority: evaluateTaskPriority(found, nowMs),
    };
  }, [detailTaskId, tasks, nowMs]);

  const openNewTaskModal = (emergency = false) => {
    setEditingTask(null);
    setFormInitialEmergency(emergency);
    setFormInitialContext(
      emergency
        ? 'SARPRAS'
        : activeFilter === 'SARPRAS'
          ? 'SARPRAS'
          : 'INFORMATIKA',
    );
    setFormOpen(true);
  };

  const openEditTaskModal = (task: TaskItem) => {
    setEditingTask(task);
    setFormInitialEmergency(task.isEmergency);
    setFormInitialContext(task.context);
    setFormOpen(true);
  };

  const handleSaveTask = async (
    draft: Parameters<typeof createTask>[0],
    existingId?: string,
  ) => {
    if (existingId) {
      await updateTask(existingId, draft);
    } else {
      await createTask(draft);
    }
  };

  const handleToggleSelect = (taskId: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(taskId)) {
        next.delete(taskId);
      } else {
        next.add(taskId);
      }
      return next;
    });
  };

  const handleToggleSelectionMode = () => {
    setSelectionMode((prev) => {
      if (prev) setSelectedIds(new Set());
      return !prev;
    });
  };

  const handleFilterChange = (filter: QuickFilter) => {
    setActiveFilter(filter);
    setSelectedIds(new Set());
    if (filter === 'SARPRAS') {
      setRombelFilter('ALL');
    }
  };

  const openDataManager = (tab: DataModalTab = 'sync') => {
    setDataModalTab(tab);
    setDataModalOpen(true);
  };

  const openExcelImport = (defaultRombelId?: string) => {
    setExcelDefaultRombel(defaultRombelId);
    setExcelModalOpen(true);
  };

  const headerMeta =
    activeSection === 'TASKS'
      ? VIEW_HEADERS[activeFilter]
      : SECTION_HEADERS[activeSection];

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      <Sidebar
        activeSection={activeSection}
        onSectionChange={setActiveSection}
        activeFilter={activeFilter}
        onFilterChange={handleFilterChange}
        counts={counts}
        schoolCounts={{
          students: students.length,
          journals: teachingJournals.length,
          gradeSessions: activityGradeSessions.length,
        }}
        isOnline={isOnline}
        syncState={syncState}
        pendingSyncCount={pendingCount}
        canInstall={canInstall}
        onInstall={() => {
          void triggerInstall();
        }}
        onNewTask={() => openNewTaskModal(false)}
        onNewEmergency={() => openNewTaskModal(true)}
        onOpenDataManager={openDataManager}
      />

      <div className="flex min-w-0 flex-1 flex-col pb-32 lg:pb-10">
        <Header
          title={headerMeta.title}
          subtitle={headerMeta.subtitle}
          isOnline={isOnline}
          syncState={syncState}
          pendingSyncCount={pendingCount}
          canInstall={canInstall}
          onInstall={() => {
            void triggerInstall();
          }}
          onNewTask={() => openNewTaskModal(false)}
          onNewEmergency={() => openNewTaskModal(true)}
          onOpenDataManager={openDataManager}
        />

        <PwaBanner
          offlineReady={offlineReady}
          needRefresh={needRefresh}
          onDismissOffline={dismissOfflineReady}
          onDismissRefresh={dismissNeedRefresh}
          onRefresh={() => {
            void updateServiceWorker(true);
          }}
        />

        <main className="mx-auto w-full max-w-5xl flex-1 space-y-4 px-4 pt-4 sm:px-6">
          {!isReady ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              Memuat data lokal IndexedDB...
            </div>
          ) : activeSection === 'ATTENDANCE' ? (
            <AttendancePanel
              rombels={rombels}
              students={students}
              attendanceSessions={attendanceSessions}
              gradeSessions={activityGradeSessions}
              onSetStudentAttendance={setStudentAttendance}
              onClearStudentAttendance={clearStudentAttendance}
              onRequestResetSession={(rombelId, date) =>
                setResetAttendanceTarget({ rombelId, date })
              }
              onSetStudentNote={setStudentAttendanceNote}
              onMarkAllPresent={markAllStudentsPresent}
              onSaveSessionNotes={saveAttendanceSessionNotes}
              onOpenImportExcel={openExcelImport}
            />
          ) : activeSection === 'JOURNAL' ? (
            <TeachingJournalPanel
              rombels={rombels}
              students={students}
              attendanceSessions={attendanceSessions}
              journals={teachingJournals}
              onCreateJournal={createJournal}
              onUpdateJournal={updateJournal}
              onRequestDeleteJournal={(journal) => setDeleteTargetJournal(journal)}
            />
          ) : activeSection === 'GRADES' ? (
            <ActivityGradesPanel
              rombels={rombels}
              students={students}
              attendanceSessions={attendanceSessions}
              gradeSessions={activityGradeSessions}
              onCreateSession={createActivityGradeSession}
              onSetStudentGrade={setStudentActivityGrade}
              onBulkSetGrades={setBulkActivityGrades}
              onRequestDeleteSession={(session) => setDeleteTargetGradeSession(session)}
              onOpenImportExcel={openExcelImport}
            />
          ) : activeSection === 'STUDENTS' ? (
            <StudentManagerPanel
              rombels={rombels}
              students={students}
              onOpenImportExcel={openExcelImport}
              onAddStudent={addStudent}
              onUpdateStudent={updateStudent}
              onRequestDeleteStudent={(stu) => setDeleteTargetStudent(stu)}
            />
          ) : (
            <>
              <StatsOverview
                activeCount={counts.ALL}
                criticalCount={criticalCount}
                blockedCount={counts.BLOCKED}
                rombelCompletionAvg={rombelAvg}
                onSelectFilter={handleFilterChange}
              />

              <FilterBar
                activeFilter={activeFilter}
                onFilterChange={handleFilterChange}
                categoryFilter={categoryFilter}
                onCategoryChange={setCategoryFilter}
                rombels={rombels}
                rombelFilter={rombelFilter}
                onRombelFilterChange={setRombelFilter}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                selectionMode={selectionMode}
                onToggleSelectionMode={handleToggleSelectionMode}
                counts={counts}
              />

              {selectionMode && (
                <BulkActionBar
                  selectedCount={selectedIds.size}
                  totalVisibleCount={visibleItems.length}
                  onSelectAll={() =>
                    setSelectedIds(new Set(visibleItems.map((i) => i.task.id)))
                  }
                  onClearSelection={() => setSelectedIds(new Set())}
                  onShiftDays={async (days) => {
                    await bulkShiftDueDates(Array.from(selectedIds), { daysDelta: days });
                  }}
                  onSetExactDate={async (exactDueAt) => {
                    await bulkShiftDueDates(Array.from(selectedIds), { exactDueAt });
                  }}
                />
              )}

              {/* Informasi singkat tugas Blocked yang dipisah saat melihat antrean aktif */}
              {activeFilter !== 'BLOCKED' &&
                activeFilter !== 'DONE' &&
                counts.BLOCKED > 0 && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-200/80 bg-amber-50/70 px-4 py-2.5 text-xs text-amber-900">
                    <div className="flex items-center gap-2">
                      <Ban className="h-4 w-4 shrink-0 text-amber-600" />
                      <span>
                        <strong>{counts.BLOCKED} tugas berstatus BLOCKED</strong> dipisahkan
                        otomatis ke daftar <em>Menunggu Tindak Lanjut</em> agar antrean prioritas
                        tetap bersih.
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleFilterChange('BLOCKED')}
                      className="font-bold text-amber-800 underline underline-offset-2 hover:text-amber-950"
                    >
                      Lihat Daftar Blocked
                    </button>
                  </div>
                )}

              <TaskList
                items={visibleItems}
                rombels={rombels}
                nowMs={nowMs}
                selectedIds={selectedIds}
                selectionMode={selectionMode}
                emptyTitle={
                  rombelFilter !== 'ALL'
                    ? `Semua tugas untuk kelas ${rombelFilter} sudah beres`
                    : activeFilter === 'BLOCKED'
                      ? 'Tidak ada tugas yang tertahan (Blocked)'
                      : activeFilter === 'DONE'
                        ? 'Belum ada tugas selesai'
                        : 'Tidak ada tugas yang cocok'
                }
                emptyDescription={
                  searchQuery || categoryFilter !== 'ALL' || rombelFilter !== 'ALL'
                    ? 'Coba ubah kata kunci pencarian, kategori, atau filter rombel.'
                    : 'Semua tugas pada tampilan ini sudah beres. Tambahkan tugas baru jika diperlukan.'
                }
                onCreateTask={
                  activeFilter === 'DONE' ? undefined : () => openNewTaskModal(false)
                }
                onToggleSelect={handleToggleSelect}
                onOpenDetail={(id) => setDetailTaskId(id)}
                onEdit={openEditTaskModal}
                onSetStatus={(id, status, reason) => {
                  void setTaskStatus(id, status, reason);
                }}
                onRequestBlock={(task) => setBlockModalTask(task)}
                onToggleEmergency={(id) => {
                  void toggleEmergency(id);
                }}
                onToggleRombel={(taskId, rombelId) => {
                  void toggleRombelCompletion(taskId, rombelId);
                }}
                onSetGradeCompleted={(taskId, grade, completed) => {
                  void setGradeRombelsCompleted(taskId, grade, completed);
                }}
                onUpdateRombelMeta={(taskId, rombelId, meta) => {
                  void updateRombelMeta(taskId, rombelId, meta);
                }}
              />
            </>
          )}
        </main>
      </div>

      {/* Tombol Aksi Cepat Melayang di HP (Mode Tugas) */}
      {activeSection === 'TASKS' && (
        <div className="fixed bottom-20 right-3.5 z-30 flex items-center gap-2 lg:hidden">
          <button
            type="button"
            onClick={() => openNewTaskModal(true)}
            aria-label="Lapor Tugas Darurat"
            className="inline-flex h-11 items-center gap-1.5 rounded-2xl bg-rose-600 px-3.5 text-xs font-bold text-white shadow-lg shadow-rose-600/30 transition hover:bg-rose-700 active:scale-95"
          >
            <Flame className="h-4 w-4" />
            <span>Darurat</span>
          </button>
          <button
            type="button"
            onClick={() => openNewTaskModal(false)}
            aria-label="Tambah Tugas Baru"
            className="inline-flex h-12 items-center gap-1.5 rounded-2xl bg-indigo-600 px-4 text-xs font-bold text-white shadow-lg shadow-indigo-600/30 transition hover:bg-indigo-700 active:scale-95"
          >
            <Plus className="h-5 w-5" />
            <span>Tugas</span>
          </button>
        </div>
      )}

      <MobileBottomNav
        activeSection={activeSection}
        onSectionChange={setActiveSection}
        blockedCount={counts.BLOCKED}
      />

      <TaskFormModal
        isOpen={formOpen}
        editingTask={editingTask}
        initialContext={formInitialContext}
        initialEmergency={formInitialEmergency}
        rombels={rombels}
        onClose={() => {
          setFormOpen(false);
          setEditingTask(null);
        }}
        onSave={handleSaveTask}
      />

      <TaskDetailModal
        task={detailItem?.task ?? null}
        priority={detailItem?.priority ?? null}
        rombels={rombels}
        nowMs={nowMs}
        onClose={() => setDetailTaskId(null)}
        onEdit={openEditTaskModal}
        onRequestDelete={(task) => setDeleteTargetTask(task)}
        onSetStatus={(id, status, reason) => {
          void setTaskStatus(id, status, reason);
        }}
        onToggleEmergency={(id) => {
          void toggleEmergency(id);
        }}
        onToggleRombel={(taskId, rombelId) => {
          void toggleRombelCompletion(taskId, rombelId);
        }}
        onSetGradeCompleted={(taskId, grade, completed) => {
          void setGradeRombelsCompleted(taskId, grade, completed);
        }}
        onUpdateRombelMeta={(taskId, rombelId, meta) => {
          void updateRombelMeta(taskId, rombelId, meta);
        }}
      />

      <BlockReasonModal
        isOpen={Boolean(blockModalTask)}
        taskTitle={blockModalTask?.title ?? ''}
        initialReason={blockModalTask?.blockedReason ?? ''}
        onCancel={() => setBlockModalTask(null)}
        onConfirm={(reason) => {
          if (blockModalTask) {
            void setTaskStatus(blockModalTask.id, 'BLOCKED', reason);
          }
          setBlockModalTask(null);
        }}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTargetTask)}
        title="Hapus Tugas?"
        description={`Tugas "${deleteTargetTask?.title ?? ''}" akan dihapus permanen dari penyimpanan lokal.`}
        confirmLabel="Ya, Hapus Tugas"
        variant="danger"
        onCancel={() => setDeleteTargetTask(null)}
        onConfirm={() => {
          if (deleteTargetTask) {
            void deleteTask(deleteTargetTask.id);
            if (detailTaskId === deleteTargetTask.id) {
              setDetailTaskId(null);
            }
          }
          setDeleteTargetTask(null);
        }}
      />

      <ConfirmDialog
        isOpen={resetConfirmOpen}
        title="Reset ke Data Contoh Awal?"
        description="Seluruh tugas saat ini akan diganti dengan data contoh awal (14 rombel & tugas contoh Informatika/Sarpras)."
        confirmLabel="Ya, Reset Data"
        variant="warning"
        onCancel={() => setResetConfirmOpen(false)}
        onConfirm={() => {
          void resetSeed();
          setSelectedIds(new Set());
          setSelectionMode(false);
          setResetConfirmOpen(false);
        }}
      />

      <DataManagementModal
        isOpen={dataModalOpen}
        initialTab={dataModalTab}
        rombels={rombels}
        taskCount={tasks.length}
        syncConfig={syncConfig}
        syncState={syncState}
        pendingCount={pendingCount}
        lastSyncedAt={lastSyncedAt}
        lastSyncError={lastError}
        isOnline={isOnline}
        onClose={() => setDataModalOpen(false)}
        onSaveSyncConfig={updateSyncConfig}
        onSyncNow={syncNow}
        onExportJson={exportBackupJson}
        onImportJson={importBackupJson}
        onUpdateRombelSchedule={updateRombelSchedule}
        onRequestResetSeed={() => setResetConfirmOpen(true)}
      />

      <ExcelImportModal
        isOpen={excelModalOpen}
        rombels={rombels}
        defaultRombelId={excelDefaultRombel}
        onClose={() => setExcelModalOpen(false)}
        onConfirmImport={importStudentsFromExcelRows}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTargetStudent)}
        title="Hapus Data Siswa?"
        description={`Siswa "${deleteTargetStudent?.name ?? ''}" (${deleteTargetStudent?.rombelId ?? ''}) akan dihapus dari daftar aktif.`}
        confirmLabel="Ya, Hapus Siswa"
        variant="danger"
        onCancel={() => setDeleteTargetStudent(null)}
        onConfirm={() => {
          if (deleteTargetStudent) {
            void deleteStudent(deleteTargetStudent.id);
          }
          setDeleteTargetStudent(null);
        }}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTargetJournal)}
        title="Hapus Jurnal Mengajar?"
        description={`Catatan jurnal "${deleteTargetJournal?.topic ?? ''}" akan dihapus.`}
        confirmLabel="Ya, Hapus Jurnal"
        variant="danger"
        onCancel={() => setDeleteTargetJournal(null)}
        onConfirm={() => {
          if (deleteTargetJournal) {
            void deleteJournal(deleteTargetJournal.id);
          }
          setDeleteTargetJournal(null);
        }}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTargetGradeSession)}
        title="Hapus Sesi Penilaian Keaktifan?"
        description={`Sesi "${deleteTargetGradeSession?.title ?? ''}" beserta nilai siswa di dalamnya akan dihapus.`}
        confirmLabel="Ya, Hapus Sesi"
        variant="danger"
        onCancel={() => setDeleteTargetGradeSession(null)}
        onConfirm={() => {
          if (deleteTargetGradeSession) {
            void deleteActivityGradeSession(deleteTargetGradeSession.id);
          }
          setDeleteTargetGradeSession(null);
        }}
      />

      <ConfirmDialog
        isOpen={Boolean(resetAttendanceTarget)}
        title="Reset Absensi Pertemuan Ini?"
        description={`Seluruh status Hadir/Sakit/Izin/Alpa dan catatan pertemuan kelas ${resetAttendanceTarget?.rombelId ?? ''} pada tanggal ${resetAttendanceTarget?.date ?? ''} akan dikosongkan.`}
        confirmLabel="Ya, Reset Absensi"
        variant="warning"
        onCancel={() => setResetAttendanceTarget(null)}
        onConfirm={() => {
          if (resetAttendanceTarget) {
            void resetAttendanceSession(
              resetAttendanceTarget.rombelId,
              resetAttendanceTarget.date,
            );
          }
          setResetAttendanceTarget(null);
        }}
      />
    </div>
  );
}

export default App;
