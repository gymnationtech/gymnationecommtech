'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { apiClient } from '../../../lib/api';
import { StarIcon, TrashIcon } from '../../../components/common/Icons';

interface AdminReviewItem {
  id: string;
  productId: string;
  reviewerName: string;
  rating: number;
  title?: string | null;
  comment: string;
  isVerified: boolean;
  createdAt: string;
  product?: {
    id: string;
    name: string;
    slug: string;
    images?: any[];
  };
  customer?: {
    id: string;
    name: string;
    email: string;
  } | null;
}

interface ProductOption {
  id: string;
  name: string;
}

interface ReviewStats {
  totalReviews: number;
  avgRating: number;
  fiveStarCount: number;
  verifiedCount: number;
}

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState<AdminReviewItem[]>([]);
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [stats, setStats] = useState<ReviewStats>({
    totalReviews: 0,
    avgRating: 0,
    fiveStarCount: 0,
    verifiedCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [selectedProductId, setSelectedProductId] = useState('');
  const [selectedRating, setSelectedRating] = useState<number>(0);
  const [search, setSearch] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchReviews = useCallback(async () => {
    try {
      setLoading(true);
      const params: Record<string, string | number> = {};
      if (selectedProductId) params.productId = selectedProductId;
      if (selectedRating > 0) params.rating = selectedRating;
      if (search.trim()) params.search = search.trim();

      const res = await apiClient.get('/admin/reviews', { params });
      if (res.data?.success && res.data.data) {
        setReviews(res.data.data.reviews || []);
        if (Array.isArray(res.data.data.products)) {
          setProducts(res.data.data.products);
        }
        if (res.data.data.stats) {
          setStats(res.data.data.stats);
        }
      }
    } catch (err: any) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Failed to load product reviews',
      });
    } finally {
      setLoading(false);
    }
  }, [selectedProductId, selectedRating, search]);

  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this customer review permanently?')) return;
    try {
      setDeletingId(id);
      await apiClient.delete(`/admin/reviews/${id}`);
      setReviews((prev) => prev.filter((r) => r.id !== id));
      setFeedback({ type: 'success', message: 'Review deleted successfully.' });
    } catch (err: any) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Failed to delete review',
      });
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-gn-border pb-5">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="font-heading text-3xl font-extrabold tracking-wider uppercase text-gn-ivory">
              PRODUCT REVIEWS
            </h1>
            <span className="text-xs font-mono uppercase bg-emerald-950/50 text-emerald-400 px-2.5 py-1 border border-emerald-800/70">
              {stats.totalReviews} TOTAL
            </span>
          </div>
          <p className="text-xs text-gn-muted font-mono uppercase tracking-widest mt-1">
            CUSTOMER RATINGS, VERIFIED BUYER REVIEWS &amp; MODERATION
          </p>
        </div>

        <button
          onClick={() => fetchReviews()}
          className="px-4 py-2 border border-gn-border text-xs uppercase font-mono tracking-wider text-gn-ivory hover:border-gn-gold transition-colors self-start sm:self-auto"
        >
          REFRESH
        </button>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-gn-surface border border-gn-border p-4">
          <div className="text-[11px] font-mono uppercase text-gn-muted">AVERAGE RATING</div>
          <div className="flex items-center gap-2 mt-1">
            <span className="font-heading text-2xl font-extrabold text-gn-ivory">
              {stats.totalReviews > 0 ? stats.avgRating.toFixed(1) : '0.0'}
            </span>
            <StarIcon className="w-5 h-5 text-emerald-400" />
          </div>
        </div>
        <div className="bg-gn-surface border border-gn-border p-4">
          <div className="text-[11px] font-mono uppercase text-gn-muted">TOTAL REVIEWS</div>
          <div className="font-heading text-2xl font-extrabold text-gn-gold mt-1">
            {stats.totalReviews}
          </div>
        </div>
        <div className="bg-gn-surface border border-gn-border p-4">
          <div className="text-[11px] font-mono uppercase text-gn-muted">5-STAR REVIEWS</div>
          <div className="font-heading text-2xl font-extrabold text-emerald-400 mt-1">
            {stats.fiveStarCount}
          </div>
        </div>
        <div className="bg-gn-surface border border-gn-border p-4">
          <div className="text-[11px] font-mono uppercase text-gn-muted">VERIFIED BUYERS</div>
          <div className="font-heading text-2xl font-extrabold text-sky-400 mt-1">
            {stats.verifiedCount}
          </div>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-3.5 border text-xs font-mono uppercase tracking-wider flex justify-between items-center ${
            feedback.type === 'success'
              ? 'bg-emerald-950/40 border-emerald-800 text-emerald-300'
              : 'bg-red-950/40 border-red-800 text-red-300'
          }`}
        >
          <span>{feedback.message}</span>
          <button onClick={() => setFeedback(null)} className="underline hover:text-white">
            DISMISS
          </button>
        </div>
      )}

      {/* Filter Bar */}
      <div className="bg-gn-surface border border-gn-border p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="SEARCH BY CUSTOMER, PRODUCT, COMMENT..."
            className="w-full bg-gn-black border border-gn-border px-3 py-2 text-xs font-mono text-gn-ivory placeholder-zinc-500 focus:outline-none focus:border-gn-gold"
          />

          <select
            value={selectedProductId}
            onChange={(e) => setSelectedProductId(e.target.value)}
            className="w-full bg-gn-black border border-gn-border px-3 py-2 text-xs font-mono uppercase text-gn-ivory focus:outline-none focus:border-gn-gold"
          >
            <option value="">ALL PRODUCTS</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          <select
            value={selectedRating}
            onChange={(e) => setSelectedRating(Number(e.target.value))}
            className="w-full bg-gn-black border border-gn-border px-3 py-2 text-xs font-mono uppercase text-gn-ivory focus:outline-none focus:border-gn-gold"
          >
            <option value={0}>ALL STAR RATINGS</option>
            <option value={5}>5 ★ STARS ONLY</option>
            <option value={4}>4 ★ STARS ONLY</option>
            <option value={3}>3 ★ STARS ONLY</option>
            <option value={2}>2 ★ STARS ONLY</option>
            <option value={1}>1 ★ STAR ONLY</option>
          </select>
        </div>

        {/* Quick Star Filter Pills */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-[10px] font-mono uppercase text-gn-muted mr-1">STAR FILTER:</span>
          {[0, 5, 4, 3, 2, 1].map((star) => {
            const active = selectedRating === star;
            return (
              <button
                key={star}
                type="button"
                onClick={() => setSelectedRating(star)}
                className={`px-2.5 py-1 text-[11px] font-mono uppercase border inline-flex items-center gap-1 transition-colors ${
                  active
                    ? 'bg-emerald-950/60 border-emerald-500 text-emerald-300 font-bold'
                    : 'bg-gn-black border-gn-border text-zinc-400 hover:border-gn-gold hover:text-white'
                }`}
              >
                {star === 0 ? (
                  <span>ALL</span>
                ) : (
                  <>
                    <span>{star}</span>
                    <StarIcon className="w-3 h-3 text-emerald-400" />
                  </>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Reviews Table */}
      <div className="border border-gn-border bg-gn-surface overflow-x-auto">
        <table className="w-full table-fixed min-w-[760px] xl:min-w-0 text-left border-collapse">
          <thead>
            <tr className="border-b border-gn-border bg-gn-black/80 text-[10px] font-mono uppercase tracking-wider text-gn-muted">
              <th className="px-3 py-3 w-[20%]">PRODUCT</th>
              <th className="px-2.5 py-3 w-[13%]">RATING</th>
              <th className="px-2.5 py-3 w-[18%]">CUSTOMER</th>
              <th className="px-2.5 py-3 w-[31%]">REVIEW COMMENT</th>
              <th className="px-2.5 py-3 w-[10%]">DATE</th>
              <th className="px-2.5 py-3 text-center w-[8%]">ACTION</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gn-border text-xs">
            {loading ? (
              <tr>
                <td colSpan={6} className="p-10 text-center text-gn-muted font-mono uppercase tracking-widest">
                  LOADING REVIEWS...
                </td>
              </tr>
            ) : reviews.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-10 text-center text-gn-muted font-mono uppercase tracking-widest">
                  NO REVIEWS MATCHING CURRENT FILTERS.
                </td>
              </tr>
            ) : (
              reviews.map((rev) => {
                const imgUrl = Array.isArray(rev.product?.images) ? rev.product?.images[0]?.url : null;
                return (
                  <tr key={rev.id} className="hover:bg-gn-black/40 transition-colors align-top">
                    {/* Product */}
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        {imgUrl && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={imgUrl}
                            alt={rev.product?.name || 'Product'}
                            className="w-9 h-9 object-contain bg-white p-0.5 shrink-0 border border-gn-border"
                          />
                        )}
                        <span className="font-bold text-gn-ivory truncate text-xs" title={rev.product?.name}>
                          {rev.product?.name || 'Product'}
                        </span>
                      </div>
                    </td>

                    {/* Green Stars */}
                    <td className="px-2.5 py-3">
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <StarIcon
                            key={s}
                            className={`w-3.5 h-3.5 ${
                              s <= rev.rating ? 'text-emerald-400' : 'text-zinc-700'
                            }`}
                          />
                        ))}
                      </div>
                      <div className="text-[10px] font-mono text-emerald-400 font-bold mt-1">
                        {rev.rating} / 5 STARS
                      </div>
                    </td>

                    {/* Customer */}
                    <td className="px-2.5 py-3">
                      <div className="font-bold text-gn-ivory uppercase truncate text-xs">
                        {rev.customer?.name || rev.reviewerName}
                      </div>
                      {rev.customer?.email && (
                        <div className="text-[10px] font-mono text-zinc-400 truncate mt-0.5">
                          {rev.customer.email}
                        </div>
                      )}
                      {rev.isVerified ? (
                        <span className="inline-block mt-1 px-1.5 py-0.5 text-[9px] font-mono uppercase bg-emerald-950/60 border border-emerald-700 text-emerald-400">
                          ✓ VERIFIED BUYER
                        </span>
                      ) : (
                        <span className="inline-block mt-1 text-[9px] font-mono uppercase text-zinc-500">
                          REGISTERED USER
                        </span>
                      )}
                    </td>

                    {/* Comment */}
                    <td className="px-2.5 py-3">
                      {rev.title && (
                        <div className="font-bold text-gn-gold text-xs mb-0.5 truncate" title={rev.title}>
                          {rev.title}
                        </div>
                      )}
                      <p className="text-zinc-300 text-xs leading-relaxed line-clamp-3" title={rev.comment}>
                        {rev.comment}
                      </p>
                    </td>

                    {/* Date */}
                    <td className="px-2.5 py-3 font-mono text-[11px] text-zinc-400 whitespace-nowrap">
                      {new Date(rev.createdAt).toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>

                    {/* Delete */}
                    <td className="px-2.5 py-3 text-center">
                      <button
                        type="button"
                        disabled={deletingId === rev.id}
                        onClick={() => handleDelete(rev.id)}
                        className="p-1.5 bg-gn-black border border-gn-border text-zinc-400 hover:text-red-400 hover:border-red-500 transition-colors disabled:opacity-40"
                        title="Delete Review"
                      >
                        <TrashIcon className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
