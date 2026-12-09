import {
  PriorityEvaluation,
  PriorityLevel,
  RombelProgressItem,
  TaskItem,
} from '../types/task';

export interface RombelStats {
  total: number;
  completed: number;
  remaining: number;
  percentage: number;
}

export function computeRombelStats(classProgress?: RombelProgressItem[]): RombelStats {
  if (!classProgress || classProgress.length === 0) {
    return { total: 0, completed: 0, remaining: 0, percentage: 0 };
  }
  const total = classProgress.length;
  const completed = classProgress.filter((item) => item.completed).length;
  const remaining = total - completed;
  const percentage = Math.round((completed / total) * 100);
  return { total, completed, remaining, percentage };
}

/**
 * Menentukan tenggat efektif tugas:
 * Jika tugas Informatika memiliki penyesuaian tenggat per rombel yang belum selesai
 * dan lebih dekat daripada tenggat utama, tenggat rombel tersebut diprioritaskan.
 */
export function resolveEffectiveDueAt(task: TaskItem): string {
  const mainMs = new Date(task.dueAt).getTime();
  let earliestMs = Number.isNaN(mainMs) ? Date.now() : mainMs;
  let effectiveIso = task.dueAt;

  if (task.context === 'INFORMATIKA' && task.classProgress?.length) {
    for (const item of task.classProgress) {
      if (!item.completed && item.customDueAt) {
        const customMs = new Date(item.customDueAt).getTime();
        if (!Number.isNaN(customMs) && customMs < earliestMs) {
          earliestMs = customMs;
          effectiveIso = item.customDueAt;
        }
      }
    }
  }

  return effectiveIso;
}

function formatOverdueReason(overdueHours: number): string {
  if (overdueHours < 1) {
    return `Terlambat ${Math.max(1, Math.round(overdueHours * 60))} mnt`;
  }
  if (overdueHours < 24) {
    return `Terlambat ${Math.round(overdueHours)} jam`;
  }
  return `Terlambat ${Math.round(overdueHours / 24)} hari`;
}

/**
 * Mesin Skor Prioritas Otomatis (Auto-Priority Engine).
 * Menghitung skor real-time dari:
 * - Mode darurat (isEmergency)
 * - Kedekatan tenggat & lonjakan overdue
 * - Urgensi (1-5) & Dampak (1-5)
 * - Sisa beban rombel (untuk Informatika)
 */
export function evaluateTaskPriority(
  task: TaskItem,
  nowMs: number = Date.now(),
): PriorityEvaluation {
  const effectiveDueAt = resolveEffectiveDueAt(task);
  const dueMs = new Date(effectiveDueAt).getTime();
  const hoursRemaining = Number.isNaN(dueMs) ? 72 : (dueMs - nowMs) / 3600000;
  const isOverdue = task.status !== 'DONE' && hoursRemaining < 0;
  const overdueHours = isOverdue ? Math.abs(hoursRemaining) : 0;

  if (task.status === 'DONE') {
    return {
      score: 0,
      level: 'RENDAH',
      reasons: ['Tugas selesai'],
      primaryReason: 'Tugas selesai',
      effectiveDueAt,
      isOverdue: false,
      overdueHours: 0,
    };
  }

  const reasons: string[] = [];
  let score = 0;

  // 1. Lonjakan Mode Darurat
  if (task.isEmergency) {
    score += 48;
    reasons.push('Mode Darurat');
  }

  // 2. Kedekatan Tenggat & Lonjakan Skor Overdue
  if (hoursRemaining < 0) {
    // Lonjakan dasar + eskalasi bertahap semakin lama terlambat
    const overdueEscalation = Math.min(24, Math.ceil(overdueHours / 6) * 3);
    score += 46 + overdueEscalation;
    reasons.push(formatOverdueReason(overdueHours));
  } else if (hoursRemaining <= 4) {
    score += 42;
    reasons.push('Tenggat < 4 jam');
  } else if (hoursRemaining <= 24) {
    score += 34;
    reasons.push('Jatuh tempo hari ini');
  } else if (hoursRemaining <= 48) {
    score += 25;
    reasons.push('Tenggat besok');
  } else if (hoursRemaining <= 72) {
    score += 18;
    reasons.push('Tenggat ≤ 3 hari');
  } else if (hoursRemaining <= 168) {
    score += 10;
    reasons.push('Tenggat minggu ini');
  } else {
    score += 3;
  }

  // 3. Urgensi (1-5 -> 5..25)
  score += task.urgency * 5;
  if (task.urgency >= 4) {
    reasons.push(`Urgensi ${task.urgency}/5`);
  }

  // 4. Dampak (1-5 -> 4..20)
  score += task.impact * 4;
  if (task.impact >= 4) {
    reasons.push(`Dampak ${task.impact}/5`);
  }

  // 5. Beban Rombel Tersisa (khusus Informatika)
  if (task.context === 'INFORMATIKA' && task.classProgress?.length) {
    const stats = computeRombelStats(task.classProgress);
    if (stats.remaining >= 8 && hoursRemaining <= 72) {
      score += 5;
      reasons.push(`${stats.remaining} rombel tersisa`);
    } else if (stats.remaining > 0 && hoursRemaining <= 24) {
      score += 3;
    }
  }

  // Pastikan skor minimal tinggi untuk darurat
  if (task.isEmergency && score < 92) {
    score = 92;
  }

  const normalizedScore = Math.min(100, Math.round(score));

  let level: PriorityLevel;
  if (task.isEmergency || normalizedScore >= 78 || (isOverdue && task.urgency >= 4)) {
    level = 'KRITIS';
  } else if (normalizedScore >= 56) {
    level = 'TINGGI';
  } else if (normalizedScore >= 35) {
    level = 'SEDANG';
  } else {
    level = 'RENDAH';
  }

  if (reasons.length === 0) {
    reasons.push(`Urgensi ${task.urgency}/5 • Dampak ${task.impact}/5`);
  }

  const primaryReason = reasons.slice(0, 3).join(' • ');

  return {
    score: normalizedScore,
    level,
    reasons,
    primaryReason,
    effectiveDueAt,
    isOverdue,
    overdueHours,
  };
}

export function sortTasksByPriority(
  tasks: TaskItem[],
  nowMs: number = Date.now(),
): Array<{ task: TaskItem; priority: PriorityEvaluation }> {
  return tasks
    .map((task) => ({
      task,
      priority: evaluateTaskPriority(task, nowMs),
    }))
    .sort((a, b) => {
      // Darurat aktif selalu di posisi teratas
      if (a.task.isEmergency !== b.task.isEmergency) {
        return a.task.isEmergency ? -1 : 1;
      }
      // Lalu urutkan berdasarkan skor prioritas tertinggi
      if (b.priority.score !== a.priority.score) {
        return b.priority.score - a.priority.score;
      }
      // Tie-breaker: tenggat efektif terdekat
      return (
        new Date(a.priority.effectiveDueAt).getTime() -
        new Date(b.priority.effectiveDueAt).getTime()
      );
    });
}
