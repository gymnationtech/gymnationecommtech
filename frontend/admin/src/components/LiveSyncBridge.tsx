'use client';

import { useEffect, useRef, useState } from 'react';
import { API_BASE_URL } from '../lib/api';

export const ADMIN_LIVE_SYNC_EVENT = 'gn:admin-live-sync';

export function useLiveSyncTick(): number {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const handler = () => setTick((t) => t + 1);
    window.addEventListener(ADMIN_LIVE_SYNC_EVENT, handler);
    return () => window.removeEventListener(ADMIN_LIVE_SYNC_EVENT, handler);
  }, []);

  return tick;
}

export function LiveSyncBridge() {
  const lastHiddenAtRef = useRef<number>(0);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const triggerSync = (detail: Record<string, any>) => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = setTimeout(() => {
        window.dispatchEvent(new CustomEvent(ADMIN_LIVE_SYNC_EVENT, { detail }));
      }, 200);
    };

    const eventSource = new EventSource(`${API_BASE_URL}/events/stream`);
    eventSource.addEventListener('sync', (evt: MessageEvent) => {
      try {
        const data = JSON.parse(evt.data || '{}');
        if (data.scope === 'admin' || data.scope === 'all') {
          triggerSync(data);
        }
      } catch {
        triggerSync({ scope: 'admin' });
      }
    });

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        lastHiddenAtRef.current = Date.now();
      } else if (document.visibilityState === 'visible') {
        if (lastHiddenAtRef.current > 0 && Date.now() - lastHiddenAtRef.current > 4000) {
          triggerSync({ scope: 'admin', source: 'visibility' });
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      eventSource.close();
    };
  }, []);

  return null;
}
