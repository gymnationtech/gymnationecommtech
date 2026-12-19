'use client';

import React from 'react';
import { Sidebar } from '../../components/layout/Sidebar';
import { useAuth } from '../../context/AuthContext';
import { LiveSyncBridge } from '../../components/LiveSyncBridge';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-gn-black text-gn-ivory">
        <div className="border border-gn-border bg-gn-surface p-8 max-w-sm text-center">
          <div className="font-heading text-xl font-bold tracking-wider mb-2">INITIALIZING CONSOLE</div>
          <p className="text-xs text-gn-muted font-mono tracking-widest uppercase">
            VERIFYING CREDENTIALS...
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    return null; // Will redirect via AuthContext
  }

  return (
    <div className="min-h-screen bg-gn-black text-gn-ivory flex flex-col lg:flex-row w-full">
      <LiveSyncBridge />
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0 w-full">
        <main className="flex-1 p-3 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
