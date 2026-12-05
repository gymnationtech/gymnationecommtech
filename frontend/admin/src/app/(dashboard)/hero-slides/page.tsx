'use client';

import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { apiClient } from '../../../lib/api';

interface HeroSlide {
  id: string;
  eyebrow: string;
  heading: string;
  cursiveWord: string;
  subText: string;
  ctaPrimaryLabel: string;
  ctaPrimaryHref: string;
  ctaSecondaryLabel: string;
  ctaSecondaryHref: string;
  rightImage?: { url: string; publicId: string; alt?: string } | null;
  bgType: 'VIDEO' | 'IMAGE';
  bgMedia?: { url: string; publicId: string } | null;
  overlayOpacity: number;
  offerBadgeText?: string | null;
  offerBadgeSubtext?: string | null;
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
  { label: 'User Login (/login)', value: '/login' },
  { label: 'Create Account (/signup)', value: '/signup' },
  { label: 'Home Page (/)', value: '/' },
];

export default function HeroSlidesPage() {
  const [slides, setSlides] = useState<HeroSlide[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingSlide, setEditingSlide] = useState<HeroSlide | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [uploadingRight, setUploadingRight] = useState(false);
  const [uploadingBg, setUploadingBg] = useState(false);
  const [rightFileName, setRightFileName] = useState('');
  const [bgFileName, setBgFileName] = useState('');
  const [productOptions, setProductOptions] = useState<Array<{ label: string; value: string }>>([]);
  const [primaryDropdownOpen, setPrimaryDropdownOpen] = useState(false);
  const [primarySearch, setPrimarySearch] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<HeroSlide | null>(null);

  const { register, handleSubmit, reset, watch, setValue } = useForm<any>({
    defaultValues: {
      eyebrow: "SURAT'S FITNESS HUB",
      heading: 'DISCIPLINE BUILDS',
      cursiveWord: 'Freedom',
      subText: 'Stronger people. A stronger tomorrow.',
      ctaPrimaryLabel: 'SHOP NOW',
      ctaPrimaryHref: '/products',
      ctaSecondaryLabel: 'JOIN MEMBERSHIP',
      ctaSecondaryHref: '/membership',
      rightImageUrl: '',
      bgType: 'IMAGE',
      bgMediaUrl: '',
      overlayOpacity: 0.55,
      offerBadgeText: '',
      offerBadgeSubtext: '',
      isActive: true,
      sortOrder: 1,
    },
  });

  const handleCloudinaryUpload = async (
    file: File,
    targetField: 'rightImageUrl' | 'bgMediaUrl',
    isVideo = false
  ) => {
    const setBusy = targetField === 'rightImageUrl' ? setUploadingRight : setUploadingBg;
    try {
      setBusy(true);
      const signRes = await apiClient.get('/admin/media/sign?folder=gymnation/hero');
      const { signature, timestamp, apiKey, cloudName, folder } = signRes.data.data;

      const formData = new FormData();
      formData.append('file', file);
      formData.append('api_key', apiKey);
      formData.append('timestamp', String(timestamp));
      formData.append('signature', signature);
      formData.append('folder', folder);

      const resourceType = isVideo ? 'video' : 'image';
      const uploadRes = await fetch(
        `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`,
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

      setValue(targetField, uploadJson.secure_url);
      if (targetField === 'rightImageUrl') setRightFileName(file.name);
      if (targetField === 'bgMediaUrl') setBgFileName(file.name);
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Upload failed' });
    } finally {
      setBusy(false);
    }
  };

  // Watch values for LIVE PREVIEW
  const liveEyebrow = watch('eyebrow');
  const liveHeading = watch('heading');
  const liveCursiveWord = watch('cursiveWord');
  const liveSubText = watch('subText');
  const liveCtaPrimary = watch('ctaPrimaryLabel');
  const liveCtaSecondary = watch('ctaSecondaryLabel');
  const liveRightImage = watch('rightImageUrl');
  const liveBgType = watch('bgType');
  const liveBgMedia = watch('bgMediaUrl');
  const liveOverlay = watch('overlayOpacity');
  const liveBadgeText = watch('offerBadgeText');
  const liveBadgeSubtext = watch('offerBadgeSubtext');

  const fetchSlides = async () => {
    try {
      setLoading(true);
      const res = await apiClient.get('/admin/hero-slides');
      setSlides(res.data.data);
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Failed to fetch hero slides' });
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

  const allPrimaryOptions = [...productOptions, ...CTA_LINK_OPTIONS];
  const filteredPrimaryOptions = allPrimaryOptions.filter(
    (opt) =>
      opt.label.toLowerCase().includes(primarySearch.toLowerCase()) ||
      opt.value.toLowerCase().includes(primarySearch.toLowerCase())
  );
  const livePrimaryHref = watch('ctaPrimaryHref');

  const startEdit = (slide: HeroSlide) => {
    setEditingSlide(slide);
    setIsCreating(false);
    setRightFileName(slide.rightImage?.url ? slide.rightImage.url.split('/').pop() || 'Uploaded' : '');
    setBgFileName(slide.bgMedia?.url ? slide.bgMedia.url.split('/').pop() || 'Uploaded' : '');
    setPrimaryDropdownOpen(false);
    setPrimarySearch('');
    reset({
      eyebrow: slide.eyebrow,
      heading: slide.heading,
      cursiveWord: slide.cursiveWord,
      subText: slide.subText,
      ctaPrimaryLabel: slide.ctaPrimaryLabel,
      ctaPrimaryHref: slide.ctaPrimaryHref,
      ctaSecondaryLabel: slide.ctaSecondaryLabel,
      ctaSecondaryHref: slide.ctaSecondaryHref,
      rightImageUrl: slide.rightImage?.url || '',
      bgType: slide.bgType,
      bgMediaUrl: slide.bgMedia?.url || '',
      overlayOpacity: slide.overlayOpacity,
      offerBadgeText: slide.offerBadgeText || '',
      offerBadgeSubtext: slide.offerBadgeSubtext || '',
      isActive: slide.isActive,
      sortOrder: slide.sortOrder,
    });
  };

  const startCreate = () => {
    setEditingSlide(null);
    setIsCreating(true);
    setRightFileName('');
    setBgFileName('');
    setPrimaryDropdownOpen(false);
    setPrimarySearch('');
    reset({
      eyebrow: "SURAT'S FITNESS HUB",
      heading: 'DISCIPLINE BUILDS',
      cursiveWord: 'Freedom',
      subText: 'Stronger people. A stronger tomorrow.',
      ctaPrimaryLabel: 'SHOP NOW',
      ctaPrimaryHref: '/products',
      ctaSecondaryLabel: 'MEMBERSHIP PLANS',
      ctaSecondaryHref: '/membership',
      rightImageUrl: '',
      bgType: 'IMAGE',
      bgMediaUrl: '',
      overlayOpacity: 0.55,
      offerBadgeText: '',
      offerBadgeSubtext: '',
      isActive: true,
      sortOrder: slides.length + 1,
    });
  };

  const onSubmit = async (data: any) => {
    try {
      const payload = {
        eyebrow: String(data.eyebrow || '').trim().toUpperCase(),
        heading: String(data.heading || '').trim().toUpperCase(),
        cursiveWord: String(data.cursiveWord || '').trim().toUpperCase(),
        subText: String(data.subText || '').trim().toUpperCase(),
        ctaPrimaryLabel: String(data.ctaPrimaryLabel || '').trim().toUpperCase(),
        ctaPrimaryHref: data.ctaPrimaryHref,
        ctaSecondaryLabel: String(data.ctaSecondaryLabel || '').trim().toUpperCase(),
        ctaSecondaryHref: data.ctaSecondaryHref,
        rightImage: data.rightImageUrl
          ? { url: data.rightImageUrl, publicId: 'hero_right_' + Date.now(), alt: String(data.heading || '').trim().toUpperCase() }
          : null,
        bgType: data.bgType,
        bgMedia: data.bgMediaUrl
          ? { url: data.bgMediaUrl, publicId: 'hero_bg_' + Date.now() }
          : null,
        overlayOpacity: Number(data.overlayOpacity),
        offerBadgeText: data.offerBadgeText ? String(data.offerBadgeText).trim().toUpperCase() : null,
        offerBadgeSubtext: data.offerBadgeSubtext ? String(data.offerBadgeSubtext).trim().toUpperCase() : null,
        isActive: Boolean(data.isActive),
        sortOrder: Number(data.sortOrder) || 1,
      };

      if (editingSlide) {
        await apiClient.put(`/admin/hero-slides/${editingSlide.id}`, payload);
        setFeedback({ type: 'success', message: 'Hero slide updated successfully' });
      } else {
        await apiClient.post('/admin/hero-slides', payload);
        setFeedback({ type: 'success', message: 'Hero slide created successfully' });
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
      setFeedback({ type: 'success', message: 'Slide sequence updated' });
    } catch {
      fetchSlides();
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await apiClient.delete(`/admin/hero-slides/${deleteTarget.id}`);
      setFeedback({ type: 'success', message: 'Slide deleted' });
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
          <h1 className="text-3xl font-extrabold tracking-wider text-gn-ivory">HERO SLIDER MANAGEMENT</h1>
          <p className="text-xs font-mono uppercase tracking-widest text-gn-gold mt-1">
            FULL-SCREEN CINEMATIC HERO WITH LIVE WEBSITE PREVIEW
          </p>
        </div>
        {!editingSlide && !isCreating && (
          <button
            onClick={startCreate}
            className="mt-4 sm:mt-0 px-4 py-2 bg-gn-maroon hover:bg-gn-maroon-dark text-white border border-gn-maroon text-xs uppercase font-mono tracking-wider transition-colors"
          >
            + ADD HERO SLIDE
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

      {/* Editor & Live Preview Popup Modal */}
      {(editingSlide || isCreating) && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-sm z-50 flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-gn-surface border border-gn-border max-w-4xl w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-6 shadow-2xl relative my-auto">
            <div className="flex items-center justify-between border-b border-gn-border pb-3">
              <span className="font-heading text-xl font-bold text-gn-ivory uppercase">
                {editingSlide ? `EDIT BANNER: ${editingSlide.heading}` : 'ADD NEW HERO BANNER'}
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

          {/* LIVE PREVIEW COMPONENT */}
          <div>
            <div className="text-xs font-mono uppercase tracking-widest text-gn-gold mb-2 flex items-center gap-2">
              <span className="w-2 h-2 bg-gn-gold inline-block" />
              <span>LIVE WEBSITE HERO PREVIEW (MIMICS WEBSITE INTERFACE)</span>
            </div>
            <div className="relative w-full aspect-[16/8] sm:aspect-[16/7] bg-gn-black border border-gn-border overflow-hidden">
              {/* Background Media */}
              {liveBgType === 'VIDEO' ? (
                <video
                  src={liveBgMedia || '/video.mp4'}
                  autoPlay
                  loop
                  muted
                  playsInline
                  className="absolute inset-0 w-full h-full object-cover"
                />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={liveBgMedia || 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?q=80&w=1600'}
                  alt="Background"
                  className="absolute inset-0 w-full h-full object-cover"
                />
              )}

              {/* Dynamic Overlay Opacity Tint */}
              <div
                className="absolute inset-0 bg-black transition-opacity duration-150"
                style={{ opacity: Number(liveOverlay) }}
              />

              {/* Hero Content Overlay */}
              <div className="relative z-10 h-full w-full p-6 sm:p-10 flex items-center justify-between">
                {/* Left Text */}
                <div className="max-w-xl space-y-3">
                  <div className="text-[10px] sm:text-xs font-mono tracking-widest uppercase text-gn-gold">
                    {liveEyebrow}
                  </div>
                  <h2 className="text-2xl sm:text-4xl md:text-5xl font-extrabold text-gn-ivory leading-none">
                    {liveHeading}{' '}
                    <span className="font-serif italic font-normal text-gn-gold capitalize">
                      {liveCursiveWord}
                    </span>
                  </h2>
                  <p className="text-xs sm:text-sm text-gn-ivory/80 leading-relaxed font-sans max-w-md">
                    {liveSubText}
                  </p>
                  <div className="flex items-center gap-3 pt-2">
                    <span className="px-4 py-2 bg-gn-maroon text-white font-heading font-bold text-xs uppercase tracking-wider">
                      {liveCtaPrimary || 'ACTION'}
                    </span>
                    <span className="px-4 py-2 bg-transparent border border-gn-ivory/60 text-gn-ivory font-heading font-bold text-xs uppercase tracking-wider">
                      {liveCtaSecondary || 'LEARN MORE'}
                    </span>
                  </div>
                </div>

                {/* Right Image Cutout & Offer Badge */}
                <div className="relative hidden md:block w-72 h-full">
                  {liveRightImage && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={liveRightImage}
                      alt="Hero Athlete"
                      className="absolute bottom-0 right-0 max-h-full object-contain"
                    />
                  )}
                  {liveBadgeText && (
                    <div className="absolute top-4 right-0 p-3 bg-gn-surface/95 border-2 border-gn-gold shadow-xl text-center">
                      <div className="font-heading text-lg font-bold text-gn-gold leading-none">
                        {liveBadgeText}
                      </div>
                      {liveBadgeSubtext && (
                        <div className="text-[9px] font-mono uppercase tracking-wider text-gn-ivory mt-0.5">
                          {liveBadgeSubtext}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Edit Form */}
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 pt-4 border-t border-gn-border">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs uppercase font-mono tracking-wider text-gn-ivory mb-1">
                  EYEBROW TEXT
                </label>
                <input
                  type="text"
                  {...register('eyebrow')}
                  className="w-full bg-gn-black border border-gn-border px-3 py-2 text-sm text-gn-ivory focus:border-gn-maroon focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs uppercase font-mono tracking-wider text-gn-ivory mb-1">
                  PRIMARY HEADING
                </label>
                <input
                  type="text"
                  {...register('heading')}
                  className="w-full bg-gn-black border border-gn-border px-3 py-2 text-sm text-gn-ivory focus:border-gn-maroon focus:outline-none font-heading text-base"
                />
              </div>

              <div>
                <label className="block text-xs uppercase font-mono tracking-wider text-gn-ivory mb-1">
                  CURSIVE ACCENT WORD
                </label>
                <input
                  type="text"
                  {...register('cursiveWord')}
                  className="w-full bg-gn-black border border-gn-border px-3 py-2 text-sm text-gn-gold focus:border-gn-maroon focus:outline-none font-serif italic text-base"
                />
              </div>

              <div className="md:col-span-3">
                <label className="block text-xs uppercase font-mono tracking-wider text-gn-ivory mb-1">
                  SUBTEXT / DESCRIPTION
                </label>
                <input
                  type="text"
                  {...register('subText')}
                  className="w-full bg-gn-black border border-gn-border px-3 py-2 text-sm text-gn-ivory focus:border-gn-maroon focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs uppercase font-mono tracking-wider text-gn-ivory mb-1">
                  PRIMARY CTA LABEL
                </label>
                <input
                  type="text"
                  {...register('ctaPrimaryLabel')}
                  className="w-full bg-gn-black border border-gn-border px-3 py-2 text-sm text-gn-ivory focus:border-gn-maroon focus:outline-none"
                />
              </div>

              <div className="relative">
                <label className="block text-xs uppercase font-mono tracking-wider text-gn-ivory mb-1">
                  PRIMARY CTA LINK (SEARCH PRODUCT OR PAGE)
                </label>
                <button
                  type="button"
                  onClick={() => setPrimaryDropdownOpen((o) => !o)}
                  className="w-full bg-gn-black border border-gn-border px-3 py-2 text-sm text-gn-ivory focus:border-gn-maroon focus:outline-none font-mono flex items-center justify-between gap-2 text-left"
                >
                  <span className="truncate">
                    {allPrimaryOptions.find((o) => o.value === livePrimaryHref)?.label || livePrimaryHref || 'Select link...'}
                  </span>
                  <span className="text-xs text-zinc-400 shrink-0">▼</span>
                </button>

                {primaryDropdownOpen && (
                  <div className="absolute left-0 right-0 top-full mt-1 z-50 bg-gn-black border border-gn-gold shadow-2xl max-h-60 flex flex-col">
                    <input
                      type="text"
                      value={primarySearch}
                      onChange={(e) => setPrimarySearch(e.target.value)}
                      placeholder="Search product or page..."
                      autoFocus
                      className="w-full bg-gn-surface border-b border-gn-border px-3 py-2 text-xs font-mono text-gn-ivory focus:outline-none"
                    />
                    <div className="overflow-y-auto flex-1 divide-y divide-gn-border/40">
                      {filteredPrimaryOptions.length === 0 ? (
                        <div className="p-3 text-xs font-mono text-zinc-500 text-center">No matching links</div>
                      ) : (
                        filteredPrimaryOptions.map((opt) => (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => {
                              setValue('ctaPrimaryHref', opt.value);
                              setPrimaryDropdownOpen(false);
                              setPrimarySearch('');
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

              <div>
                <label className="block text-xs uppercase font-mono tracking-wider text-gn-ivory mb-1">
                  RIGHT BOX IMAGE (UPLOAD)
                </label>
                <div className="flex items-center gap-2 bg-gn-black border border-gn-border px-2.5 py-1.5">
                  <input
                    type="file"
                    accept="image/*"
                    disabled={uploadingRight}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleCloudinaryUpload(f, 'rightImageUrl', false);
                      e.target.value = '';
                    }}
                    className="text-[11px] text-zinc-400 file:mr-2 file:py-1 file:px-2.5 file:border-0 file:text-[10px] file:font-mono file:bg-gn-maroon file:text-white file:cursor-pointer cursor-pointer w-28 shrink-0"
                  />
                  {uploadingRight ? (
                    <span className="text-[10px] font-mono text-gn-gold animate-pulse truncate">⏳ Uploading...</span>
                  ) : liveRightImage ? (
                    <div className="flex items-center justify-between gap-2 flex-1 min-w-0">
                      <span className="text-[10px] font-mono text-emerald-400 truncate" title={rightFileName || liveRightImage}>
                        ✓ {rightFileName || 'Uploaded'}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setValue('rightImageUrl', '');
                          setRightFileName('');
                        }}
                        className="text-[10px] text-red-400 hover:text-red-300 font-mono shrink-0"
                      >
                        CLEAR
                      </button>
                    </div>
                  ) : (
                    <span className="text-[10px] font-mono text-zinc-500 truncate">No image selected</span>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs uppercase font-mono tracking-wider text-gn-ivory mb-1">
                  SECONDARY CTA LABEL
                </label>
                <input
                  type="text"
                  {...register('ctaSecondaryLabel')}
                  className="w-full bg-gn-black border border-gn-border px-3 py-2 text-sm text-gn-ivory focus:border-gn-maroon focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs uppercase font-mono tracking-wider text-gn-ivory mb-1">
                  SECONDARY CTA LINK
                </label>
                <select
                  {...register('ctaSecondaryHref')}
                  className="w-full bg-gn-black border border-gn-border px-3 py-2 text-sm text-gn-ivory focus:border-gn-maroon focus:outline-none font-mono"
                >
                  {CTA_LINK_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs uppercase font-mono tracking-wider text-gn-ivory mb-1">
                  BACKGROUND TYPE
                </label>
                <select
                  {...register('bgType')}
                  className="w-full bg-gn-black border border-gn-border px-3 py-2 text-sm text-gn-ivory focus:border-gn-maroon focus:outline-none uppercase font-mono"
                >
                  <option value="IMAGE">IMAGE (HIGH RES)</option>
                  <option value="VIDEO">VIDEO (MP4)</option>
                </select>
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs uppercase font-mono tracking-wider text-gn-ivory mb-1">
                  BACKGROUND BANNER {liveBgType === 'VIDEO' ? 'VIDEO' : 'IMAGE'} (UPLOAD)
                </label>
                <div className="flex items-center gap-2 bg-gn-black border border-gn-border px-2.5 py-1.5">
                  <input
                    type="file"
                    accept={liveBgType === 'VIDEO' ? 'video/*' : 'image/*'}
                    disabled={uploadingBg}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleCloudinaryUpload(f, 'bgMediaUrl', liveBgType === 'VIDEO');
                      e.target.value = '';
                    }}
                    className="text-[11px] text-zinc-400 file:mr-2 file:py-1 file:px-2.5 file:border-0 file:text-[10px] file:font-mono file:bg-gn-maroon file:text-white file:cursor-pointer cursor-pointer w-full"
                  />
                  {uploadingBg ? (
                    <span className="text-[10px] font-mono text-gn-gold animate-pulse shrink-0">⏳ Uploading...</span>
                  ) : liveBgMedia ? (
                    <span className="text-[10px] font-mono text-emerald-400 truncate" title={bgFileName || liveBgMedia}>
                      ✓ {bgFileName || 'Uploaded'}
                    </span>
                  ) : null}
                </div>
              </div>

              <div>
                <label className="block text-xs uppercase font-mono tracking-wider text-gn-ivory mb-1">
                  OVERLAY OPACITY: {Math.round(Number(liveOverlay) * 100)}%
                </label>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  {...register('overlayOpacity')}
                  className="w-full accent-gn-maroon mt-2 cursor-pointer"
                />
              </div>

              <div>
                <label className="block text-xs uppercase font-mono tracking-wider text-gn-ivory mb-1">
                  OFFER BADGE MAIN TEXT
                </label>
                <input
                  type="text"
                  {...register('offerBadgeText')}
                  placeholder="FLAT 30% OFF"
                  className="w-full bg-gn-black border border-gn-border px-3 py-2 text-sm text-gn-gold focus:border-gn-maroon focus:outline-none font-bold"
                />
              </div>

              <div>
                <label className="block text-xs uppercase font-mono tracking-wider text-gn-ivory mb-1">
                  OFFER BADGE SUBTEXT
                </label>
                <input
                  type="text"
                  {...register('offerBadgeSubtext')}
                  placeholder="ON ALL SUPPLEMENTS"
                  className="w-full bg-gn-black border border-gn-border px-3 py-2 text-sm text-gn-ivory focus:border-gn-maroon focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-6 p-3 bg-gn-black border border-gn-border">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    {...register('isActive')}
                    className="w-4 h-4 accent-gn-maroon"
                  />
                  <span className="text-xs font-mono uppercase text-gn-ivory">ACTIVE SLIDE</span>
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
                disabled={uploadingRight || uploadingBg}
                className="px-8 py-2.5 bg-gn-maroon hover:bg-gn-maroon-dark text-white font-heading font-bold text-sm tracking-wider uppercase border border-gn-maroon transition-colors disabled:opacity-50"
              >
                {uploadingRight || uploadingBg ? 'UPLOADING...' : 'SAVE HERO SLIDE'}
              </button>
            </div>
          </form>
          </div>
        </div>
      )}

      {/* Hero Slides Table & Order */}
      <div className="bg-gn-surface border border-gn-border overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs font-mono">
          <thead>
            <tr className="border-b border-gn-border bg-gn-black/80 text-gn-muted uppercase tracking-wider">
              <th className="p-3.5 w-16">ORDER</th>
              <th className="p-3.5">HEADING & ACCENT</th>
              <th className="p-3.5">BG TYPE</th>
              <th className="p-3.5">OFFER BADGE</th>
              <th className="p-3.5">STATUS</th>
              <th className="p-3.5 text-right">ACTIONS</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gn-border">
            {loading ? (
              <tr>
                <td colSpan={6} className="p-8 text-center text-gn-muted uppercase">
                  LOADING HERO SLIDES...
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
                    <div className="text-gn-ivory font-bold font-heading text-sm uppercase">
                      {s.heading}{' '}
                      <span className="font-serif italic font-normal text-gn-gold capitalize text-xs">
                        {s.cursiveWord}
                      </span>
                    </div>
                    <div className="text-[10px] text-gn-muted truncate max-w-xs">{s.subText}</div>
                  </td>
                  <td className="p-3.5">
                    <span className="px-2 py-0.5 bg-gn-black border border-gn-border text-gn-ivory uppercase">
                      {s.bgType} ({Math.round(s.overlayOpacity * 100)}%)
                    </span>
                  </td>
                  <td className="p-3.5 text-gn-gold">
                    {s.offerBadgeText ? (
                      <span className="px-2 py-0.5 text-[10px] bg-gn-gold/10 border border-gn-gold/30 text-gn-gold font-bold uppercase">
                        {s.offerBadgeText}
                      </span>
                    ) : (
                      <span className="text-zinc-600">-</span>
                    )}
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
              CONFIRM SLIDE DELETION
            </div>
            <p className="text-xs text-gn-ivory font-mono">
              Are you sure you want to delete slide &quot;{deleteTarget.heading} {deleteTarget.cursiveWord}&quot;?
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
                Delete Slide
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
