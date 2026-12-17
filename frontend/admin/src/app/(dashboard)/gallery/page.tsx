'use client';

import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { apiClient } from '../../../lib/api';

interface GalleryMedia {
  url: string;
  publicId: string;
  width?: number;
  height?: number;
  alt?: string;
  format?: string;
  bytes?: number;
}

interface GalleryItem {
  id: string;
  type: 'IMAGE' | 'VIDEO';
  media: GalleryMedia;
  caption: string;
  category: string;
  sortOrder: number;
  isActive: boolean;
}

interface GalleryFormValues {
  type: 'IMAGE' | 'VIDEO';
  category: string;
  mediaUrl: string;
  publicId: string;
  caption: string;
  sortOrder: number;
  isActive: boolean;
}

export default function GalleryPage() {
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [showForm, setShowForm] = useState(false);
  const [editingItem, setEditingItem] = useState<GalleryItem | null>(null);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [uploadedMeta, setUploadedMeta] = useState<Partial<GalleryMedia>>({});
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const { register, handleSubmit, reset, setValue, watch } = useForm<GalleryFormValues>({
    defaultValues: {
      type: 'IMAGE',
      category: 'EQUIPMENT',
      mediaUrl: '',
      publicId: '',
      caption: '',
      sortOrder: 1,
      isActive: true,
    },
  });

  const liveMediaUrl = watch('mediaUrl');
  const liveType = watch('type');

  const fetchGallery = async (category = 'ALL') => {
    try {
      setLoading(true);
      const url = category === 'ALL' ? '/admin/gallery' : `/admin/gallery?category=${category}`;
      const res = await apiClient.get(url);
      setItems(Array.isArray(res.data?.data) ? res.data.data : []);
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Failed to load gallery' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGallery(categoryFilter);
  }, [categoryFilter]);

  const openAddForm = () => {
    setEditingItem(null);
    setUploadedFileName('');
    setUploadedMeta({});
    reset({
      type: 'IMAGE',
      category: categoryFilter !== 'ALL' ? categoryFilter : 'EQUIPMENT',
      mediaUrl: '',
      publicId: '',
      caption: '',
      sortOrder: items.length + 1,
      isActive: true,
    });
    setShowForm(true);
  };

  const openEditForm = (item: GalleryItem) => {
    setEditingItem(item);
    setUploadedFileName('');
    setUploadedMeta({
      width: item.media?.width,
      height: item.media?.height,
      format: item.media?.format,
      bytes: item.media?.bytes,
      alt: item.media?.alt,
    });
    reset({
      type: item.type || 'IMAGE',
      category: item.category || 'EQUIPMENT',
      mediaUrl: item.media?.url || '',
      publicId: item.media?.publicId || `gallery_${item.id}`,
      caption: item.caption || '',
      sortOrder: item.sortOrder ?? 1,
      isActive: Boolean(item.isActive),
    });
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingItem(null);
    setUploadedFileName('');
    setUploadedMeta({});
    reset();
  };

  const handleCloudinaryUpload = async (file: File) => {
    try {
      setUploadingMedia(true);
      setFeedback(null);

      const signRes = await apiClient.get('/admin/media/sign?folder=gymnation/gallery');
      const { signature, timestamp, apiKey, cloudName, folder } = signRes.data.data;

      const isVideo = file.type.startsWith('video/');
      const resourceType = isVideo ? 'video' : 'image';

      const formData = new FormData();
      formData.append('file', file);
      formData.append('api_key', apiKey);
      formData.append('timestamp', String(timestamp));
      formData.append('signature', signature);
      formData.append('folder', folder);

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

      setValue('type', isVideo ? 'VIDEO' : 'IMAGE');
      setValue('mediaUrl', uploadJson.secure_url);
      setValue('publicId', uploadJson.public_id);
      setUploadedMeta({
        width: uploadJson.width,
        height: uploadJson.height,
        format: uploadJson.format,
        bytes: uploadJson.bytes,
      });
      setUploadedFileName(file.name);

      const currentCaption = watch('caption');
      if (!currentCaption?.trim()) {
        const cleanTitle = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim();
        setValue('caption', cleanTitle);
      }
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Media upload to Cloudinary failed' });
    } finally {
      setUploadingMedia(false);
    }
  };

  const onSubmit = async (data: GalleryFormValues) => {
    try {
      setSubmitting(true);
      setFeedback(null);
      const cleanUrl = (data.mediaUrl || '').trim();
      if (!cleanUrl) {
        setFeedback({ type: 'error', message: 'Please upload an image/video or provide a URL' });
        return;
      }

      const payload = {
        type: data.type,
        media: {
          url: cleanUrl,
          publicId: (data.publicId || '').trim() || `gallery_${Date.now()}`,
          alt: data.caption.trim(),
          ...(uploadedMeta.width ? { width: uploadedMeta.width } : {}),
          ...(uploadedMeta.height ? { height: uploadedMeta.height } : {}),
          ...(uploadedMeta.format ? { format: uploadedMeta.format } : {}),
          ...(uploadedMeta.bytes ? { bytes: uploadedMeta.bytes } : {}),
        },
        caption: data.caption.trim(),
        category: data.category.toUpperCase(),
        isActive: Boolean(data.isActive),
        sortOrder: Number(data.sortOrder) || items.length + 1,
      };

      if (editingItem) {
        await apiClient.put(`/admin/gallery/${editingItem.id}`, payload);
        setFeedback({ type: 'success', message: 'Gallery item updated' });
      } else {
        await apiClient.post('/admin/gallery', payload);
        setFeedback({ type: 'success', message: 'Gallery item saved to database' });
      }

      closeForm();
      fetchGallery(categoryFilter);
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.response?.data?.message || 'Save failed' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleVisibility = async (item: GalleryItem) => {
    try {
      await apiClient.put(`/admin/gallery/${item.id}`, {
        type: item.type,
        media: item.media,
        caption: item.caption,
        category: item.category,
        sortOrder: item.sortOrder,
        isActive: !item.isActive,
      });
      setFeedback({
        type: 'success',
        message: `"${item.caption}" is now ${!item.isActive ? 'Visible' : 'Hidden'} on storefront`,
      });
      fetchGallery(categoryFilter);
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.response?.data?.message || 'Visibility toggle failed' });
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await apiClient.delete(`/admin/gallery/${id}`);
      setFeedback({ type: 'success', message: 'Item deleted from gallery' });
      fetchGallery(categoryFilter);
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.response?.data?.message || 'Delete failed' });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-6 border-b border-gn-border">
        <div>
          <h1 className="text-3xl font-extrabold tracking-wider text-gn-ivory">GALLERY MANAGEMENT</h1>
          <p className="text-xs font-mono uppercase tracking-widest text-gn-gold mt-1">
            CLOUDINARY GALLERY ASSETS • STORED IN DATABASE ({items.length})
          </p>
        </div>
        <button
          onClick={() => (showForm ? closeForm() : openAddForm())}
          className="mt-4 sm:mt-0 px-4 py-2 bg-gn-maroon hover:bg-gn-maroon-dark text-white border border-gn-maroon text-xs uppercase font-mono tracking-wider transition-colors"
        >
          {showForm ? 'CANCEL' : '+ ADD GALLERY ITEM'}
        </button>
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

      {/* Category Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {['ALL', 'EQUIPMENT', 'WORKOUTS', 'MEMBERS', 'EVENTS'].map((cat) => (
          <button
            key={cat}
            onClick={() => setCategoryFilter(cat)}
            className={`px-3 py-1.5 text-xs font-mono uppercase border transition-colors ${
              categoryFilter === cat
                ? 'bg-gn-maroon border-gn-maroon text-white font-bold'
                : 'bg-gn-surface border-gn-border text-gn-muted hover:text-white'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Add / Edit Item Form */}
      {showForm && (
        <form onSubmit={handleSubmit(onSubmit)} className="bg-gn-surface border border-gn-border p-6 space-y-5">
          <div className="text-xs font-mono uppercase tracking-widest text-gn-gold border-b border-gn-border pb-2">
            {editingItem ? `EDIT GALLERY ASSET — ${editingItem.caption}` : 'ADD NEW GALLERY ASSET (CLOUDINARY + DB)'}
          </div>

          {/* Direct Cloudinary File Upload */}
          <div className="p-4 bg-gn-black border border-dashed border-gn-border space-y-2">
            <label className="block text-xs uppercase font-mono tracking-wider text-gn-gold">
              UPLOAD IMAGE OR VIDEO TO CLOUDINARY
            </label>
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <input
                type="file"
                accept="image/*,video/mp4,video/webm"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleCloudinaryUpload(file);
                }}
                className="text-xs font-mono text-gn-muted file:mr-3 file:py-1.5 file:px-3 file:border file:border-gn-maroon file:bg-gn-maroon file:text-white file:text-xs file:uppercase file:cursor-pointer"
              />
              {uploadingMedia && (
                <span className="text-xs font-mono text-amber-400 animate-pulse">
                  UPLOADING TO CLOUDINARY...
                </span>
              )}
              {!uploadingMedia && uploadedFileName && (
                <span className="text-xs font-mono text-emerald-400">
                  Uploaded: {uploadedFileName}
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs uppercase font-mono tracking-wider text-gn-ivory mb-1">
                MEDIA TYPE
              </label>
              <select
                {...register('type')}
                className="w-full bg-gn-black border border-gn-border px-3 py-2 text-sm text-gn-ivory uppercase font-mono"
              >
                <option value="IMAGE">IMAGE</option>
                <option value="VIDEO">VIDEO (MP4)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs uppercase font-mono tracking-wider text-gn-ivory mb-1">
                CATEGORY
              </label>
              <select
                {...register('category')}
                className="w-full bg-gn-black border border-gn-border px-3 py-2 text-sm text-gn-ivory uppercase font-mono"
              >
                <option value="EQUIPMENT">EQUIPMENT</option>
                <option value="WORKOUTS">WORKOUTS</option>
                <option value="MEMBERS">MEMBERS</option>
                <option value="EVENTS">EVENTS</option>
              </select>
            </div>

            <div>
              <label className="block text-xs uppercase font-mono tracking-wider text-gn-ivory mb-1">
                SORT ORDER
              </label>
              <input
                type="number"
                min={1}
                {...register('sortOrder', { valueAsNumber: true })}
                className="w-full bg-gn-black border border-gn-border px-3 py-2 text-sm text-gn-ivory focus:border-gn-maroon focus:outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs uppercase font-mono tracking-wider text-gn-ivory mb-1">
                TITLE / CAPTION *
              </label>
              <input
                type="text"
                required
                {...register('caption')}
                placeholder="Biomechanical ISO Lateral Chest Press Zone"
                className="w-full bg-gn-black border border-gn-border px-3 py-2 text-sm text-gn-ivory focus:border-gn-maroon focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2 p-3 bg-gn-black border border-gn-border">
              <input
                type="checkbox"
                {...register('isActive')}
                className="w-4 h-4 accent-gn-maroon"
              />
              <span className="text-xs font-mono uppercase text-gn-ivory">VISIBLE IN GALLERY</span>
            </div>

            <div className="md:col-span-3">
              <label className="block text-xs uppercase font-mono tracking-wider text-gn-ivory mb-1">
                CLOUDINARY / MEDIA URL *
              </label>
              <input
                type="text"
                required
                {...register('mediaUrl')}
                placeholder="https://res.cloudinary.com/... (auto-filled after upload)"
                className="w-full bg-gn-black border border-gn-border px-3 py-2 text-sm text-gn-ivory focus:border-gn-maroon focus:outline-none font-mono"
              />
            </div>
          </div>

          {liveMediaUrl && (
            <div className="border border-gn-border bg-gn-black p-3 flex items-center gap-4">
              <div className="w-28 h-20 overflow-hidden border border-gn-border shrink-0 bg-black">
                {liveType === 'VIDEO' ? (
                  <video src={liveMediaUrl} className="w-full h-full object-cover" />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={liveMediaUrl} alt="Preview" className="w-full h-full object-cover" />
                )}
              </div>
              <div className="text-xs font-mono text-gn-muted break-all">
                <div className="text-emerald-400 font-bold uppercase mb-1">READY TO SAVE IN DATABASE</div>
                {liveMediaUrl}
              </div>
            </div>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={closeForm}
              className="px-5 py-2 border border-gn-border text-gn-muted hover:text-white font-mono text-xs uppercase tracking-wider"
            >
              CANCEL
            </button>
            <button
              type="submit"
              disabled={submitting || uploadingMedia}
              className="px-6 py-2 bg-gn-maroon hover:bg-gn-maroon-dark text-white font-mono text-xs uppercase tracking-wider disabled:opacity-50"
            >
              {submitting ? 'SAVING...' : editingItem ? 'UPDATE GALLERY ITEM' : 'SAVE TO GALLERY'}
            </button>
          </div>
        </form>
      )}

      {/* Gallery Grid Display */}
      {loading ? (
        <div className="p-8 text-center text-xs font-mono text-gn-muted uppercase">
          LOADING GALLERY ITEMS...
        </div>
      ) : items.length === 0 ? (
        <div className="p-10 text-center bg-gn-surface border border-gn-border text-xs font-mono text-gn-muted uppercase">
          NO GALLERY ITEMS FOUND IN DATABASE YET.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {items.map((item) => (
            <div
              key={item.id}
              className={`bg-gn-surface border group relative overflow-hidden flex flex-col justify-between ${
                item.isActive ? 'border-gn-border' : 'border-zinc-700 opacity-65'
              }`}
            >
              <div className="aspect-[4/3] bg-gn-black relative overflow-hidden">
                {item.type === 'VIDEO' ? (
                  <video src={item.media?.url} controls className="w-full h-full object-cover" />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={item.media?.url}
                    alt={item.caption}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                )}
                <div className="absolute top-2 left-2 px-2 py-0.5 bg-gn-black/85 border border-gn-border text-[9px] font-mono uppercase text-gn-gold">
                  {item.category}
                </div>
                <div className="absolute top-2 right-2 px-2 py-0.5 bg-gn-black/85 border border-gn-border text-[9px] font-mono uppercase text-gn-muted">
                  #{item.sortOrder} {!item.isActive ? '• HIDDEN' : ''}
                </div>
              </div>

              <div className="p-3 border-t border-gn-border space-y-2.5">
                <div className="text-xs font-mono text-gn-ivory line-clamp-2" title={item.caption}>
                  {item.caption}
                </div>
                <div className="flex items-center justify-between gap-2 pt-1 border-t border-gn-border/50 text-[10px] font-mono uppercase">
                  <button
                    type="button"
                    onClick={() => handleToggleVisibility(item)}
                    className={item.isActive ? 'text-emerald-400 hover:underline' : 'text-amber-400 hover:underline'}
                  >
                    {item.isActive ? 'VISIBLE' : 'HIDDEN'}
                  </button>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => openEditForm(item)}
                      className="text-gn-gold hover:underline"
                    >
                      EDIT
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      className="text-red-400 hover:text-red-300 hover:underline"
                    >
                      DELETE
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
