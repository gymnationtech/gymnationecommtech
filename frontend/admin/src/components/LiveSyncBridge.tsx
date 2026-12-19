'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { API_BASE_URL } from '../lib/api';

export const ADMIN_LIVE_SYNC_EVENT = 'gn:admin-live-sync';

export interface LiveOrderNotification {
  orderId: string;
  orderNumber: string;
  customerName: string;
  totalPaise: number;
  paymentMethod: string;
  ts: number;
  read: boolean;
}

export function useLiveSyncTick(): number {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const handler = () => setTick((t) => t + 1);
    window.addEventListener(ADMIN_LIVE_SYNC_EVENT, handler);
    return () => window.removeEventListener(ADMIN_LIVE_SYNC_EVENT, handler);
  }, []);

  return tick;
}

const playOrderChimeAndVoice = (customerName: string) => {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (AudioCtx) {
      const ctx = new AudioCtx();
      const now = ctx.currentTime;
      [880, 1174.66].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.14);
        gain.gain.setValueAtTime(0.18, now + idx * 0.14);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.14 + 0.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.14);
        osc.stop(now + idx * 0.14 + 0.36);
      });
    }
  } catch {
    // ignore audio errors
  }

  try {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const cleanName = (customerName || 'Customer').trim();
      const utterance = new SpeechSynthesisUtterance(`Ordered ${cleanName}, please confirm`);
      utterance.lang = 'en-IN';
      utterance.rate = 0.98;
      utterance.pitch = 1.02;
      utterance.volume = 1;
      window.speechSynthesis.speak(utterance);
    }
  } catch {
    // ignore speech errors
  }
};

export function LiveSyncBridge() {
  const router = useRouter();
  const lastHiddenAtRef = useRef<number>(0);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const seenOrderIdsRef = useRef<Set<string>>(new Set());
  const soundEnabledRef = useRef<boolean>(true);

  const [notifications, setNotifications] = useState<LiveOrderNotification[]>([]);
  const [activeToast, setActiveToast] = useState<LiveOrderNotification | null>(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [desktopPerm, setDesktopPerm] = useState<string>('default');

  useEffect(() => {
    try {
      const savedSound = localStorage.getItem('gn_admin_sound_alerts');
      if (savedSound === 'false') {
        setSoundEnabled(false);
        soundEnabledRef.current = false;
      }
      if (typeof Notification !== 'undefined') {
        setDesktopPerm(Notification.permission);
      }
    } catch {
      // ignore
    }
  }, []);

  const toggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    soundEnabledRef.current = next;
    try {
      localStorage.setItem('gn_admin_sound_alerts', String(next));
    } catch {
      // ignore
    }
    if (next) {
      playOrderChimeAndVoice('Test');
    }
  };

  const requestDesktopNotifications = async () => {
    if (typeof Notification === 'undefined') return;
    try {
      const perm = await Notification.requestPermission();
      setDesktopPerm(perm);
    } catch {
      // ignore
    }
  };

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

    eventSource.addEventListener('new-order', (evt: MessageEvent) => {
      try {
        const data = JSON.parse(evt.data || '{}');
        const orderId = String(data.orderId || '');
        if (!orderId || seenOrderIdsRef.current.has(orderId)) return;
        seenOrderIdsRef.current.add(orderId);

        const item: LiveOrderNotification = {
          orderId,
          orderNumber: String(data.orderNumber || 'NEW ORDER'),
          customerName: String(data.customerName || 'Customer'),
          totalPaise: Number(data.totalPaise || 0),
          paymentMethod: String(data.paymentMethod || 'ONLINE'),
          ts: Number(data.ts || Date.now()),
          read: false,
        };

        setNotifications((prev) => [item, ...prev].slice(0, 20));
        setActiveToast(item);
        triggerSync({ scope: 'admin', entity: 'new-order', orderId });

        if (soundEnabledRef.current) {
          playOrderChimeAndVoice(item.customerName);
        }

        if (
          typeof Notification !== 'undefined' &&
          Notification.permission === 'granted' &&
          document.visibilityState === 'hidden'
        ) {
          const n = new Notification(`New Order: ${item.orderNumber}`, {
            body: `Ordered ${item.customerName} (₹${Math.round(item.totalPaise / 100).toLocaleString('en-IN')}) — Please confirm & ship`,
          });
          n.onclick = () => {
            window.focus();
            router.push(`/orders/${item.orderId}`);
            n.close();
          };
        }
      } catch {
        // ignore parse errors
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
  }, [router]);

  useEffect(() => {
    if (!activeToast) return;
    const timer = setTimeout(() => setActiveToast(null), 15_000);
    return () => clearTimeout(timer);
  }, [activeToast]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const markAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const openOrder = (orderId: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.orderId === orderId ? { ...n, read: true } : n))
    );
    setDropdownOpen(false);
    setActiveToast(null);
    router.push(`/orders/${orderId}`);
  };

  return (
    <div className="fixed bottom-3 right-3 lg:bottom-auto lg:top-4 lg:right-6 z-40 flex flex-col-reverse lg:flex-col items-end gap-2">
      {/* Top-Right Compact Indicator Bar */}
      <div className="flex items-center gap-2 bg-gn-surface/95 backdrop-blur border border-gn-border px-2.5 py-1.5 shadow-xl">
        {desktopPerm === 'default' && (
          <button
            type="button"
            onClick={requestDesktopNotifications}
            title="Enable background desktop popups when working in other tabs"
            className="px-2 py-1 text-[10px] font-mono uppercase bg-gn-gold/15 text-gn-gold border border-gn-gold/40 hover:bg-gn-gold/25 transition-colors"
          >
            Enable Tab Alerts
          </button>
        )}

        <button
          type="button"
          onClick={toggleSound}
          title={soundEnabled ? 'Voice alerts ON (click to mute)' : 'Voice alerts MUTED (click to enable)'}
          className={`px-2 py-1 text-[11px] font-mono uppercase border transition-colors ${
            soundEnabled
              ? 'border-emerald-700/60 bg-emerald-950/60 text-emerald-300'
              : 'border-gn-border bg-gn-black text-gn-muted'
          }`}
        >
          {soundEnabled ? '🔊 Voice ON' : '🔇 Muted'}
        </button>

        <button
          type="button"
          onClick={() => {
            setDropdownOpen((o) => !o);
            if (!dropdownOpen) markAllRead();
          }}
          className="relative flex items-center gap-1.5 px-2.5 py-1 border border-gn-border bg-gn-black hover:border-gn-gold text-xs font-mono text-gn-ivory transition-colors"
          title="Live Order Notifications"
        >
          <span>🔔</span>
          <span className="hidden sm:inline text-[11px] uppercase">Orders</span>
          {unreadCount > 0 && (
            <span className="ml-0.5 px-1.5 py-0.2 bg-red-600 text-white text-[10px] font-bold rounded-full animate-pulse">
              {unreadCount}
            </span>
          )}
        </button>
      </div>

      {/* Live Incoming Order Toast Popup */}
      {activeToast && (
        <div className="w-80 sm:w-96 bg-gn-surface border-2 border-gn-gold shadow-2xl p-4 space-y-2.5 animate-in fade-in slide-in-from-top-2">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
                <span className="text-[10px] font-mono uppercase tracking-widest text-gn-gold font-bold">
                  NEW ORDER • {activeToast.orderNumber}
                </span>
              </div>
              <div className="mt-1 text-sm font-bold text-gn-ivory">
                Ordered {activeToast.customerName} — Please Confirm
              </div>
              <div className="text-xs font-mono text-gn-muted mt-0.5">
                ₹{Math.round(activeToast.totalPaise / 100).toLocaleString('en-IN')} • {activeToast.paymentMethod}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveToast(null)}
              className="text-xs font-mono text-gn-muted hover:text-white px-1"
            >
              ✕
            </button>
          </div>
          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => openOrder(activeToast.orderId)}
              className="flex-1 px-3 py-1.5 bg-gn-gold text-black text-xs font-mono uppercase font-bold hover:bg-gn-gold/90 transition-colors"
            >
              OPEN &amp; SHIP →
            </button>
            <button
              type="button"
              onClick={() => setActiveToast(null)}
              className="px-3 py-1.5 border border-gn-border text-xs font-mono uppercase text-gn-muted hover:text-white"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Notification History Dropdown */}
      {dropdownOpen && (
        <div className="w-80 sm:w-96 bg-gn-surface border border-gn-border shadow-2xl max-h-96 overflow-y-auto">
          <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-gn-border bg-gn-black">
            <span className="text-xs font-mono uppercase tracking-wider text-gn-gold font-bold">
              Live Order Alerts
            </span>
            {notifications.length > 0 && (
              <button
                type="button"
                onClick={() => setNotifications([])}
                className="text-[10px] font-mono uppercase text-gn-muted hover:text-white"
              >
                Clear
              </button>
            )}
          </div>
          {notifications.length === 0 ? (
            <div className="p-4 text-center text-xs font-mono text-gn-muted">
              No new orders in this session yet.
            </div>
          ) : (
            <div className="divide-y divide-gn-border">
              {notifications.map((n) => (
                <button
                  key={n.orderId}
                  type="button"
                  onClick={() => openOrder(n.orderId)}
                  className="w-full text-left px-3.5 py-3 hover:bg-gn-black/60 transition-colors flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="text-xs font-mono font-bold text-gn-ivory">
                      {n.orderNumber} — {n.customerName}
                    </div>
                    <div className="text-[11px] font-mono text-gn-muted mt-0.5">
                      ₹{Math.round(n.totalPaise / 100).toLocaleString('en-IN')} • {n.paymentMethod} •{' '}
                      {new Date(n.ts).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                  <span className="text-[10px] font-mono uppercase text-gn-gold shrink-0">
                    SHIP →
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
