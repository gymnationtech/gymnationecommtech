'use client';

import React, { useEffect, useState } from 'react';
import { apiClient } from '../../../lib/api';

interface CustomerItem {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  createdAt: string;
  _count?: {
    orders: number;
  };
}

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState<CustomerItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const fetchCustomers = async (targetPage = page, targetSearch = search) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('page', String(targetPage));
      params.set('limit', '20');
      if (targetSearch.trim()) params.set('search', targetSearch.trim());

      const res = await apiClient.get(`/admin/customers?${params.toString()}`);
      const data = res.data?.data;
      setCustomers(data?.customers || []);
      setTotalPages(data?.totalPages || 1);
      setTotalCount(data?.totalCount || 0);
    } catch {
      setCustomers([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers(page, search);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchCustomers(1, search);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gn-border pb-4">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-bold uppercase tracking-wider text-gn-ivory">
            REGISTERED <span className="text-gn-gold">CUSTOMERS</span>
          </h1>
          <p className="text-xs font-mono uppercase tracking-wider text-gn-muted mt-1">
            WEBSITE SIGNUPS &amp; CUSTOMER ACCOUNTS ({totalCount} TOTAL)
          </p>
        </div>
      </div>

      {/* Search Bar */}
      <form onSubmit={handleSearchSubmit} className="flex flex-wrap gap-2 bg-gn-surface p-3.5 border border-gn-border">
        <input
          type="text"
          placeholder="SEARCH BY NAME, EMAIL, OR PHONE..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 min-w-[200px] bg-gn-black border border-gn-border px-3 py-2 text-xs font-mono uppercase text-gn-ivory placeholder-zinc-600 focus:outline-none focus:border-gn-gold"
        />
        <button
          type="submit"
          className="px-4 py-2 bg-gn-maroon hover:bg-gn-maroon/80 text-gn-ivory font-heading font-bold text-xs tracking-wider uppercase transition-colors"
        >
          SEARCH
        </button>
        {search && (
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setPage(1);
              fetchCustomers(1, '');
            }}
            className="px-3 py-2 border border-gn-border text-xs font-mono uppercase text-gn-muted hover:text-white"
          >
            CLEAR
          </button>
        )}
      </form>

      {/* Customers List */}
      <div className="border border-gn-border bg-gn-surface">
        {/* Mobile Cards */}
        <div className="md:hidden divide-y divide-gn-border">
          {loading ? (
            <div className="p-8 text-center text-gn-muted font-mono uppercase text-xs tracking-widest">
              LOADING CUSTOMERS...
            </div>
          ) : customers.length === 0 ? (
            <div className="p-8 text-center text-gn-muted font-mono uppercase text-xs tracking-widest">
              NO REGISTERED CUSTOMERS FOUND.
            </div>
          ) : (
            customers.map((c) => {
              const joined = new Date(c.createdAt).toLocaleDateString('en-IN', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
              });
              return (
                <div key={c.id} className="p-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-bold text-sm text-gn-ivory uppercase">{c.name}</div>
                    <span className="px-2 py-0.5 text-[10px] font-mono bg-gn-black border border-gn-border text-gn-gold">
                      {c._count?.orders ?? 0} ORDERS
                    </span>
                  </div>
                  <div className="text-xs font-mono text-zinc-300 break-all">{c.email}</div>
                  <div className="flex items-center justify-between text-[11px] font-mono text-zinc-400">
                    <span>{c.phone || 'No phone'}</span>
                    <span>Joined {joined}</span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block w-full overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-gn-border bg-gn-black/80 text-[10px] font-mono uppercase tracking-wider text-gn-muted">
                <th className="px-4 py-3">CUSTOMER NAME</th>
                <th className="px-4 py-3">EMAIL</th>
                <th className="px-4 py-3">PHONE</th>
                <th className="px-4 py-3 text-center">ORDERS</th>
                <th className="px-4 py-3 text-right">REGISTERED ON</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gn-border text-xs">
              {loading ? (
                <tr>
                  <td colSpan={5} className="p-10 text-center text-gn-muted font-mono uppercase tracking-widest">
                    LOADING CUSTOMERS...
                  </td>
                </tr>
              ) : customers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-10 text-center text-gn-muted font-mono uppercase tracking-widest">
                    NO REGISTERED CUSTOMERS FOUND.
                  </td>
                </tr>
              ) : (
                customers.map((c) => {
                  const joined = new Date(c.createdAt).toLocaleDateString('en-IN', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                  });
                  return (
                    <tr key={c.id} className="hover:bg-gn-black/40 transition-colors">
                      <td className="px-4 py-3 font-bold text-gn-ivory uppercase">{c.name}</td>
                      <td className="px-4 py-3 font-mono text-zinc-300">{c.email}</td>
                      <td className="px-4 py-3 font-mono text-zinc-400">{c.phone || '-'}</td>
                      <td className="px-4 py-3 text-center">
                        <span className="inline-block px-2.5 py-0.5 text-[10px] font-mono bg-gn-black border border-gn-border text-gn-gold font-bold">
                          {c._count?.orders ?? 0}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-zinc-400 whitespace-nowrap">
                        {joined}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="p-4 border-t border-gn-border flex items-center justify-between bg-gn-black/40">
            <span className="text-xs font-mono uppercase text-gn-muted">
              PAGE {page} OF {totalPages} ({totalCount} CUSTOMERS)
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage(page - 1)}
                className="px-3 py-1 bg-gn-surface border border-gn-border text-xs font-mono uppercase text-gn-ivory disabled:opacity-30 hover:border-gn-gold"
              >
                PREV
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage(page + 1)}
                className="px-3 py-1 bg-gn-surface border border-gn-border text-xs font-mono uppercase text-gn-ivory disabled:opacity-30 hover:border-gn-gold"
              >
                NEXT
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
