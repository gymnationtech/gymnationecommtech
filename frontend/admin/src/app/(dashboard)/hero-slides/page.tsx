'use client';

import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { apiClient } from '../../../lib/api';

interface HeroSlide {
  id: string;
  heading: string;
  ctaPrimaryHref: string;
  bgType: 'VIDEO' | 'IMAGE';
  bgMedia?: { url: string; publicId: string } | null;
  isActive: boolean;
  sortOrder: number;
}

const CTA_LINK_OPTIONS = [
  { label: 'Supplements Store (/products)', value: '/products' },
  { label: 'Membership Plans (/membership)', value: '/membership' },
  { label: 'About Us (/about)', value: '/about' },
  { label: 'Why GymNation (/why-us)', value: '/why-us' },
  { label: 'Facility Gallery (/gallery)', value: '/gallery' },
  { label: 'Testimonials (/testimonials)', value: '/testimonials' },
  { label: 'FAQ (/faq)', value: '/faq' },
  { label: 'Contact Desk (/contact)', value: '/contact' },
  { label: 'Home Page (/)', value: '/' },
];

export default function HeroSlidesPage() {
  const [slides, setSlides] = useState<HeroSlide[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingSlide, setEditingSlide] = useState<HeroSlide | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [uploadingBg, setUploadingBg] = useState(false);
  const [bgFileName, setBgFileName] = useState('');
  const [productOptions, setProductOptions] = useState<Array<{ label: string; value: string }>>([]);
  const [linkDropdownOpen, setLinkDropdownOpen] = useState(false);
  const [linkSearch, setLinkSearch] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<HeroSlide | null>(null);

  const { register, handleSubmit, reset, watch, setValue } = useForm<any>({
    defaultValues: {
      heading: 'HERO BANNER',
      ctaPrimaryHref: '/products',
      bgMediaUrl: '',
      isActive: true,
      sortOrder: 1,
    },
  });

  const handleCloudinaryUpload = async (file: File) => {
    try {
      setUploadingBg(true);
      const signRes = await apiClient.get('/admin/media/sign?folder=gymnation/hero');
      const { signature, timestamp, apiKey, cloudName, folder } = signRes.data.data;

      const formData = new FormData();
      formData.append('file', file);
      formData.append('api_key', apiKey);
      formData.append('timestamp', String(timestamp));
      formData.append('signature', signature);
      formData.append('folder', folder);

      const uploadRes = await fetch(
        `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
        { method: 'POST', body: formData }
      );
      const uploadJson = await uploadRes.json();
      if (!uploadRes.ok || !uploadJson.secure_url) {
        throw new Error(uploadJson.error?.message || 'Cloudinary upload failed');
      }

      await apiClient
        .post('/admin/media/record', {
          url: uploadJson.secure_url,
          publicId: uploadJson.public_id,
          format: uploadJson.format,
          width: uploadJson.width,
          height: uploadJson.height,
          bytes: uploadJson.bytes,
          folder,
        })
        .catch(() => {});

      setValue('bgMediaUrl', uploadJson.secure_url);
      setBgFileName(file.name);
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Image upload failed' });
    } finally {
      setUploadingBg(false);
    }
  };

  const liveBgMedia = watch('bgMediaUrl');
  const livePrimaryHref = watch('ctaPrimaryHref');

  const fetchSlides = async () => {
    try {
      setLoading(true);
      const res = await apiClient.get('/admin/hero-slides');
      setSlides(res.data?.data || []);
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.response?.data?.message || 'Failed to fetch hero banners' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSlides();
    apiClient
      .get('/admin/products?limit=100')
      .then((res) => {
        const list = res.data?.data;
        if (Array.isArray(list)) {
          setProductOptions(
            list.map((p: any) => ({
              label: `Product: ${p.name} (/products/${p.slug})`,
              value: `/products/${p.slug}`,
            }))
          );
        }
      })
      .catch(() => {});
  }, []);

  const allLinkOptions = [...productOptions, ...CTA_LINK_OPTIONS];
  const filteredLinkOptions = allLinkOptions.filter(
    (opt) =>
      opt.label.toLowerCase().includes(linkSearch.toLowerCase()) ||
      opt.value.toLowerCase().includes(linkSearch.toLowerCase())
  );

  const startEdit = (slide: HeroSlide) => {
    setEditingSlide(slide);
    setIsCreating(false);
    setBgFileName(slide.bgMedia?.url ? slide.bgMedia.url.split('/').pop() || 'Uploaded' : '');
    setLinkDropdownOpen(false);
    setLinkSearch('');
    reset({
      heading: slide.heading || 'HERO BANNER',
      ctaPrimaryHref: slide.ctaPrimaryHref || '/products',
      bgMediaUrl: slide.bgMedia?.url || '',
      isActive: slide.isActive,
      sortOrder: slide.sortOrder,
    });
  };

  const startCreate = () => {
    setEditingSlide(null);
    setIsCreating(true);
    setBgFileName('');
    setLinkDropdownOpen(false);
    setLinkSearch('');
    reset({
      heading: `BANNER ${slides.length + 1}`,
      ctaPrimaryHref: '/products',
      bgMediaUrl: '',
      isActive: true,
      sortOrder: slides.length + 1,
    });
  };

  const onSubmit = async (data: any) => {
    if (!data.bgMediaUrl) {
      setFeedback({ type: 'error', message: 'Please upload a hero banner image first.' });
      return;
    }

    try {
      const selectedOpt = allLinkOptions.find((o) => o.value === data.ctaPrimaryHref);
      const payload = {
        heading: String(data.heading || selectedOpt?.label || 'HERO BANNER').trim().toUpperCase(),
        eyebrow: "SURAT'S FITNESS HUB",
        cursiveWord: '',
        subText: '',
        ctaPrimaryLabel: 'SHOP NOW',
        ctaPrimaryHref: data.ctaPrimaryHref || '/products',
        ctaSecondaryLabel: 'MEMBERSHIP PLANS',
        ctaSecondaryHref: '/membership',
        rightImage: null,
        bgType: 'IMAGE',
        bgMedia: { url: data.bgMediaUrl, publicId: 'hero_bg_' + Date.now() },
        overlayOpacity: 0,
        offerBadgeText: null,
        offerBadgeSubtext: null,
        isActive: Boolean(data.isActive),
        sortOrder: Number(data.sortOrder) || 1,
      };

      if (editingSlide) {
        await apiClient.put(`/admin/hero-slides/${editingSlide.id}`, payload);
        setFeedback({ type: 'success', message: 'Hero banner updated successfully' });
      } else {
        await apiClient.post('/admin/hero-slides', payload);
        setFeedback({ type: 'success', message: 'Hero banner created successfully' });
      }

      setEditingSlide(null);
      setIsCreating(false);
      fetchSlides();
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.response?.data?.message || 'Operation failed' });
    }
  };

  const handleMove = async (index: number, direction: 'UP' | 'DOWN') => {
    const newSlides = [...slides];
    const targetIndex = direction === 'UP' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= newSlides.length) return;

    const temp = newSlides[index];
    newSlides[index] = newSlides[targetIndex];
    newSlides[targetIndex] = temp;

    setSlides(newSlides);
    try {
      await apiClient.patch('/admin/hero-slides/reorder', {
        ids: newSlides.map((s) => s.id),
      });
      setFeedback({ type: 'success', message: 'Banner order updated' });
    } catch {
      fetchSlides();
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await apiClient.delete(`/admin/hero-slides/${deleteTarget.id}`);
      setFeedback({ type: 'success', message: 'Banner deleted' });
      setDeleteTarget(null);
      fetchSlides();
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.response?.data?.message || 'Delete failed' });
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-6 border-b border-gn-border">
        <div>
          <h1 className="text-3xl font-extrabold tracking-wider text-gn-ivory">HERO BANNER MANAGEMENT</h1>
          <p className="text-xs font-mono uppercase tracking-widest text-gn-gold mt-1">
            UPLOAD CLICKABLE HERO BANNER IMAGES WITH EMBEDDED PRODUCT LINKS
          </p>
        </div>
        {!editingSlide && !isCreating && (
          <button
            onClick={startCreate}
            className="mt-4 sm:mt-0 px-4 py-2 bg-gn-maroon hover:bg-gn-maroon-dark text-white border border-gn-maroon text-xs uppercase font-mono tracking-wider transition-colors"
          >
            + ADD HERO BANNER
          </button>
        )}
      </div>

      {feedback && (
        <div
          className={`p-3 text-xs font-mono border ${
            feedback.type === 'success'
              ? 'bg-green-950/40 border-green-800 text-green-300'
              : 'bg-red-950/40 border-red-800 text-red-300'
          }`}
        >
          [{feedback.type.toUpperCase()}]: {feedback.message}
        </div>
      )}

      {/* Clean Banner Upload & Embedded Link Popup Modal */}
      {(editingSlide || isCreating) && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-sm z-50 flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-gn-surface border border-gn-border max-w-3xl w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-6 shadow-2xl relative my-auto">
            <div className="flex items-center justify-between border-b border-gn-border pb-3">
              <span className="font-heading text-xl font-bold text-gn-ivory uppercase">
                {editingSlide ? 'EDIT HERO BANNER' : 'ADD NEW HERO BANNER'}
              </span>
              <button
                type="button"
                onClick={() => {
                  setEditingSlide(null);
                  setIsCreating(false);
                }}
                className="text-zinc-400 hover:text-white text-lg font-mono p-1"
                aria-label="Close"
              >
                ✕
              </button>
            </div>

            {/* Pure Full-Bleed Banner Preview */}
            <div>
              <div className="text-xs font-mono uppercase tracking-widest text-gn-gold mb-2 flex items-center gap-2">
                <span className="w-2 h-2 bg-gn-gold inline-block" />
                <span>LIVE BANNER PREVIEW (NO TEXT OVERLAY — PURE GRAPHIC BANNER)</span>
              </div>
              <div className="relative w-full aspect-[16/6] bg-gn-black border border-gn-border overflow-hidden flex items-center justify-center">
                {liveBgMedia ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={liveBgMedia}
                    alt="Hero Banner Preview"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="text-xs font-mono text-zinc-500 uppercase">
                    Upload wide banner image (Recommended: 1920 × 700 px)
                  </div>
                )}
              </div>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5 pt-2 border-t border-gn-border">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Banner Image Upload */}
                <div className="md:col-span-2">
                  <label className="block text-xs uppercase font-mono tracking-wider text-gn-ivory mb-1 font-bold">
                    BANNER GRAPHIC IMAGE (CLOUDINARY UPLOAD) *
                  </label>
                  <div className="flex items-center gap-3 bg-gn-black border border-gn-border px-3 py-2">
                    <input
                      type="file"
                      accept="image/*"
                      disabled={uploadingBg}
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleCloudinaryUpload(f);
                        e.target.value = '';
                      }}
                      className="text-xs text-zinc-400 file:mr-3 file:py-1.5 file:px-3 file:border-0 file:text-[11px] file:font-mono file:bg-gn-maroon file:text-white file:cursor-pointer cursor-pointer w-full"
                    />
                    {uploadingBg ? (
                      <span className="text-xs font-mono text-gn-gold animate-pulse shrink-0">⏳ Uploading...</span>
                    ) : liveBgMedia ? (
                      <span className="text-xs font-mono text-emerald-400 truncate max-w-[200px]" title={bgFileName || liveBgMedia}>
                        ✓ {bgFileName || 'Uploaded'}
                      </span>
                    ) : null}
                  </div>
                </div>

                {/* Searchable Embedded Link Dropdown */}
                <div className="relative md:col-span-2">
                  <label className="block text-xs uppercase font-mono tracking-wider text-gn-ivory mb-1 font-bold">
                    EMBEDDED LINK ON BANNER CLICK (PRODUCT OR PAGE) *
                  </label>
                  <button
                    type="button"
                    onClick={() => setLinkDropdownOpen((o) => !o)}
                    className="w-full bg-gn-black border border-gn-border px-3 py-2.5 text-sm text-gn-ivory focus:border-gn-maroon focus:outline-none font-mono flex items-center justify-between gap-2 text-left"
                  >
                    <span className="truncate">
                      {allLinkOptions.find((o) => o.value === livePrimaryHref)?.label || livePrimaryHref || 'Select product or page...'}
                    </span>
                    <span className="text-xs text-zinc-400 shrink-0">▼</span>
                  </button>

                  {linkDropdownOpen && (
                    <div className="absolute left-0 right-0 top-full mt-1 z-50 bg-gn-black border border-gn-gold shadow-2xl max-h-60 flex flex-col">
                      <input
                        type="text"
                        value={linkSearch}
                        onChange={(e) => setLinkSearch(e.target.value)}
                        placeholder="Search product name or page..."
                        autoFocus
                        className="w-full bg-gn-surface border-b border-gn-border px-3 py-2 text-xs font-mono text-gn-ivory focus:outline-none"
                      />
                      <div className="overflow-y-auto flex-1 divide-y divide-gn-border/40">
                        {filteredLinkOptions.length === 0 ? (
                          <div className="p-3 text-xs font-mono text-zinc-500 text-center">No matching links</div>
                        ) : (
                          filteredLinkOptions.map((opt) => (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => {
                                setValue('ctaPrimaryHref', opt.value);
                                setLinkDropdownOpen(false);
                                setLinkSearch('');
                              }}
                              className={`w-full text-left px-3 py-2 text-xs font-mono hover:bg-gn-maroon/40 transition-colors ${
                                livePrimaryHref === opt.value ? 'bg-gn-maroon/30 text-gn-gold font-bold' : 'text-gn-ivory'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Admin Reference Label */}
                <div>
                  <label className="block text-xs uppercase font-mono tracking-wider text-gn-ivory mb-1">
                    BANNER TITLE (ADMIN REFERENCE)
                  </label>
                  <input
                    type="text"
                    {...register('heading')}
                    placeholder="e.g. WHEY GOLD LAUNCH BANNER"
                    className="w-full bg-gn-black border border-gn-border px-3 py-2 text-sm text-gn-ivory focus:border-gn-maroon focus:outline-none uppercase"
                  />
                </div>

                {/* Sort Order */}
                <div>
                  <label className="block text-xs uppercase font-mono tracking-wider text-gn-ivory mb-1">
                    DISPLAY ORDER
                  </label>
                  <input
                    type="number"
                    min="1"
                    {...register('sortOrder')}
                    className="w-full bg-gn-black border border-gn-border px-3 py-2 text-sm text-gn-ivory focus:border-gn-maroon focus:outline-none font-mono"
                  />
                </div>

                {/* Active Checkbox */}
                <div className="md:col-span-2 flex items-center gap-3 p-3 bg-gn-black border border-gn-border">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" {...register('isActive')} className="w-4 h-4 accent-gn-maroon" />
                    <span className="text-xs font-mono uppercase text-gn-ivory">ACTIVE ON WEBSITE</span>
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-gn-border">
                <button
                  type="button"
                  onClick={() => {
                    setEditingSlide(null);
                    setIsCreating(false);
                  }}
                  className="px-6 py-2.5 bg-gn-black border border-gn-border text-xs font-mono uppercase text-gn-ivory"
                >
                  CANCEL
                </button>
                <button
                  type="submit"
                  disabled={uploadingBg}
                  className="px-8 py-2.5 bg-gn-maroon hover:bg-gn-maroon-dark text-white font-heading font-bold text-sm tracking-wider uppercase border border-gn-maroon transition-colors disabled:opacity-50"
                >
                  {uploadingBg ? 'UPLOADING...' : 'SAVE HERO BANNER'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Hero Banners Table */}
      <div className="bg-gn-surface border border-gn-border overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs font-mono">
          <thead>
            <tr className="border-b border-gn-border bg-gn-black/80 text-gn-muted uppercase tracking-wider">
              <th className="p-3.5 w-20">ORDER</th>
              <th className="p-3.5">BANNER IMAGE</th>
              <th className="p-3.5">REFERENCE & EMBEDDED LINK</th>
              <th className="p-3.5">STATUS</th>
              <th className="p-3.5 text-right">ACTIONS</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gn-border">
            {loading ? (
              <tr>
                <td colSpan={5} className="p-8 text-center text-gn-muted uppercase">
                  LOADING HERO BANNERS...
                </td>
              </tr>
            ) : slides.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-8 text-center text-gn-muted uppercase">
                  NO HERO BANNERS FOUND. CLICK &quot;+ ADD HERO BANNER&quot; TO UPLOAD ONE.
                </td>
              </tr>
            ) : (
              slides.map((s, index) => (
                <tr key={s.id} className="hover:bg-gn-surface-light/40 transition-colors">
                  <td className="p-3.5 text-gn-gold font-bold">
                    <div className="flex items-center gap-1">
                      <span>#{s.sortOrder}</span>
                      <div className="flex flex-col ml-1">
                        <button
                          disabled={index === 0}
                          onClick={() => handleMove(index, 'UP')}
                          className="text-[9px] hover:text-white disabled:opacity-20"
                        >
                          ▲
                        </button>
                        <button
                          disabled={index === slides.length - 1}
                          onClick={() => handleMove(index, 'DOWN')}
                          className="text-[9px] hover:text-white disabled:opacity-20"
                        >
                          ▼
                        </button>
                      </div>
                    </div>
                  </td>
                  <td className="p-3.5">
                    {s.bgMedia?.url ? (
                      <div className="w-40 aspect-[16/6] bg-gn-black border border-gn-border overflow-hidden">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={s.bgMedia.url} alt={s.heading} className="w-full h-full object-cover" />
                      </div>
                    ) : (
                      <span className="text-zinc-500">No Image</span>
                    )}
                  </td>
                  <td className="p-3.5">
                    <div className="text-gn-ivory font-bold font-heading text-sm uppercase">{s.heading}</div>
                    <div className="text-[11px] text-gn-gold mt-0.5">LINK: {s.ctaPrimaryHref}</div>
                  </td>
                  <td className="p-3.5">
                    {s.isActive ? (
                      <span className="px-2 py-0.5 text-[10px] bg-green-950/60 border border-green-800 text-green-400 font-bold uppercase">
                        Active
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 text-[10px] bg-zinc-900 border border-zinc-700 text-zinc-500 font-bold uppercase">
                        Hidden
                      </span>
                    )}
                  </td>
                  <td className="p-3.5 text-right space-x-2">
                    <button
                      onClick={() => startEdit(s)}
                      className="px-2.5 py-1 bg-gn-black hover:bg-gn-surface border border-gn-border hover:border-gn-gold text-gn-gold text-xs uppercase transition-colors"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => setDeleteTarget(s)}
                      className="px-2.5 py-1 bg-gn-black hover:bg-red-950/60 border border-gn-border hover:border-red-700 text-red-400 text-xs uppercase transition-colors"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4">
          <div className="bg-gn-surface border border-gn-border max-w-sm w-full p-6 space-y-4">
            <div className="font-heading text-xl font-bold text-red-400 uppercase">
              CONFIRM BANNER DELETION
            </div>
            <p className="text-xs text-gn-ivory font-mono">
              Are you sure you want to delete banner &quot;{deleteTarget.heading}&quot;?
            </p>
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-gn-border">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 border border-gn-border hover:border-gn-ivory text-xs font-mono uppercase tracking-wider text-gn-muted hover:text-gn-ivory transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                className="px-4 py-2 bg-red-800 hover:bg-red-700 text-white text-xs font-mono uppercase tracking-wider"
              >
                Delete Banner
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
