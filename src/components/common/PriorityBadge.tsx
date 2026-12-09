import React from 'react';
import { AlertTriangle, Flame, Gauge } from 'lucide-react';
import { PriorityLevel } from '../../types/task';

interface PriorityBadgeProps {
  level: PriorityLevel;
  score: number;
  isEmergency?: boolean;
  compact?: boolean;
}

const LEVEL_STYLES: Record<
  PriorityLevel,
  { label: string; bg: string; text: string; border: string; dot: string }
> = {
  KRITIS: {
    label: 'Kritis',
    bg: 'bg-rose-50',
    text: 'text-rose-700',
    border: 'border-rose-200',
    dot: 'bg-rose-500',
  },
  TINGGI: {
    label: 'Tinggi',
    bg: 'bg-amber-50',
    text: 'text-amber-800',
    border: 'border-amber-200',
    dot: 'bg-amber-500',
  },
  SEDANG: {
    label: 'Sedang',
    bg: 'bg-sky-50',
    text: 'text-sky-700',
    border: 'border-sky-200',
    dot: 'bg-sky-500',
  },
  RENDAH: {
    label: 'Rendah',
    bg: 'bg-slate-100',
    text: 'text-slate-600',
    border: 'border-slate-200',
    dot: 'bg-slate-400',
  },
};

export const PriorityBadge: React.FC<PriorityBadgeProps> = ({
  level,
  score,
  isEmergency,
  compact = false,
}) => {
  const style = LEVEL_STYLES[level];

  return (
    <div className="inline-flex flex-wrap items-center gap-1.5">
      {isEmergency && (
        <span className="inline-flex items-center gap-1 rounded-full bg-rose-600 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white shadow-sm">
          <Flame className="h-3 w-3" />
          Darurat
        </span>
      )}
      <span
        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${style.bg} ${style.text} ${style.border}`}
      >
        {level === 'KRITIS' ? (
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
        ) : (
          <span className={`h-2 w-2 rounded-full ${style.dot}`} />
        )}
        <span>{style.label}</span>
        {!compact && (
          <span className="inline-flex items-center gap-0.5 border-l border-current/20 pl-1.5 font-bold tabular-nums opacity-85">
            <Gauge className="h-3 w-3" />
            {score}
          </span>
        )}
      </span>
    </div>
  );
};
