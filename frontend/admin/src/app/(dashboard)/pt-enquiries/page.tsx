'use client';

import React, { useEffect, useState } from 'react';
import { apiClient } from '../../../lib/api';
import { useLiveSyncTick } from '../../../components/LiveSyncBridge';

interface PTEnquiryItem {
  id: string;
  name: string;
  phone: string;
  coachName: string;
  tier: string;
  duration: string;
  price: number;
  message?: string | null;
  status: 'NEW' | 'CONTACTED' | 'CONVERTED' | 'CLOSED';
  notes?: string | null;
  createdAt: string;
}

const STATUS_TABS = [
  { label: 'ALL', value: 'ALL' },
  { label: 'NEW', value: 'NEW' },
  { label: 'CONTACTED', value: 'CONTACTED' },
  { label: 'CONVERTED', value: 'CONVERTED' },
  { label: 'CLOSED', value: 'CLOSED' },
];

export default function PTEnquiriesPage() {
  const [enquiries, setEnquiries] = useState<PTEnquiryItem[]>([]);
  const [statusCounts, setStatusCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');

  // Edit Modal State
  const [selectedEnquiry, setSelectedEnquiry] = useState<PTEnquiryItem | null>(null);
  const [editStatus, setEditStatus] = useState<PTEnquiryItem['status']>('NEW');
  const [editNotes, setEditNotes] = useState('');
  const [saving, setSaving] = useState(false);

  // Delete Modal State
  const [deleteTarget, setDeleteTarget] = useState<PTEnquiryItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const fetchEnquiries = async () => {
    try {
      setLoading(true);
      const params: Record<string, string> = {};
      if (statusFilter !== 'ALL') params.status = statusFilter;
      if (search.trim()) params.search = search.trim();

      const res = await apiClient.get('/admin/personal-training/enquiries', { params });
      if (res.data?.success) {
        setEnquiries(res.data.data.enquiries || []);
        setStatusCounts(res.data.data.statusCounts || {});
      }
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Failed to load PT enquiries' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEnquiries();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter, useLiveSyncTick()]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchEnquiries();
  };

  const openEditModal = (item: PTEnquiryItem) => {
    setSelectedEnquiry(item);
    setEditStatus(item.status);
    setEditNotes(item.notes || '');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEnquiry) return;
    try {
      setSaving(true);
      const res = await apiClient.patch(`/admin/personal-training/enquiries/${selectedEnquiry.id}`, {
        status: editStatus,
        notes: editNotes.trim() || null,
      });
      if (res.data?.success) {
        setFeedback({ type: 'success', message: 'PT Enquiry updated successfully' });
        setSelectedEnquiry(null);
        fetchEnquiries();
      }
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.response?.data?.message || err.message || 'Update failed' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      await apiClient.delete(`/admin/personal-training/enquiries/${deleteTarget.id}`);
      setFeedback({ type: 'success', message: 'PT Enquiry deleted' });
      setDeleteTarget(null);
      fetchEnquiries();
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Delete failed' });
    } finally {
      setDeleting(false);
    }
  };

  const getStatusBadge = (status: PTEnquiryItem['status']) => {
    switch (status) {
      case 'NEW':
        return 'bg-amber-950/60 border-amber-700 text-amber-300';
      case 'CONTACTED':
        return 'bg-blue-950/60 border-blue-700 text-blue-300';
      case 'CONVERTED':
        return 'bg-emerald-950/60 border-emerald-700 text-emerald-300';
      case 'CLOSED':
      default:
        return 'bg-zinc-900 border-zinc-700 text-zinc-400';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gn-border pb-4">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-bold text-white uppercase tracking-tight">
            PERSONAL TRAINING ENQUIRIES
          </h1>
          <p className="text-xs font-mono text-gn-muted mt-1">
            Dedicated coach enquiries submitted via Membership PT Package popups
          </p>
        </div>
        <button
          type="button"
          onClick={fetchEnquiries}
          className="px-4 py-2 bg-gn-surface border border-gn-border hover:border-gn-gold text-xs font-mono uppercase text-gn-ivory transition-colors self-start"
        >
          REFRESH
        </button>
      </div>

      {feedback && (
        <div
          className={`p-3 border text-xs font-mono flex items-center justify-between ${
            feedback.type === 'success'
              ? 'bg-emerald-950/50 border-emerald-700 text-emerald-300'
              : 'bg-red-950/50 border-red-700 text-red-300'
          }`}
        >
          <span>{feedback.message}</span>
          <button onClick={() => setFeedback(null)} className="ml-4 font-bold">
            &times;
          </button>
        </div>
      )}

      {/* Status Filter Tabs + Search */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {STATUS_TABS.map((tab) => {
            const count = statusCounts[tab.value] ?? 0;
            const active = statusFilter === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => setStatusFilter(tab.value)}
                className={`px-3 py-1.5 text-xs font-mono uppercase border transition-colors ${
                  active
                    ? 'bg-gn-maroon border-gn-maroon text-white font-bold'
                    : 'bg-gn-surface border-gn-border text-zinc-400 hover:text-white'
                }`}
              >
                {tab.label} ({count})
              </button>
            );
          })}
        </div>

        <form onSubmit={handleSearchSubmit} className="flex gap-2">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, phone, coach..."
            className="bg-gn-black border border-gn-border px-3 py-1.5 text-xs text-gn-ivory focus:outline-none focus:border-gn-gold w-60"
          />
          <button
            type="submit"
            className="px-3.5 py-1.5 bg-gn-gold text-black font-mono font-bold text-xs uppercase"
          >
            SEARCH
          </button>
        </form>
      </div>

      {/* Enquiries Table */}
      <div className="bg-gn-surface border border-gn-border overflow-x-auto">
        {loading ? (
          <div className="p-10 text-center text-xs font-mono text-gn-muted uppercase">
            Loading PT enquiries...
          </div>
        ) : enquiries.length === 0 ? (
          <div className="p-10 text-center text-xs font-mono text-gn-muted uppercase">
            No PT enquiries found.
          </div>
        ) : (
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-gn-border bg-gn-black text-zinc-400 uppercase font-mono">
                <th className="p-3.5">Date</th>
                <th className="p-3.5">Member / Lead</th>
                <th className="p-3.5">Selected Coach &amp; Package</th>
                <th className="p-3.5">Enquiry Message</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gn-border">
              {enquiries.map((item) => (
                <tr key={item.id} className="hover:bg-gn-surface-light/40">
                  <td className="p-3.5 whitespace-nowrap text-zinc-400 font-mono">
                    {new Date(item.createdAt).toLocaleDateString('en-IN', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </td>
                  <td className="p-3.5">
                    <div className="font-bold text-white">{item.name}</div>
                    <a
                      href={`tel:${item.phone}`}
                      className="text-gn-gold hover:underline font-mono text-[11px]"
                    >
                      {item.phone}
                    </a>
                  </td>
                  <td className="p-3.5">
                    <div className="font-bold text-white">Coach {item.coachName}</div>
                    <div className="text-[11px] text-zinc-400 font-mono">
                      {item.tier} &bull; {item.duration} &bull; ₹{Number(item.price || 0).toLocaleString('en-IN')}
                    </div>
                  </td>
                  <td className="p-3.5 max-w-xs">
                    <p className="text-zinc-300 line-clamp-2">{item.message || '—'}</p>
                    {item.notes && (
                      <p className="text-[11px] text-gn-gold mt-1">Note: {item.notes}</p>
                    )}
                  </td>
                  <td className="p-3.5 whitespace-nowrap">
                    <span className={`px-2 py-0.5 text-[10px] font-mono border uppercase ${getStatusBadge(item.status)}`}>
                      {item.status}
                    </span>
                  </td>
                  <td className="p-3.5 text-right whitespace-nowrap space-x-2">
                    <button
                      type="button"
                      onClick={() => openEditModal(item)}
                      className="px-2.5 py-1 bg-gn-black border border-gn-border hover:border-gn-gold text-gn-ivory text-[11px] uppercase font-mono"
                    >
                      UPDATE
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(item)}
                      className="px-2.5 py-1 bg-red-950/60 border border-red-800 hover:bg-red-800 text-red-200 text-[11px] uppercase font-mono"
                    >
                      DELETE
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Edit Modal */}
      {selectedEnquiry && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
          <div className="bg-gn-surface border border-gn-border max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-gn-border pb-3">
              <div>
                <h3 className="font-heading text-lg font-bold text-white uppercase">
                  UPDATE PT ENQUIRY
                </h3>
                <p className="text-[11px] text-gn-gold font-mono">
                  {selectedEnquiry.name} &bull; Coach {selectedEnquiry.coachName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedEnquiry(null)}
                className="text-zinc-400 hover:text-white"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4 text-xs">
              <div>
                <label className="block text-zinc-400 uppercase mb-1">Status</label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as PTEnquiryItem['status'])}
                  className="w-full bg-gn-black border border-gn-border px-3 py-2 text-gn-ivory focus:outline-none focus:border-gn-gold"
                >
                  <option value="NEW">NEW</option>
                  <option value="CONTACTED">CONTACTED</option>
                  <option value="CONVERTED">CONVERTED</option>
                  <option value="CLOSED">CLOSED</option>
                </select>
              </div>

              <div>
                <label className="block text-zinc-400 uppercase mb-1">Staff Follow-up Notes</label>
                <textarea
                  rows={3}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  placeholder="Call outcome, scheduled trial PT slot, discount offered..."
                  className="w-full bg-gn-black border border-gn-border px-3 py-2 text-gn-ivory focus:outline-none focus:border-gn-gold"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-gn-border">
                <button
                  type="button"
                  onClick={() => setSelectedEnquiry(null)}
                  className="px-4 py-2 bg-gn-black border border-gn-border text-zinc-400 uppercase"
                >
                  CANCEL
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 bg-gn-gold text-black font-bold uppercase disabled:opacity-50"
                >
                  {saving ? 'SAVING...' : 'SAVE CHANGES'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      {deleteTarget && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
          <div className="bg-gn-surface border border-gn-border max-w-sm w-full p-6 space-y-4">
            <h3 className="font-heading text-lg font-bold text-red-400 uppercase">
              DELETE PT ENQUIRY?
            </h3>
            <p className="text-xs text-zinc-300">
              Remove PT enquiry from <strong className="text-white">{deleteTarget.name}</strong> for{' '}
              <strong className="text-gn-gold">Coach {deleteTarget.coachName}</strong>?
            </p>
            <div className="flex justify-end gap-2 pt-2 border-t border-gn-border">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 bg-gn-black border border-gn-border text-xs text-zinc-300 uppercase"
              >
                CANCEL
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleDelete}
                className="px-4 py-2 bg-red-800 hover:bg-red-700 text-xs text-white font-bold uppercase"
              >
                {deleting ? 'DELETING...' : 'DELETE'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
