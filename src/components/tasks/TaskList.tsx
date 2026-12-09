import React from 'react';
import { Rombel, RombelGrade, TaskItem, TaskStatus, TaskWithPriority } from '../../types/task';
import { TaskCard } from './TaskCard';
import { EmptyState } from '../common/EmptyState';

interface TaskListProps {
  items: TaskWithPriority[];
  rombels: Rombel[];
  nowMs: number;
  selectedIds: Set<string>;
  selectionMode: boolean;
  emptyTitle: string;
  emptyDescription: string;
  onCreateTask?: () => void;
  onToggleSelect: (taskId: string) => void;
  onOpenDetail: (taskId: string) => void;
  onEdit: (task: TaskItem) => void;
  onSetStatus: (taskId: string, status: TaskStatus, blockedReason?: string) => void;
  onRequestBlock: (task: TaskItem) => void;
  onToggleEmergency: (taskId: string) => void;
  onToggleRombel: (taskId: string, rombelId: string) => void;
  onSetGradeCompleted: (taskId: string, grade: RombelGrade, completed: boolean) => void;
  onUpdateRombelMeta: (
    taskId: string,
    rombelId: string,
    meta: { customDueAt?: string; note?: string },
  ) => void;
}

export const TaskList: React.FC<TaskListProps> = ({
  items,
  rombels,
  nowMs,
  selectedIds,
  selectionMode,
  emptyTitle,
  emptyDescription,
  onCreateTask,
  onToggleSelect,
  onOpenDetail,
  onEdit,
  onSetStatus,
  onRequestBlock,
  onToggleEmergency,
  onToggleRombel,
  onSetGradeCompleted,
  onUpdateRombelMeta,
}) => {
  if (items.length === 0) {
    return (
      <EmptyState
        title={emptyTitle}
        description={emptyDescription}
        onAction={onCreateTask}
        actionLabel={onCreateTask ? 'Tambah Tugas Baru' : undefined}
      />
    );
  }

  return (
    <div className="space-y-3">
      {items.map(({ task, priority }) => (
        <TaskCard
          key={task.id}
          task={task}
          priority={priority}
          rombels={rombels}
          nowMs={nowMs}
          selected={selectedIds.has(task.id)}
          selectionMode={selectionMode}
          onToggleSelect={onToggleSelect}
          onOpenDetail={onOpenDetail}
          onEdit={onEdit}
          onSetStatus={onSetStatus}
          onRequestBlock={onRequestBlock}
          onToggleEmergency={onToggleEmergency}
          onToggleRombel={onToggleRombel}
          onSetGradeCompleted={onSetGradeCompleted}
          onUpdateRombelMeta={onUpdateRombelMeta}
        />
      ))}
    </div>
  );
};
