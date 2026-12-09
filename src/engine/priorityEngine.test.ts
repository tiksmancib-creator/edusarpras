import { describe, expect, it } from 'vitest';
import {
  computeRombelStats,
  evaluateTaskPriority,
  resolveEffectiveDueAt,
  sortTasksByPriority,
} from './priorityEngine';
import { TaskItem } from '../types/task';

const NOW_MS = new Date('2026-12-01T08:00:00.000Z').getTime();

function makeTask(overrides: Partial<TaskItem> = {}): TaskItem {
  return {
    id: 't-1',
    title: 'Tugas Contoh',
    description: '',
    context: 'SARPRAS',
    category: 'Pemeliharaan',
    status: 'ACTIVE',
    isEmergency: false,
    urgency: 3,
    impact: 3,
    dueAt: new Date(NOW_MS + 48 * 3600000).toISOString(),
    createdAt: new Date(NOW_MS - 3600000).toISOString(),
    updatedAt: new Date(NOW_MS).toISOString(),
    ...overrides,
  };
}

describe('Auto-Priority Engine', () => {
  it('memberikan skor minimal 92 dan level KRITIS untuk mode darurat', () => {
    const emergencyTask = makeTask({
      isEmergency: true,
      urgency: 1,
      impact: 1,
      dueAt: new Date(NOW_MS + 10 * 24 * 3600000).toISOString(),
    });

    const result = evaluateTaskPriority(emergencyTask, NOW_MS);
    expect(result.level).toBe('KRITIS');
    expect(result.score).toBeGreaterThanOrEqual(92);
    expect(result.reasons).toContain('Mode Darurat');
  });

  it('menaikkan skor tajam untuk tugas overdue', () => {
    const overdueTask = makeTask({
      dueAt: new Date(NOW_MS - 12 * 3600000).toISOString(),
      urgency: 4,
      impact: 4,
    });

    const result = evaluateTaskPriority(overdueTask, NOW_MS);
    expect(result.isOverdue).toBe(true);
    expect(result.level).toBe('KRITIS');
    expect(result.score).toBeGreaterThanOrEqual(80);
  });

  it('memakai customDueAt rombel yang belum selesai jika lebih dekat daripada dueAt utama', () => {
    const earlierCustom = new Date(NOW_MS + 2 * 3600000).toISOString();
    const completedEarlier = new Date(NOW_MS + 1 * 3600000).toISOString();

    const task = makeTask({
      context: 'INFORMATIKA',
      category: 'Mengajar',
      dueAt: new Date(NOW_MS + 72 * 3600000).toISOString(),
      classProgress: [
        { rombelId: 'X-1', completed: true, customDueAt: completedEarlier },
        { rombelId: 'X-2', completed: false, customDueAt: earlierCustom },
      ],
    });

    expect(resolveEffectiveDueAt(task)).toBe(earlierCustom);
    const evaluated = evaluateTaskPriority(task, NOW_MS);
    expect(evaluated.reasons).toContain('Tenggat < 4 jam');
  });

  it('mengembalikan skor 0 dan level RENDAH untuk tugas DONE', () => {
    const doneTask = makeTask({ status: 'DONE', isEmergency: true });
    const result = evaluateTaskPriority(doneTask, NOW_MS);
    expect(result.score).toBe(0);
    expect(result.level).toBe('RENDAH');
    expect(result.isOverdue).toBe(false);
  });

  it('mengurutkan tugas darurat di paling atas lalu skor tertinggi', () => {
    const normalLow = makeTask({
      id: 'low',
      urgency: 1,
      impact: 1,
      dueAt: new Date(NOW_MS + 10 * 24 * 3600000).toISOString(),
    });
    const overdueHigh = makeTask({
      id: 'overdue',
      urgency: 5,
      impact: 5,
      dueAt: new Date(NOW_MS - 6 * 3600000).toISOString(),
    });
    const emergency = makeTask({
      id: 'emergency',
      isEmergency: true,
      urgency: 4,
      impact: 4,
      dueAt: new Date(NOW_MS + 24 * 3600000).toISOString(),
    });

    const sorted = sortTasksByPriority([normalLow, overdueHigh, emergency], NOW_MS);
    expect(sorted.map((s) => s.task.id)).toEqual(['emergency', 'overdue', 'low']);
  });

  it('menghitung statistik progres rombel dengan akurat', () => {
    const stats = computeRombelStats([
      { rombelId: 'X-1', completed: true },
      { rombelId: 'X-2', completed: true },
      { rombelId: 'X-3', completed: false },
      { rombelId: 'X-4', completed: false },
    ]);
    expect(stats).toEqual({
      total: 4,
      completed: 2,
      remaining: 2,
      percentage: 50,
    });
  });
});
