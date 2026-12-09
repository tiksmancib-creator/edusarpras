import React from 'react';
import {
  Award,
  ClipboardCheck,
  FileText,
  LayoutDashboard,
  Users,
} from 'lucide-react';
import { AppSection } from './Sidebar';

interface MobileBottomNavProps {
  activeSection: AppSection;
  onSectionChange: (section: AppSection) => void;
  blockedCount: number;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeSection,
  onSectionChange,
  blockedCount,
}) => {
  const items: Array<{
    id: AppSection;
    label: string;
    icon: React.ReactNode;
    badge?: number;
  }> = [
    {
      id: 'TASKS',
      label: 'Tugas',
      icon: <LayoutDashboard className="h-5 w-5" />,
      badge: blockedCount,
    },
    {
      id: 'ATTENDANCE',
      label: 'Absensi',
      icon: <ClipboardCheck className="h-5 w-5" />,
    },
    {
      id: 'JOURNAL',
      label: 'Jurnal',
      icon: <FileText className="h-5 w-5" />,
    },
    {
      id: 'GRADES',
      label: 'Keaktifan',
      icon: <Award className="h-5 w-5" />,
    },
    {
      id: 'STUDENTS',
      label: 'Siswa',
      icon: <Users className="h-5 w-5" />,
    },
  ];

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur-md pb-safe lg:hidden">
      <div className="mx-auto grid max-w-lg grid-cols-5 items-center px-1 pt-1.5">
        {items.map((item) => {
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSectionChange(item.id)}
              className={`relative flex flex-col items-center gap-0.5 rounded-xl py-1.5 text-[11px] font-semibold transition ${
                active
                  ? item.id === 'TASKS'
                    ? 'text-indigo-600'
                    : 'text-emerald-600'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <div className="relative">
                {item.icon}
                {typeof item.badge === 'number' && item.badge > 0 && (
                  <span className="absolute -right-2 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-500 px-1 text-[10px] font-bold text-white tabular-nums">
                    {item.badge}
                  </span>
                )}
              </div>
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
