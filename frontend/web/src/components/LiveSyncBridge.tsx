'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { API_BASE_URL, clearPublicApiCache } from '../lib/api';

export const LIVE_SYNC_EVENT = 'gn:live-sync';

export function useLiveSyncTick(): number {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const handler = () => setTick((t) => t + 1);
    window.addEventListener(LIVE_SYNC_EVENT, handler);
    return () => window.removeEventListener(LIVE_SYNC_EVENT, handler);
  }, []);

  return tick;
}

export function LiveSyncBridge() {
  const router = useRouter();
  const lastHiddenAtRef = useRef<number>(0);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const triggerSync = (detail: Record<string, any>) => {
      clearPublicApiCache();
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = setTimeout(() => {
        window.dispatchEvent(new CustomEvent(LIVE_SYNC_EVENT, { detail }));
        router.refresh();
      }, 200);
    };

    const eventSource = new EventSource(`${API_BASE_URL}/events/stream`);
    eventSource.addEventListener('sync', (evt: MessageEvent) => {
      try {
        const data = JSON.parse(evt.data || '{}');
        if (data.scope === 'all' || data.scope === 'store') {
          triggerSync(data);
        }
      } catch {
        triggerSync({ scope: 'store' });
      }
    });

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        lastHiddenAtRef.current = Date.now();
      } else if (document.visibilityState === 'visible') {
        if (lastHiddenAtRef.current > 0 && Date.now() - lastHiddenAtRef.current > 4000) {
          triggerSync({ scope: 'store', source: 'visibility' });
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      eventSource.close();
    };
  }, [router]);

  return null;
}
