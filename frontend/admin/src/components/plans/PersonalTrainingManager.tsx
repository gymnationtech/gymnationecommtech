'use client';

import React, { useEffect, useState } from 'react';
import { apiClient } from '../../lib/api';

interface PTPackage {
  id: string;
  tier: string;
  trainerName: string;
  price1m: number;
  price3m: number;
  price6m: number;
  price12m: number;
  isPopular: boolean;
  sortOrder: number;
  isActive: boolean;
}

const TIERS = ['Diamond', 'Platinum', 'Gold', 'Silver', 'Basic'];

export const PersonalTrainingManager: React.FC = () => {
  const [packages, setPackages] = useState<PTPackage[]>([]);
  const [trainerNames, setTrainerNames] = useState<string[]>([]);
  const [editing, setEditing] = useState<PTPackage | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [tier, setTier] = useState('Diamond');
  const [trainerName, setTrainerName] = useState('');
  const [price1m, setPrice1m] = useState('4999');
  const [price3m, setPrice3m] = useState('13499');
  const [price6m, setPrice6m] = useState('24999');
  const [price12m, setPrice12m] = useState('44999');
  const [isPopular, setIsPopular] = useState(false);
  const [sortOrder, setSortOrder] = useState('1');
  const [isActive, setIsActive] = useState(true);

  const fetchAll = async () => {
    try {
      const [ptRes, trRes] = await Promise.all([
        apiClient.get('/admin/personal-training'),
        apiClient.get('/admin/trainers').catch(() => ({ data: { data: [] } })),
      ]);
      setPackages(ptRes.data?.data || []);
      const names = (trRes.data?.data || []).map((t: any) => t.name).filter(Boolean);
      setTrainerNames(names);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const openCreate = (presetTier = 'Diamond') => {
    setEditing(null);
    setTier(presetTier);
    setTrainerName(trainerNames[0] || '');
    setPrice1m('4999');
    setPrice3m('13499');
    setPrice6m('24999');
    setPrice12m('44999');
    setIsPopular(false);
    setSortOrder(String(packages.length + 1));
    setIsActive(true);
    setShowForm(true);
  };

  const openEdit = (pkg: PTPackage) => {
    setEditing(pkg);
    setTier(pkg.tier);
    setTrainerName(pkg.trainerName);
    setPrice1m(String(pkg.price1m));
    setPrice3m(String(pkg.price3m));
    setPrice6m(String(pkg.price6m));
    setPrice12m(String(pkg.price12m));
    setIsPopular(pkg.isPopular);
    setSortOrder(String(pkg.sortOrder));
    setIsActive(pkg.isActive);
    setShowForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      tier,
      trainerName: trainerName.trim(),
      price1m: Number(price1m) || 0,
      price3m: Number(price3m) || 0,
      price6m: Number(price6m) || 0,
      price12m: Number(price12m) || 0,
      isPopular,
      sortOrder: Number(sortOrder) || 0,
      isActive,
    };

    try {
      if (editing) {
        await apiClient.put(`/admin/personal-training/${editing.id}`, payload);
        setFeedback(`Updated ${tier} PT package.`);
      } else {
        await apiClient.post('/admin/personal-training', payload);
        setFeedback(`Created ${tier} PT package.`);
      }
      setShowForm(false);
      fetchAll();
    } catch {
      setFeedback('Failed to save PT package.');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await apiClient.delete(`/admin/personal-training/${id}`);
      setPackages((prev) => prev.filter((p) => p.id !== id));
    } catch {
      // ignore
    }
  };

  return (
    <div className="mt-12 pt-8 border-t border-gn-border space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-heading text-2xl font-bold uppercase tracking-wider text-gn-ivory">
            Personal Training Packages (Tier-Wise)
          </h2>
          <p className="text-xs font-mono text-gn-muted mt-1">
            Diamond, Platinum, Gold, Silver & Basic tiers with Trainer assignment & 1/3/6/12-month pricing
          </p>
        </div>
        <button
          type="button"
          onClick={() => openCreate('Diamond')}
          className="px-4 py-2 bg-gn-maroon hover:bg-gn-maroon/90 text-white text-xs font-mono uppercase tracking-wider font-bold"
        >
          + Add PT Package
        </button>
      </div>

      {feedback && (
        <div className="px-4 py-2 bg-gn-surface border border-gn-gold text-xs font-mono text-gn-gold">
          {feedback}
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-sm z-50 flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-gn-surface border border-gn-border max-w-2xl w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 shadow-2xl relative my-auto">
            <form onSubmit={handleSave} className="space-y-4">
              <div className="flex items-center justify-between border-b border-gn-border pb-3">
                <div>
                  <span className="font-heading text-xl font-bold text-gn-ivory uppercase">
                    {editing ? `EDIT PT PACKAGE: ${editing.tier} — ${editing.trainerName}` : 'CREATE NEW PT PACKAGE'}
                  </span>
                  <p className="text-[11px] font-mono text-gn-muted mt-0.5">
                    Configure tier, assigned trainer, and 1/3/6/12-month pricing
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="px-4 py-2 border border-gn-border hover:border-gn-ivory text-xs font-mono uppercase tracking-wider text-gn-muted hover:text-gn-ivory transition-colors"
                >
                  Cancel
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-mono uppercase text-gn-ivory mb-1">Tier *</label>
              <select
                value={tier}
                onChange={(e) => setTier(e.target.value)}
                className="w-full bg-gn-black border border-gn-border px-3 py-2 text-sm text-gn-ivory"
              >
                {TIERS.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-mono uppercase text-gn-ivory mb-1">Assigned Trainer *</label>
              <select
                required
                value={trainerName}
                onChange={(e) => setTrainerName(e.target.value)}
                className="w-full bg-gn-black border border-gn-border px-3 py-2 text-sm text-gn-ivory"
              >
                <option value="">-- Select Trainer --</option>
                {trainerName && !trainerNames.includes(trainerName) && (
                  <option value={trainerName}>{trainerName}</option>
                )}
                {trainerNames.map((n) => (
                  <option key={n} value={n}>{n}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-mono uppercase text-gn-ivory mb-1">Sort Order</label>
              <input
                type="number"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                className="w-full bg-gn-black border border-gn-border px-3 py-2 text-sm text-gn-ivory"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-mono uppercase text-gn-gold mb-1">1 Month (₹)</label>
              <input type="number" required value={price1m} onChange={(e) => setPrice1m(e.target.value)} className="w-full bg-gn-black border border-gn-border px-3 py-2 text-sm text-gn-ivory" />
            </div>
            <div>
              <label className="block text-xs font-mono uppercase text-gn-gold mb-1">3 Months (₹)</label>
              <input type="number" required value={price3m} onChange={(e) => setPrice3m(e.target.value)} className="w-full bg-gn-black border border-gn-border px-3 py-2 text-sm text-gn-ivory" />
            </div>
            <div>
              <label className="block text-xs font-mono uppercase text-gn-gold mb-1">6 Months (₹)</label>
              <input type="number" required value={price6m} onChange={(e) => setPrice6m(e.target.value)} className="w-full bg-gn-black border border-gn-border px-3 py-2 text-sm text-gn-ivory" />
            </div>
            <div>
              <label className="block text-xs font-mono uppercase text-gn-gold mb-1">12 Months (₹)</label>
              <input type="number" required value={price12m} onChange={(e) => setPrice12m(e.target.value)} className="w-full bg-gn-black border border-gn-border px-3 py-2 text-sm text-gn-ivory" />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <label className="flex items-center gap-2 text-xs font-mono text-gn-ivory cursor-pointer">
              <input type="checkbox" checked={isPopular} onChange={(e) => setIsPopular(e.target.checked)} />
              Highlight as Popular
            </label>
            <label className="flex items-center gap-2 text-xs font-mono text-gn-ivory cursor-pointer">
              <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
              Active on Website
            </label>
          </div>

              <div className="flex gap-3 pt-2 border-t border-gn-border">
                <button type="submit" className="px-5 py-2 bg-gn-maroon text-white text-xs font-mono uppercase font-bold">
                  {editing ? 'Update PT Package' : 'Save PT Package'}
                </button>
                <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 border border-gn-border text-xs font-mono uppercase text-gn-muted">
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="space-y-6">
        {TIERS.map((tierName) => {
          const tierPackages = packages.filter((p) => p.tier.toLowerCase() === tierName.toLowerCase());
          if (tierPackages.length === 0) return null;
          return (
            <div key={tierName} className="p-5 bg-gn-black/50 border border-gn-border space-y-4">
              <div className="flex items-center justify-between border-b border-gn-border pb-3">
                <div className="flex items-center gap-3">
                  <span className="font-heading text-xl font-bold uppercase text-gn-gold">{tierName} TIER</span>
                  <span className="text-xs font-mono text-gn-muted">({tierPackages.length} {tierPackages.length === 1 ? 'Coach' : 'Coaches'})</span>
                </div>
                <button
                  type="button"
                  onClick={() => openCreate(tierName)}
                  className="px-3 py-1 bg-gn-surface border border-gn-gold/50 hover:border-gn-gold text-xs font-mono text-gn-gold uppercase"
                >
                  + Add Coach to {tierName}
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {tierPackages.map((pkg) => (
                  <div key={pkg.id} className="p-4 bg-gn-surface border border-gn-border space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-mono font-bold text-gn-ivory uppercase">{pkg.trainerName}</span>
                      <span className={`text-[10px] font-mono px-2 py-0.5 uppercase ${pkg.isActive ? 'bg-emerald-950 text-emerald-400' : 'bg-zinc-900 text-zinc-500'}`}>
                        {pkg.isActive ? 'Active' : 'Hidden'}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs font-mono text-zinc-300">
                      <div>1M: ₹{pkg.price1m.toLocaleString('en-IN')}</div>
                      <div>3M: ₹{pkg.price3m.toLocaleString('en-IN')}</div>
                      <div>6M: ₹{pkg.price6m.toLocaleString('en-IN')}</div>
                      <div>12M: ₹{pkg.price12m.toLocaleString('en-IN')}</div>
                    </div>
                    <div className="flex gap-2 pt-1">
                      <button type="button" onClick={() => openEdit(pkg)} className="px-3 py-1 border border-gn-border text-xs font-mono text-gn-gold uppercase">
                        Edit
                      </button>
                      <button type="button" onClick={() => handleDelete(pkg.id)} className="px-3 py-1 border border-gn-border text-xs font-mono text-red-400 uppercase">
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
