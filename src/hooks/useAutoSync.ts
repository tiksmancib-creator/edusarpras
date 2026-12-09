import { useCallback, useEffect, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/database';
import {
  isSyncConfigured,
  loadSyncConfig,
  performSync,
  queueAllLocalForSync,
  saveSyncConfig,
  tryConsumePairingUrl,
} from '../sync/syncService';
import { SyncConfig } from '../types/task';

export type SyncState = 'disabled' | 'idle' | 'syncing' | 'synced' | 'error';

export function useAutoSync(isOnline: boolean, isDbReady: boolean) {
  const [config, setConfig] = useState<SyncConfig>(() => {
    const paired = tryConsumePairingUrl();
    return paired ?? loadSyncConfig();
  });
  const [pairedBanner, setPairedBanner] = useState<boolean>(() =>
    Boolean(typeof window !== 'undefined' && isSyncConfigured(loadSyncConfig())),
  );
  const [syncState, setSyncState] = useState<SyncState>(() =>
    isSyncConfigured(config) ? 'idle' : 'disabled',
  );
  const [lastError, setLastError] = useState<string | null>(null);
  const inFlightRef = useRef(false);

  const pendingCount = useLiveQuery(() => db.syncOutbox.count(), [], 0);
  const lastSuccessMeta = useLiveQuery(
    () => db.syncMeta.get('lastSuccessAt'),
    [],
    undefined,
  );

  const syncNow = useCallback(
    async (overrideConfig?: SyncConfig) => {
      const activeConfig = overrideConfig ?? config;
      if (!isSyncConfigured(activeConfig)) {
        setSyncState('disabled');
        return;
      }
      if (!navigator.onLine || inFlightRef.current) {
        return;
      }

      inFlightRef.current = true;
      setSyncState('syncing');
      setLastError(null);

      try {
        await performSync(activeConfig);
        setSyncState('synced');
      } catch (err) {
        setSyncState('error');
        setLastError(err instanceof Error ? err.message : 'Sinkronisasi gagal');
      } finally {
        inFlightRef.current = false;
      }
    },
    [config],
  );

  const updateConfig = useCallback(
    async (nextConfig: SyncConfig) => {
      const wasConfigured = isSyncConfigured(config);
      const saved = saveSyncConfig(nextConfig);
      setConfig(saved);
      setLastError(null);

      if (!isSyncConfigured(saved)) {
        setSyncState('disabled');
        return;
      }

      if (!wasConfigured) {
        await queueAllLocalForSync();
      }
      await syncNow(saved);
    },
    [config, syncNow],
  );

  // Sinkronisasi awal saat DB siap & online
  useEffect(() => {
    if (!isDbReady || !isOnline || !isSyncConfigured(config)) return;
    void syncNow();
  }, [isDbReady, isOnline, config, syncNow]);

  // Auto-push perubahan lokal (debounce 1 detik setelah mutasi Dexie)
  useEffect(() => {
    if (!isDbReady || !isOnline || !isSyncConfigured(config) || pendingCount === 0) {
      return;
    }
    const timer = window.setTimeout(() => {
      void syncNow();
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [isDbReady, isOnline, config, pendingCount, syncNow]);

  // Pull berkala setiap 15 detik saat aplikasi aktif & terlihat, serta saat kembali ke tab
  useEffect(() => {
    if (!isDbReady || !isSyncConfigured(config)) return;

    const handleVisibility = () => {
      if (document.visibilityState === 'visible' && navigator.onLine) {
        void syncNow();
      }
    };

    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible' && navigator.onLine) {
        void syncNow();
      }
    }, 15000);

    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [isDbReady, config, syncNow]);

  return {
    syncConfig: config,
    isSyncEnabled: isSyncConfigured(config),
    syncState,
    pendingCount,
    lastSyncedAt: lastSuccessMeta?.value ?? null,
    lastError,
    pairedNotice: pairedBanner,
    dismissPairedNotice: () => setPairedBanner(false),
    syncNow,
    updateSyncConfig: updateConfig,
  };
}
