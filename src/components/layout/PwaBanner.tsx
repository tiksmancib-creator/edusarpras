import React from 'react';
import { CheckCircle2, RefreshCw, X } from 'lucide-react';

interface PwaBannerProps {
  offlineReady: boolean;
  needRefresh: boolean;
  onDismissOffline: () => void;
  onDismissRefresh: () => void;
  onRefresh: () => void;
}

export const PwaBanner: React.FC<PwaBannerProps> = ({
  offlineReady,
  needRefresh,
  onDismissOffline,
  onDismissRefresh,
  onRefresh,
}) => {
  if (!offlineReady && !needRefresh) return null;

  return (
    <div className="mx-auto max-w-5xl px-4 pt-3 sm:px-6">
      {needRefresh && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-xs text-indigo-900">
          <div className="flex items-center gap-2 font-medium">
            <RefreshCw className="h-4 w-4 text-indigo-600" />
            <span>Pembaruan aplikasi EduSarpras TaskFlow tersedia.</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onRefresh}
              className="rounded-lg bg-indigo-600 px-3 py-1 font-semibold text-white hover:bg-indigo-700"
            >
              Muat Ulang
            </button>
            <button
              type="button"
              onClick={onDismissRefresh}
              className="rounded-lg p-1 text-indigo-500 hover:bg-indigo-100"
              aria-label="Tutup pemberitahuan"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {offlineReady && !needRefresh && (
        <div className="flex items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-900">
          <div className="flex items-center gap-2 font-medium">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            <span>Aplikasi siap digunakan secara offline dan dapat di-install ke Home Screen.</span>
          </div>
          <button
            type="button"
            onClick={onDismissOffline}
            className="rounded-lg p-1 text-emerald-600 hover:bg-emerald-100"
            aria-label="Tutup pemberitahuan"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
};
