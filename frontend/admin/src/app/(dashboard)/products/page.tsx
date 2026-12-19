'use client';

import React, { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import { apiClient } from '../../../lib/api';

interface ProductRecord {
  id: string;
  name: string;
  slug: string;
  brand: string;
  sku: string;
  hsnCode: string;
  price: number; // in paise
  mrp: number;
  badge?: string | null;
  shortDescription?: string;
  description?: string;
  descriptionImages?: Array<{ url: string; publicId?: string }>;
  descriptionSections?: Array<{ title: string; body: string; imageUrl: string }>;
  ingredients?: string | null;
  ingredientsImage?: { url: string; publicId?: string } | null;
  recommendedUse?: string | null;
  categoryId?: string;
  weightGrams?: number;
  isFeatured: boolean;
  isActive: boolean;
  images: Array<{ url: string; publicId?: string }>;
  category: { id: string; name: string };
  variants: Array<{
    id: string;
    label: string;
    flavour?: string;
    size?: string;
    sku?: string;
    weightGrams?: number;
    mrp?: number;
    stock: number;
    price: number;
  }>;
}

const SEED_PRODUCTS: ProductRecord[] = [
  {
    id: 'prod_1',
    name: 'GymNation 100% Whey Isolate 10 LB (4.5 KG Mega Tub)',
    slug: 'gold-standard-100-whey-protein',
    brand: 'GymNation Nutrition',
    sku: 'GN-WHEY-ISO-10LB',
    hsnCode: '21061000',
    price: 749900,
    mrp: 999900,
    badge: '10 LB MEGA TUB',
    isFeatured: true,
    isActive: true,
    images: [{ url: '/protein_tub.jpg' }],
    category: { id: 'cat_protein', name: 'PROTEIN' },
    variants: [{ id: 'var_whey_10lb', label: '10 LB Mega Tub', stock: 45, price: 749900 }],
  },
  {
    id: 'prod_2',
    name: 'GymNation 100% Pure Micronized Creatine 500g (200 Mesh)',
    slug: 'micronized-creatine-monohydrate',
    brand: 'GymNation Nutrition',
    sku: 'GN-CREATINE-500G',
    hsnCode: '21069099',
    price: 129900,
    mrp: 179900,
    badge: '500G PRO TUB',
    isFeatured: true,
    isActive: true,
    images: [{ url: '/creatine_tub.jpg' }],
    category: { id: 'cat_creatine', name: 'CREATINE' },
    variants: [{ id: 'var_creatine_500g', label: '500g Tub', stock: 68, price: 129900 }],
  },
  {
    id: 'prod_3',
    name: 'GymNation 100% Whey Isolate 1 KG (Double Rich Chocolate)',
    slug: 'gold-standard-100-whey-protein-1kg',
    brand: 'GymNation Nutrition',
    sku: 'GN-WHEY-ISO-1KG',
    hsnCode: '21061000',
    price: 349900,
    mrp: 449900,
    badge: 'BESTSELLER',
    isFeatured: true,
    isActive: true,
    images: [{ url: '/protein_tub.jpg' }],
    category: { id: 'cat_protein', name: 'PROTEIN' },
    variants: [{ id: 'var_whey_1kg', label: '1 KG Tub', stock: 12, price: 349900 }],
  },
  {
    id: 'prod_4',
    name: 'GymNation Micronized Creatine 250g (Compact Tub)',
    slug: 'micronized-creatine-250g',
    brand: 'GymNation Nutrition',
    sku: 'GN-CREATINE-250G',
    hsnCode: '21069099',
    price: 79900,
    mrp: 119900,
    badge: '200 MESH',
    isFeatured: false,
    isActive: true,
    images: [{ url: '/creatine_tub.jpg' }],
    category: { id: 'cat_creatine', name: 'CREATINE' },
    variants: [{ id: 'var_creatine_250g', label: '250g Tub', stock: 32, price: 79900 }],
  },
  {
    id: 'prod_5',
    name: 'Pre-Workout Explosive Nitro 300g (Watermelon Blast)',
    slug: 'pre-workout-explosive-nitro',
    brand: 'GymNation Nutrition',
    sku: 'GN-PRE-NITRO-300G',
    hsnCode: '21069099',
    price: 159900,
    mrp: 219900,
    badge: 'NEW FORMULA',
    isFeatured: true,
    isActive: true,
    images: [{ url: 'https://images.unsplash.com/photo-1546483875-ad9014c88eba?w=600&auto=format&fit=crop&q=80' }],
    category: { id: 'cat_pre', name: 'PRE-WORKOUT' },
    variants: [{ id: 'var_pre_1', label: '300g Tub', stock: 24, price: 159900 }],
  },
  {
    id: 'prod_6',
    name: 'Anabolic Mass Gainer 5 KG (Chocolate Fudge)',
    slug: 'anabolic-mass-gainer-5kg',
    brand: 'GymNation Nutrition',
    sku: 'GN-MASS-5KG',
    hsnCode: '21061000',
    price: 389900,
    mrp: 499900,
    badge: 'HEAVY BULK',
    isFeatured: false,
    isActive: true,
    images: [{ url: '/protein_tub.jpg' }],
    category: { id: 'cat_mass', name: 'MASS GAINER' },
    variants: [{ id: 'var_mass_5kg', label: '5 KG Bag', stock: 8, price: 389900 }],
  },
  {
    id: 'prod_7',
    name: 'GymNation Heavy-Duty Stainless Steel Shaker Bottle 750ml',
    slug: 'stainless-steel-shaker-bottle',
    brand: 'GymNation Gear',
    sku: 'GN-SHAKER-STEEL',
    hsnCode: '39241090',
    price: 59900,
    mrp: 89900,
    badge: 'GEAR',
    isFeatured: false,
    isActive: true,
    images: [{ url: 'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?w=600&auto=format&fit=crop&q=80' }],
    category: { id: 'cat_gear', name: 'ACCESSORIES' },
    variants: [{ id: 'var_shaker_1', label: '750ml Steel', stock: 85, price: 59900 }],
  },
];

export default function ProductsPage() {
  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [categories, setCategories] = useState<Array<{ id: string; name: string }>>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [sortBy, setSortBy] = useState('NEWEST');
  const [deleteTarget, setDeleteTarget] = useState<ProductRecord | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Add / Edit Product Modal State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [newProductName, setNewProductName] = useState('');
  const [newProductCategory, setNewProductCategory] = useState('');
  const [newProductBrand, setNewProductBrand] = useState('GymNation Nutrition');
  const [newProductSku, setNewProductSku] = useState('');
  const [skuManuallyEdited, setSkuManuallyEdited] = useState(false);
  const [skuSeed, setSkuSeed] = useState('');

  const makeRandomSkuSuffix = () =>
    Math.random().toString(36).substring(2, 6).toUpperCase();

  const buildAutoSkuFromName = (name: string, seed: string) => {
    const clean = name
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9\s]+/g, '')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 3)
      .map((w) => w.slice(0, 4))
      .join('-');
    const prefix = clean || 'PROD';
    return `GN-${prefix}-${seed}`;
  };
  const [newProductBadge, setNewProductBadge] = useState('');
  const [newProductDesc, setNewProductDesc] = useState('');
  const [newMainDescription, setNewMainDescription] = useState('');
  const [newDescImages, setNewDescImages] = useState<Array<{ url: string; publicId: string }>>([]);
  const [newDescSections, setNewDescSections] = useState<
    Array<{ title: string; body: string; imageUrl: string }>
  >([]);
  const [newIngredients, setNewIngredients] = useState('');
  const [newIngredientsImage, setNewIngredientsImage] = useState<{ url: string; publicId: string } | null>(null);
  const [newRecommendedUse, setNewRecommendedUse] = useState('');
  const [newProductImages, setNewProductImages] = useState<Array<{ url: string; publicId: string }>>([]);
  const [newWeightVariants, setNewWeightVariants] = useState<
    Array<{ id?: string; flavour: string; weightGrams: string; price: string; mrp: string; stock: string }>
  >([{ flavour: 'Chocolate', weightGrams: '1000', price: '', mrp: '', stock: '50' }]);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [isUploadingExtra, setIsUploadingExtra] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const openCreateModal = () => {
    setEditingProductId(null);
    setNewProductName('');
    setNewProductCategory(categories[0]?.id || '');
    setNewProductBrand('GymNation Nutrition');
    setNewProductSku('');
    setSkuManuallyEdited(false);
    setSkuSeed(makeRandomSkuSuffix());
    setNewProductBadge('');
    setNewProductDesc('');
    setNewMainDescription('');
    setNewDescImages([]);
    setNewDescSections([]);
    setNewIngredients('');
    setNewIngredientsImage(null);
    setNewRecommendedUse('');
    setNewProductImages([]);
    setNewWeightVariants([{ flavour: 'Chocolate', weightGrams: '1000', price: '', mrp: '', stock: '50' }]);
    setIsAddModalOpen(true);
  };

  const openEditModal = (p: ProductRecord) => {
    setEditingProductId(p.id);
    setNewProductName(p.name || '');
    setNewProductCategory(p.category?.id || p.categoryId || categories[0]?.id || '');
    setNewProductBrand(p.brand || 'GymNation Nutrition');
    setNewProductSku(p.sku || '');
    setSkuManuallyEdited(true);
    setNewProductBadge(p.badge || '');
    setNewProductDesc(
      p.shortDescription || (p.description ? p.description.replace(/<[^>]+>/g, ' ').trim() : '')
    );
    setNewMainDescription(p.description || '');
    setNewDescImages(
      Array.isArray(p.descriptionImages)
        ? p.descriptionImages.map((im, idx) => ({
            url: im.url,
            publicId: im.publicId || `desc_banner_${idx}_${Date.now()}`,
          }))
        : []
    );
    setNewDescSections(
      Array.isArray(p.descriptionSections)
        ? p.descriptionSections.map((s) => ({
            title: s.title || '',
            body: s.body || '',
            imageUrl: s.imageUrl || '',
          }))
        : []
    );
    setNewIngredients(p.ingredients || '');
    setNewIngredientsImage(
      p.ingredientsImage?.url
        ? {
            url: p.ingredientsImage.url,
            publicId: p.ingredientsImage.publicId || `ing_${Date.now()}`,
          }
        : null
    );
    setNewRecommendedUse(p.recommendedUse || '');
    setNewProductImages(
      Array.isArray(p.images)
        ? p.images.map((im, idx) => ({
            url: im.url,
            publicId: im.publicId || `img_${idx}_${Date.now()}`,
          }))
        : []
    );
    setNewWeightVariants(
      Array.isArray(p.variants) && p.variants.length > 0
        ? p.variants.map((v) => ({
            id: v.id,
            flavour: v.flavour || 'Standard',
            weightGrams: String(v.weightGrams || p.weightGrams || 1000),
            price: String(Math.round((v.price || p.price || 0) / 100)),
            mrp: String(Math.round((v.mrp || p.mrp || v.price || 0) / 100)),
            stock: String(v.stock ?? 0),
          }))
        : [
            {
              flavour: 'Standard',
              weightGrams: String(p.weightGrams || 1000),
              price: String(Math.round((p.price || 0) / 100)),
              mrp: String(Math.round((p.mrp || p.price || 0) / 100)),
              stock: '0',
            },
          ]
    );
    setIsAddModalOpen(true);
  };

  const fetchProducts = async () => {
    try {
      setLoading(true);
      let url = '/admin/products?limit=50';
      if (search) url += `&search=${encodeURIComponent(search)}`;
      if (selectedCategory) url += `&categoryId=${selectedCategory}`;

      const res = await apiClient.get(url);
      if (res.data?.success && Array.isArray(res.data.data)) {
        setProducts(res.data.data);
      }
    } catch {
      // Fallback keeps SEED_PRODUCTS active
    } finally {
      setLoading(false);
    }
  };

  const fetchCats = async () => {
    try {
      const res = await apiClient.get('/admin/categories');
      if (res.data?.data && res.data.data.length > 0) {
        setCategories(res.data.data);
        setNewProductCategory((prev) =>
          prev && res.data.data.some((c: any) => c.id === prev) ? prev : res.data.data[0].id
        );
      }
    } catch {
      // Continue
    }
  };

  useEffect(() => {
    fetchCats();
  }, []);

  useEffect(() => {
    if (isAddModalOpen) {
      fetchCats();
    }
  }, [isAddModalOpen]);

  useEffect(() => {
    fetchProducts();
  }, [search, selectedCategory]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    const targetId = deleteTarget.id;
    try {
      const res = await apiClient.delete(`/admin/products/${targetId}`);
      setProducts((prev) => prev.filter((p) => p.id !== targetId));
      setDeleteTarget(null);
      setFeedback({
        type: 'success',
        message: res.data?.message || 'Product deleted successfully',
      });
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.response?.data?.message || 'Delete failed' });
      setDeleteTarget(null);
    }
  };

  const handleExportCSV = async () => {
    try {
      const res = await apiClient.get('/admin/products/export/csv', {
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `gymnation_products_${Date.now()}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      setFeedback({ type: 'success', message: 'Products CSV exported successfully' });
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Export failed' });
    }
  };

  // Shared Cloudinary signed upload helper
  const uploadFilesToCloudinary = async (
    files: File[]
  ): Promise<Array<{ url: string; publicId: string }>> => {
    const signRes = await apiClient.get('/admin/media/sign?folder=gymnation/products');
    const { signature, timestamp, apiKey, cloudName, folder } = signRes.data.data;

    const uploaded: Array<{ url: string; publicId: string }> = [];
    for (const file of files) {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('api_key', apiKey);
      formData.append('timestamp', String(timestamp));
      formData.append('signature', signature);
      formData.append('folder', folder);

      const uploadRes = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
        method: 'POST',
        body: formData,
      });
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

      uploaded.push({ url: uploadJson.secure_url, publicId: uploadJson.public_id });
    }
    return uploaded;
  };

  // Gallery Image Upload handler using Cloudinary signed upload
  const handleImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    if (files.length === 0) return;

    try {
      setIsUploadingImage(true);
      const uploaded = await uploadFilesToCloudinary(files);
      setNewProductImages((prev) => [...prev, ...uploaded]);
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Image upload failed' });
    } finally {
      setIsUploadingImage(false);
      e.target.value = '';
    }
  };

  // Description 16:9 Banner Upload handler
  const handleDescBannerUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    if (files.length === 0) return;

    try {
      setIsUploadingExtra(true);
      const uploaded = await uploadFilesToCloudinary(files);
      setNewDescImages((prev) => [...prev, ...uploaded]);
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Description banner upload failed' });
    } finally {
      setIsUploadingExtra(false);
      e.target.value = '';
    }
  };

  // Alternating Description Section Side Image Upload handler
  const handleDescSectionImageUpload = async (
    idx: number,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setIsUploadingExtra(true);
      const uploaded = await uploadFilesToCloudinary([file]);
      if (uploaded[0]) {
        setNewDescSections((prev) =>
          prev.map((sec, sIdx) => (sIdx === idx ? { ...sec, imageUrl: uploaded[0].url } : sec))
        );
      }
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Section image upload failed' });
    } finally {
      setIsUploadingExtra(false);
      e.target.value = '';
    }
  };

  // Ingredients / Nutrition Label Image Upload handler
  const handleIngredientsImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setIsUploadingExtra(true);
      const uploaded = await uploadFilesToCloudinary([file]);
      if (uploaded[0]) {
        setNewIngredientsImage(uploaded[0]);
      }
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Ingredients label upload failed' });
    } finally {
      setIsUploadingExtra(false);
      e.target.value = '';
    }
  };

  // Create Product handler
  const handleAddProductSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validVariants = newWeightVariants.filter(
      (v) => Number(v.price) > 0 && Number(v.mrp) > 0 && Number(v.weightGrams) > 0
    );
    if (!newProductName.trim() || validVariants.length === 0) {
      setFeedback({
        type: 'error',
        message: 'Please provide Product Name and at least one Weight Variant with Price, MRP & Weight (g).',
      });
      return;
    }

    const activeCategoryId = newProductCategory || categories[0]?.id;
    if (!activeCategoryId) {
      setFeedback({ type: 'error', message: 'Please create or select a valid category first.' });
      return;
    }

    try {
      setIsSubmitting(true);
      const firstVariant = validVariants[0];
      const basePricePaise = Math.round(parseFloat(firstVariant.price) * 100);
      const baseMrpPaise = Math.round(parseFloat(firstVariant.mrp) * 100);
      const baseWeightGrams = parseInt(firstVariant.weightGrams, 10) || 1000;
      const skuVal = newProductSku.trim() || `GN-${newProductName.replace(/[^a-zA-Z0-9]/g, '').slice(0, 4).toUpperCase()}-${Date.now().toString().slice(-4)}`;
      const shortDesc = newProductDesc.trim() || `${newProductName.trim()} by ${newProductBrand.trim() || 'GymNation Nutrition'}`;
      const imagesPayload =
        newProductImages.length > 0
          ? newProductImages.map((img) => ({ url: img.url, publicId: img.publicId, alt: newProductName.trim() }))
          : [{ url: 'https://res.cloudinary.com/m33yhv80/image/upload/v1796280175/gymnation/products/protein_2350gm.jpg', publicId: 'gymnation/products/protein_2350gm', alt: newProductName.trim() }];

      const payload = {
        name: newProductName.trim(),
        brand: newProductBrand.trim() || 'GymNation Nutrition',
        shortDescription: shortDesc,
        description: newMainDescription.trim() || `<p>${shortDesc}</p>`,
        categoryId: activeCategoryId,
        price: basePricePaise,
        mrp: baseMrpPaise,
        sku: skuVal,
        hsnCode: '21069099',
        gstRate: 18,
        weightGrams: baseWeightGrams,
        lengthCm: 15,
        breadthCm: 15,
        heightCm: 20,
        images: imagesPayload,
        descriptionImages: newDescImages.map((img) => ({
          url: img.url,
          publicId: img.publicId,
          alt: `${newProductName.trim()} Description Banner`,
        })),
        descriptionSections: newDescSections
          .filter((s) => s.title.trim() || s.body.trim() || s.imageUrl.trim())
          .map((s) => ({
            title: s.title.trim(),
            body: s.body.trim(),
            imageUrl: s.imageUrl.trim(),
          })),
        ingredients: newIngredients.trim() || null,
        ingredientsImage: newIngredientsImage
          ? {
              url: newIngredientsImage.url,
              publicId: newIngredientsImage.publicId,
              alt: `${newProductName.trim()} Nutrition Label`,
            }
          : null,
        recommendedUse: newRecommendedUse.trim() || null,
        badge: newProductBadge.trim() || null,
        isFeatured: true,
        isActive: true,
        variants: validVariants.map((v, idx) => {
          const cleanFlavour = v.flavour.trim() || 'Standard';
          const wtGrams = parseInt(v.weightGrams, 10) || 1000;
          const autoSize = wtGrams >= 1000 ? `${Number((wtGrams / 1000).toFixed(2))} kg` : `${wtGrams} gm`;
          const flSlug = cleanFlavour.replace(/[^a-zA-Z0-9]/g, '').slice(0, 4).toUpperCase();
          return {
            ...(v.id ? { id: v.id } : {}),
            label: `${cleanFlavour} / ${autoSize}`,
            flavour: cleanFlavour,
            size: autoSize,
            sku: `${skuVal}-${flSlug || 'STD'}-${wtGrams}G-${idx + 1}`,
            price: Math.round(parseFloat(v.price) * 100),
            mrp: Math.round(parseFloat(v.mrp) * 100),
            stock: parseInt(v.stock, 10) || 0,
            weightGrams: wtGrams,
            isActive: true,
          };
        }),
      };

      if (editingProductId) {
        const updateRes = await apiClient.put(`/admin/products/${editingProductId}`, payload);
        if (updateRes.data?.data) {
          setProducts((prev) =>
            prev.map((item) => (item.id === editingProductId ? updateRes.data.data : item))
          );
        } else {
          fetchProducts();
        }
      } else {
        const createRes = await apiClient.post('/admin/products', payload);
        if (createRes.data?.data) {
          setProducts((prev) => [createRes.data.data, ...prev]);
        } else {
          fetchProducts();
        }
      }

      // Clear form & close modal
      setEditingProductId(null);
      setNewProductName('');
      setNewProductSku('');
      setNewProductBadge('');
      setNewProductDesc('');
      setNewMainDescription('');
      setNewDescImages([]);
      setNewDescSections([]);
      setNewIngredients('');
      setNewIngredientsImage(null);
      setNewRecommendedUse('');
      setNewProductImages([]);
      setNewWeightVariants([{ flavour: 'Chocolate', weightGrams: '1000', price: '', mrp: '', stock: '50' }]);
      setIsAddModalOpen(false);

      // Prominent success message
      setFeedback({
        type: 'success',
        message: editingProductId
          ? `✓ UPDATED: "${payload.name}" saved to Supabase database and synced with storefront!`
          : `✓ SUCCESS: "${payload.name}" saved to Supabase database and synced with storefront!`,
      });
    } catch (err: any) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || err.message || 'Failed to create product',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Filtered & Sorted Products
  const sortedAndFilteredProducts = useMemo(() => {
    let list = [...products];

    // Search filter
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q)
      );
    }

    // Category filter
    if (selectedCategory) {
      list = list.filter(
        (p) =>
          p.category?.id === selectedCategory ||
          p.category?.name?.toLowerCase() === selectedCategory.toLowerCase()
      );
    }

    // Sorting
    switch (sortBy) {
      case 'PRICE_LOW':
        list.sort((a, b) => a.price - b.price);
        break;
      case 'PRICE_HIGH':
        list.sort((a, b) => b.price - a.price);
        break;
      case 'NAME_ASC':
        list.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case 'STOCK_DESC':
        list.sort((a, b) => {
          const stockA = a.variants?.reduce((sum, v) => sum + v.stock, 0) || 0;
          const stockB = b.variants?.reduce((sum, v) => sum + v.stock, 0) || 0;
          return stockB - stockA;
        });
        break;
      case 'STOCK_ASC':
        list.sort((a, b) => {
          const stockA = a.variants?.reduce((sum, v) => sum + v.stock, 0) || 0;
          const stockB = b.variants?.reduce((sum, v) => sum + v.stock, 0) || 0;
          return stockA - stockB;
        });
        break;
      default:
        // NEWEST first
        break;
    }

    return list;
  }, [products, search, selectedCategory, sortBy]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-6 border-b border-gn-border gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-wider text-gn-ivory">SUPPLEMENTS & STORE CATALOG</h1>
          <p className="text-xs font-mono uppercase tracking-widest text-gn-gold mt-1">
            SINGLE-VENDOR NUTRITION INVENTORY & VARIANTS
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleExportCSV}
            className="px-4 py-2 bg-gn-black hover:bg-gn-surface border border-gn-border text-xs font-mono uppercase tracking-wider text-gn-ivory"
          >
            EXPORT CSV
          </button>
          <button
            onClick={openCreateModal}
            className="px-4 py-2 bg-gn-maroon hover:bg-gn-maroon-dark text-white border border-gn-maroon text-xs uppercase font-mono tracking-wider transition-colors shadow-lg flex items-center gap-1.5"
          >
            <span>+ ADD PRODUCT</span>
          </button>
        </div>
      </div>

      {/* Prominent Feedback Banner */}
      {feedback && (
        <div
          className={`p-4 text-xs font-mono border flex items-center justify-between ${
            feedback.type === 'success'
              ? 'bg-green-950/60 border-green-700 text-green-300 shadow-md'
              : 'bg-red-950/60 border-red-700 text-red-300'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === 'success' && <span className="text-base font-bold">✓</span>}
            <span>{feedback.message}</span>
          </div>
          <button onClick={() => setFeedback(null)} className="underline hover:text-white ml-4">
            DISMISS
          </button>
        </div>
      )}

      {/* Filter / Search & Sorting Bar */}
      <div className="bg-gn-surface border border-gn-border p-4 flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="flex-1 w-full md:w-auto">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by product name, SKU, or brand..."
            className="w-full bg-gn-black border border-gn-border px-3 py-2 text-xs text-gn-ivory focus:border-gn-maroon focus:outline-none uppercase font-mono"
          />
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full md:w-auto">
          {/* Category Filter */}
          <div className="w-full sm:w-52">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full bg-gn-black border border-gn-border px-3 py-2 text-xs text-gn-ivory uppercase font-mono focus:border-gn-maroon focus:outline-none cursor-pointer"
            >
              <option value="">ALL CATEGORIES</option>
              {categories.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* Sorting Filter Dropdown */}
          <div className="w-full sm:w-56">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="w-full bg-gn-black border border-gn-border px-3 py-2 text-xs text-gn-gold font-bold uppercase font-mono focus:border-gn-gold focus:outline-none cursor-pointer"
            >
              <option value="NEWEST">SORT: NEWEST FIRST</option>
              <option value="PRICE_LOW">SORT: PRICE LOW TO HIGH</option>
              <option value="PRICE_HIGH">SORT: PRICE HIGH TO LOW</option>
              <option value="NAME_ASC">SORT: NAME A TO Z</option>
              <option value="STOCK_DESC">SORT: HIGHEST STOCK</option>
              <option value="STOCK_ASC">SORT: LOW STOCK ALERT</option>
            </select>
          </div>
        </div>
      </div>

      {/* Products Table */}
      <div className="bg-gn-surface border border-gn-border overflow-x-auto">
        <table className="w-full min-w-[720px] text-left border-collapse text-xs font-mono">
          <thead>
            <tr className="border-b border-gn-border bg-gn-black/80 text-gn-muted uppercase tracking-wider">
              <th className="p-3.5">ITEM</th>
              <th className="p-3.5">CATEGORY</th>
              <th className="p-3.5">SKU / HSN</th>
              <th className="p-3.5">BASE PRICE</th>
              <th className="p-3.5">TOTAL STOCK</th>
              <th className="p-3.5">STATUS</th>
              <th className="p-3.5 text-right">ACTIONS</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gn-border">
            {loading ? (
              <tr>
                <td colSpan={7} className="p-8 text-center text-gn-muted uppercase">
                  LOADING STORE PRODUCTS...
                </td>
              </tr>
            ) : sortedAndFilteredProducts.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-8 text-center text-gn-muted uppercase">
                  NO PRODUCTS MATCHING SEARCH FILTERS
                </td>
              </tr>
            ) : (
              sortedAndFilteredProducts.map((p) => {
                const totalStock = p.variants?.reduce((sum, v) => sum + v.stock, 0) || 0;
                const isLow = totalStock <= 15;
                const firstImg = p.images?.[0]?.url;

                return (
                  <tr key={p.id} className="hover:bg-gn-surface-light/40 transition-colors">
                    <td className="p-3.5">
                      <div className="flex items-center gap-3">
                        {firstImg ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={firstImg}
                            alt={p.name}
                            className="w-12 h-12 object-contain bg-white p-1 border border-gn-border"
                          />
                        ) : (
                          <div className="w-12 h-12 bg-gn-black border border-gn-border flex items-center justify-center text-[10px] text-gn-muted">
                            NO IMG
                          </div>
                        )}
                        <div>
                          <div className="font-heading text-base font-bold text-gn-ivory uppercase">
                            {p.name}
                          </div>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-[10px] text-gn-gold uppercase">{p.brand}</span>
                            {p.badge && (
                              <span className="text-[9px] px-1 py-0.2 bg-gn-maroon text-white font-bold">
                                {p.badge}
                              </span>
                            )}
                            {p.isFeatured && (
                              <span className="text-[9px] px-1 py-0.2 bg-gn-gold text-black font-bold">
                                FEATURED
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="p-3.5 uppercase text-gn-muted">
                      {p.category?.name || '-'}
                    </td>

                    <td className="p-3.5">
                      <div className="text-gn-ivory font-bold">{p.sku}</div>
                      <div className="text-[10px] text-gn-muted">HSN: {p.hsnCode}</div>
                    </td>

                    <td className="p-3.5">
                      <div className="font-bold text-gn-ivory text-sm">
                        ₹{(p.price / 100).toLocaleString('en-IN')}
                      </div>
                      <div className="text-[10px] text-gn-muted line-through">
                        ₹{(p.mrp / 100).toLocaleString('en-IN')}
                      </div>
                    </td>

                    <td className="p-3.5">
                      <div className={`font-bold ${isLow ? 'text-red-400' : 'text-green-400'}`}>
                        {totalStock} UNITS
                      </div>
                      <div className="text-[10px] text-gn-muted">
                        {p.variants?.length || 1} VARIANTS
                      </div>
                    </td>

                    <td className="p-3.5">
                      {p.isActive ? (
                        <span className="px-2 py-0.5 text-[10px] bg-green-950/60 border border-green-800 text-green-400 font-bold uppercase">Active</span>
                      ) : (
                        <span className="px-2 py-0.5 text-[10px] bg-zinc-900 border border-zinc-700 text-zinc-500 font-bold uppercase">Inactive</span>
                      )}
                    </td>

                    <td className="p-3.5 text-right space-x-3">
                      <button
                        type="button"
                        onClick={() => openEditModal(p)}
                        className="text-gn-gold hover:underline uppercase font-bold"
                      >
                        EDIT
                      </button>
                      <button
                        onClick={() => setDeleteTarget(p)}
                        className="text-red-400 hover:text-red-300 uppercase"
                      >
                        DELETE
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* POPUP MODAL: ADD PRODUCT WINDOW */}
      {isAddModalOpen && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-sm z-50 flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-gn-surface border border-gn-border max-w-3xl w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-5 shadow-2xl relative my-auto">
            <div className="flex items-center justify-between pb-3 border-b border-gn-border">
              <div>
                <h3 className="font-heading text-xl font-bold uppercase tracking-wider text-white">
                  {editingProductId ? 'EDIT PRODUCT' : 'ADD NEW SUPPLEMENT PRODUCT'}
                </h3>
                <p className="text-[11px] font-mono text-gn-gold uppercase mt-0.5">
                  DIRECT SYNCHRONIZATION WITH USER STOREFRONT &amp; INVENTORY
                </p>
              </div>
              <button
                onClick={() => {
                  setIsAddModalOpen(false);
                  setEditingProductId(null);
                }}
                className="text-zinc-400 hover:text-white text-lg font-mono p-1"
                aria-label="Close"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddProductSubmit} className="space-y-4 text-xs font-mono">
              <div>
                <label className="block text-zinc-400 uppercase tracking-wider mb-1">
                  PRODUCT NAME *
                </label>
                <input
                  type="text"
                  required
                  value={newProductName}
                  onChange={(e) => {
                    const val = e.target.value;
                    setNewProductName(val);
                    if (!editingProductId && !skuManuallyEdited) {
                      const seed = skuSeed || makeRandomSkuSuffix();
                      if (!skuSeed) setSkuSeed(seed);
                      setNewProductSku(val.trim() ? buildAutoSkuFromName(val, seed) : '');
                    }
                  }}
                  placeholder="E.G. GymNation 100% Whey Isolate 10 LB"
                  className="w-full bg-gn-black border border-gn-border px-3.5 py-2.5 text-gn-ivory focus:outline-none focus:border-gn-gold uppercase"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-zinc-400 uppercase tracking-wider mb-1">
                    CATEGORY *
                  </label>
                  <select
                    value={newProductCategory}
                    onChange={(e) => setNewProductCategory(e.target.value)}
                    required
                    className="w-full bg-gn-black border border-gn-border px-3.5 py-2.5 text-gn-ivory focus:outline-none focus:border-gn-gold uppercase"
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-zinc-400 uppercase tracking-wider">
                      SKU CODE (AUTO)
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        const freshSeed = makeRandomSkuSuffix();
                        setSkuSeed(freshSeed);
                        setSkuManuallyEdited(false);
                        setNewProductSku(buildAutoSkuFromName(newProductName, freshSeed));
                      }}
                      className="text-[10px] font-mono uppercase text-gn-gold hover:underline"
                    >
                      ↻ Regenerate
                    </button>
                  </div>
                  <input
                    type="text"
                    value={newProductSku}
                    onChange={(e) => {
                      setSkuManuallyEdited(true);
                      setNewProductSku(e.target.value);
                    }}
                    placeholder="AUTO-GENERATED FROM PRODUCT NAME"
                    className="w-full bg-gn-black border border-gn-border px-3.5 py-2.5 text-gn-ivory focus:outline-none focus:border-gn-gold uppercase"
                  />
                </div>
              </div>

              {/* Flavour & Weight / Kg Variants */}
              <div className="space-y-2.5 border border-gn-border bg-gn-black/50 p-3.5">
                <div className="flex items-center justify-between">
                  <label className="text-gn-gold font-bold uppercase tracking-wider text-xs">
                    FLAVOUR &amp; WEIGHT (KG/GM) VARIANTS *
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setNewWeightVariants((prev) => [
                        ...prev,
                        { flavour: 'Chocolate', weightGrams: '2000', price: '', mrp: '', stock: '50' },
                      ])
                    }
                    className="px-2.5 py-1 bg-gn-surface border border-gn-gold text-gn-gold text-[10px] font-mono uppercase hover:bg-gn-gold hover:text-black transition-colors"
                  >
                    + ADD VARIANT
                  </button>
                </div>

                <div className="space-y-2">
                  {newWeightVariants.map((wv, idx) => (
                    <div key={idx} className="grid grid-cols-2 sm:grid-cols-12 gap-2.5 items-end bg-gn-black border border-gn-border/70 p-2.5">
                      <div className="col-span-2 sm:col-span-4">
                        <label className="block text-[10px] text-zinc-400 uppercase mb-1">FLAVOUR *</label>
                        <input
                          type="text"
                          required
                          value={wv.flavour}
                          onChange={(e) => {
                            const next = [...newWeightVariants];
                            next[idx] = { ...next[idx], flavour: e.target.value };
                            setNewWeightVariants(next);
                          }}
                          placeholder="e.g. Chocolate / Mango"
                          className="w-full bg-gn-surface border border-gn-border px-2.5 py-1.5 text-xs text-gn-ivory focus:outline-none focus:border-gn-gold"
                        />
                      </div>
                      <div className="col-span-1 sm:col-span-2">
                        <label className="block text-[10px] text-zinc-400 uppercase mb-1">WT (G) *</label>
                        <input
                          type="number"
                          required
                          min="1"
                          value={wv.weightGrams}
                          onChange={(e) => {
                            const next = [...newWeightVariants];
                            next[idx] = { ...next[idx], weightGrams: e.target.value };
                            setNewWeightVariants(next);
                          }}
                          placeholder="1000"
                          className="w-full bg-gn-surface border border-gn-border px-2.5 py-1.5 text-xs text-gn-ivory focus:outline-none focus:border-gn-gold"
                        />
                      </div>
                      <div className="col-span-1 sm:col-span-2">
                        <label className="block text-[10px] text-zinc-400 uppercase mb-1">PRICE (₹)*</label>
                        <input
                          type="number"
                          required
                          min="1"
                          value={wv.price}
                          onChange={(e) => {
                            const next = [...newWeightVariants];
                            next[idx] = { ...next[idx], price: e.target.value };
                            setNewWeightVariants(next);
                          }}
                          placeholder="2499"
                          className="w-full bg-gn-surface border border-gn-border px-2.5 py-1.5 text-xs text-gn-gold font-bold focus:outline-none focus:border-gn-gold"
                        />
                      </div>
                      <div className="col-span-1 sm:col-span-2">
                        <label className="block text-[10px] text-zinc-400 uppercase mb-1">MRP (₹)*</label>
                        <input
                          type="number"
                          required
                          min="1"
                          value={wv.mrp}
                          onChange={(e) => {
                            const next = [...newWeightVariants];
                            next[idx] = { ...next[idx], mrp: e.target.value };
                            setNewWeightVariants(next);
                          }}
                          placeholder="3299"
                          className="w-full bg-gn-surface border border-gn-border px-2.5 py-1.5 text-xs text-gn-ivory focus:outline-none focus:border-gn-gold"
                        />
                      </div>
                      <div className="col-span-1 sm:col-span-2">
                        <label className="block text-[10px] text-zinc-400 uppercase mb-1">STOCK</label>
                        <input
                          type="number"
                          min="0"
                          value={wv.stock}
                          onChange={(e) => {
                            const next = [...newWeightVariants];
                            next[idx] = { ...next[idx], stock: e.target.value };
                            setNewWeightVariants(next);
                          }}
                          placeholder="50"
                          className="w-full bg-gn-surface border border-gn-border px-2.5 py-1.5 text-xs text-gn-ivory focus:outline-none focus:border-gn-gold"
                        />
                      </div>
                      {newWeightVariants.length > 1 && (
                        <div className="col-span-2 sm:col-span-12 flex justify-end">
                          <button
                            type="button"
                            onClick={() =>
                              setNewWeightVariants((prev) => prev.filter((_, i) => i !== idx))
                            }
                            className="px-2 py-0.5 text-[10px] text-red-400 hover:text-red-300 border border-red-900/60 uppercase"
                          >
                            REMOVE VARIANT
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-zinc-400 uppercase tracking-wider mb-1">
                    PROMO BADGE (OPTIONAL)
                  </label>
                  <input
                    type="text"
                    value={newProductBadge}
                    onChange={(e) => setNewProductBadge(e.target.value)}
                    placeholder="E.G. 10 LB MEGA TUB / BESTSELLER"
                    className="w-full bg-gn-black border border-gn-border px-3.5 py-2.5 text-gn-ivory focus:outline-none focus:border-gn-gold uppercase"
                  />
                </div>

                <div>
                  <label className="block text-zinc-400 uppercase tracking-wider mb-1">
                    BRAND
                  </label>
                  <input
                    type="text"
                    value={newProductBrand}
                    onChange={(e) => setNewProductBrand(e.target.value)}
                    placeholder="GymNation Nutrition"
                    className="w-full bg-gn-black border border-gn-border px-3.5 py-2.5 text-gn-ivory focus:outline-none focus:border-gn-gold"
                  />
                </div>
              </div>

              {/* Multiple Product Images Upload */}
              <div className="space-y-2">
                <label className="block text-zinc-400 uppercase tracking-wider mb-1">
                  PRODUCT IMAGES (UPLOAD MULTIPLE FILES)
                </label>
                <div className="flex flex-col sm:flex-row sm:items-center gap-3 p-3 bg-gn-black border border-gn-border">
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    disabled={isUploadingImage}
                    onChange={handleImageFileChange}
                    className="text-xs text-zinc-400 file:mr-3 file:py-1.5 file:px-3 file:border-0 file:text-xs file:font-mono file:bg-gn-maroon file:text-white file:cursor-pointer hover:file:bg-gn-maroon-dark cursor-pointer disabled:opacity-50"
                  />
                  {isUploadingImage && (
                    <span className="text-[11px] font-mono text-gn-gold animate-pulse uppercase shrink-0">
                      ⏳ Uploading images...
                    </span>
                  )}
                </div>

                {newProductImages.length > 0 && (
                  <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 pt-1">
                    {newProductImages.map((img, idx) => (
                      <div key={idx} className="relative group aspect-square bg-white p-1 border border-gn-border">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={img.url} alt={`Preview ${idx + 1}`} className="w-full h-full object-contain" />
                        {idx === 0 && (
                          <span className="absolute bottom-0.5 left-0.5 px-1 bg-gn-gold text-black text-[8px] font-bold uppercase">
                            PRIMARY
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => setNewProductImages((prev) => prev.filter((_, i) => i !== idx))}
                          className="absolute top-0.5 right-0.5 px-1 bg-red-700 text-white text-[9px] font-mono opacity-90 hover:opacity-100"
                        >
                          &times;
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="text-[10px] text-zinc-500">
                  Select one or multiple JPG, PNG, or WEBP images. They will appear as a slider on the product detail page.
                </div>
              </div>

              <div>
                <label className="block text-zinc-400 uppercase tracking-wider mb-1">
                  SHORT DESCRIPTION (SHOWN BELOW PRODUCT TITLE)
                </label>
                <textarea
                  rows={2}
                  value={newProductDesc}
                  onChange={(e) => setNewProductDesc(e.target.value)}
                  placeholder="Key nutritional highlights, protein ratio, or scoop details..."
                  className="w-full bg-gn-black border border-gn-border px-3.5 py-2.5 text-gn-ivory focus:outline-none focus:border-gn-gold resize-none"
                />
              </div>

              {/* A+ Naturaltein-Style Description, Ingredients & Recommended Use */}
              <div className="space-y-4 border border-gn-border bg-gn-black/50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-gn-border">
                  <div>
                    <h4 className="text-gn-gold font-bold uppercase tracking-wider text-xs">
                      A+ PRODUCT DESCRIPTION SECTIONS, INGREDIENTS &amp; USAGE
                    </h4>
                    <p className="text-[10px] text-zinc-500 mt-0.5">
                      Renders below the fold in the 5-tab storefront view (Description, Ingredients, Recommended Use).
                    </p>
                  </div>
                  {isUploadingExtra && (
                    <span className="text-[10px] font-mono text-gn-gold animate-pulse uppercase">
                      ⏳ Uploading media to Cloudinary...
                    </span>
                  )}
                </div>

                {/* 1920x700 Description Header Banners */}
                <div className="space-y-2">
                  <label className="block text-zinc-300 uppercase tracking-wider text-[11px]">
                    DESCRIPTION HEADER BANNER IMAGE (1920 &times; 700 PX)
                  </label>
                  <div className="flex flex-col sm:flex-row sm:items-center gap-3 p-2.5 bg-gn-black border border-gn-border">
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      disabled={isUploadingExtra}
                      onChange={handleDescBannerUpload}
                      className="text-xs text-zinc-400 file:mr-3 file:py-1 file:px-2.5 file:border-0 file:text-[11px] file:font-mono file:bg-gn-maroon file:text-white file:cursor-pointer hover:file:bg-gn-maroon-dark cursor-pointer disabled:opacity-50"
                    />
                    <span className="text-[10px] text-zinc-500">Recommended: 1920 &times; 700 px wide banner at top of Description tab</span>
                  </div>
                  {newDescImages.length > 0 && (
                    <div className="grid grid-cols-1 gap-2.5 pt-1">
                      {newDescImages.map((img, idx) => (
                        <div key={idx} className="relative aspect-[1920/700] bg-white border border-gn-border overflow-hidden">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={img.url} alt={`Desc Banner ${idx + 1}`} className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() => setNewDescImages((prev) => prev.filter((_, i) => i !== idx))}
                            className="absolute top-1 right-1 px-1.5 py-0.5 bg-red-700 text-white text-[10px] font-mono"
                          >
                            &times; REMOVE
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Main Overview Description */}
                <div>
                  <label className="block text-zinc-300 uppercase tracking-wider text-[11px] mb-1">
                    MAIN DESCRIPTION OVERVIEW (OPTIONAL)
                  </label>
                  <textarea
                    rows={3}
                    value={newMainDescription}
                    onChange={(e) => setNewMainDescription(e.target.value)}
                    placeholder="Detailed product story, sourcing quality, certifications..."
                    className="w-full bg-gn-black border border-gn-border px-3 py-2 text-gn-ivory focus:outline-none focus:border-gn-gold"
                  />
                </div>

                {/* Multi-Section Alternating Builder */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label className="text-zinc-300 uppercase tracking-wider text-[11px]">
                      ALTERNATING IMAGE + CONTENT SECTIONS
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setNewDescSections((prev) => [...prev, { title: '', body: '', imageUrl: '' }])
                      }
                      className="px-2.5 py-1 bg-gn-surface border border-gn-gold text-gn-gold text-[10px] font-mono uppercase hover:bg-gn-gold hover:text-black transition-colors"
                    >
                      + ADD DESCRIPTION SECTION
                    </button>
                  </div>

                  {newDescSections.length === 0 ? (
                    <div className="p-3 border border-dashed border-gn-border text-[11px] text-zinc-500 text-center">
                      No custom A+ alternating sections yet. Click &quot;+ ADD DESCRIPTION SECTION&quot; to add side-image + content blocks.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {newDescSections.map((sec, idx) => (
                        <div key={idx} className="border border-gn-border bg-gn-surface/70 p-3 space-y-2.5">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] text-gn-gold uppercase font-bold">
                              SECTION #{idx + 1} ({idx % 2 === 0 ? 'IMAGE LEFT / TEXT RIGHT' : 'TEXT LEFT / IMAGE RIGHT'})
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setNewDescSections((prev) => prev.filter((_, sIdx) => sIdx !== idx))
                              }
                              className="px-2 py-0.5 text-[10px] text-red-400 hover:text-red-300 border border-red-900/60 uppercase"
                            >
                              REMOVE
                            </button>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <div className="sm:col-span-2 space-y-2">
                              <input
                                type="text"
                                value={sec.title}
                                onChange={(e) =>
                                  setNewDescSections((prev) =>
                                    prev.map((item, sIdx) =>
                                      sIdx === idx ? { ...item, title: e.target.value } : item
                                    )
                                  )
                                }
                                placeholder="Section Heading (e.g. Ultra-Pure Cold Filtered Whey)"
                                className="w-full bg-gn-black border border-gn-border px-2.5 py-1.5 text-xs text-gn-ivory focus:outline-none focus:border-gn-gold"
                              />
                              <textarea
                                rows={3}
                                value={sec.body}
                                onChange={(e) =>
                                  setNewDescSections((prev) =>
                                    prev.map((item, sIdx) =>
                                      sIdx === idx ? { ...item, body: e.target.value } : item
                                    )
                                  )
                                }
                                placeholder="Detailed feature copy for this section..."
                                className="w-full bg-gn-black border border-gn-border px-2.5 py-1.5 text-xs text-gn-ivory focus:outline-none focus:border-gn-gold"
                              />
                            </div>

                            <div className="space-y-1.5">
                              <label className="block text-[10px] text-zinc-400 uppercase">
                                SIDE IMAGE (CLOUDINARY)
                              </label>
                              {sec.imageUrl ? (
                                <div className="relative aspect-square bg-white border border-gn-border overflow-hidden">
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img
                                    src={sec.imageUrl}
                                    alt={`Section ${idx + 1}`}
                                    className="w-full h-full object-contain"
                                  />
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setNewDescSections((prev) =>
                                        prev.map((item, sIdx) =>
                                          sIdx === idx ? { ...item, imageUrl: '' } : item
                                        )
                                      )
                                    }
                                    className="absolute top-1 right-1 px-1.5 py-0.5 bg-red-700 text-white text-[9px]"
                                  >
                                    &times;
                                  </button>
                                </div>
                              ) : (
                                <input
                                  type="file"
                                  accept="image/*"
                                  disabled={isUploadingExtra}
                                  onChange={(e) => handleDescSectionImageUpload(idx, e)}
                                  className="w-full text-[10px] text-zinc-400 file:mr-2 file:py-1 file:px-2 file:border-0 file:text-[10px] file:bg-gn-maroon file:text-white file:cursor-pointer disabled:opacity-50"
                                />
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Ingredients Text & Nutrition Label Image */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-gn-border">
                  <div>
                    <label className="block text-zinc-300 uppercase tracking-wider text-[11px] mb-1">
                      INGREDIENTS TEXT
                    </label>
                    <textarea
                      rows={3}
                      value={newIngredients}
                      onChange={(e) => setNewIngredients(e.target.value)}
                      placeholder="Whey Protein Isolate, Cocoa Solids, Digestive Enzymes..."
                      className="w-full bg-gn-black border border-gn-border px-3 py-2 text-gn-ivory focus:outline-none focus:border-gn-gold"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-zinc-300 uppercase tracking-wider text-[11px]">
                      NUTRITION / INGREDIENTS LABEL IMAGE
                    </label>
                    {newIngredientsImage?.url ? (
                      <div className="relative h-24 bg-white border border-gn-border overflow-hidden p-1">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={newIngredientsImage.url}
                          alt="Nutrition Label"
                          className="w-full h-full object-contain"
                        />
                        <button
                          type="button"
                          onClick={() => setNewIngredientsImage(null)}
                          className="absolute top-1 right-1 px-1.5 py-0.5 bg-red-700 text-white text-[9px]"
                        >
                          &times;
                        </button>
                      </div>
                    ) : (
                      <div className="p-2.5 bg-gn-black border border-gn-border">
                        <input
                          type="file"
                          accept="image/*"
                          disabled={isUploadingExtra}
                          onChange={handleIngredientsImageUpload}
                          className="w-full text-xs text-zinc-400 file:mr-3 file:py-1 file:px-2.5 file:border-0 file:text-[11px] file:bg-gn-maroon file:text-white file:cursor-pointer disabled:opacity-50"
                        />
                      </div>
                    )}
                  </div>
                </div>

                {/* Recommended Use */}
                <div>
                  <label className="block text-zinc-300 uppercase tracking-wider text-[11px] mb-1">
                    RECOMMENDED USE
                  </label>
                  <textarea
                    rows={2}
                    value={newRecommendedUse}
                    onChange={(e) => setNewRecommendedUse(e.target.value)}
                    placeholder="Mix 1 scoop (33g) with 250ml cold water immediately post-workout..."
                    className="w-full bg-gn-black border border-gn-border px-3 py-2 text-gn-ivory focus:outline-none focus:border-gn-gold"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-gn-border">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2.5 bg-gn-black border border-gn-border text-zinc-400 hover:text-white uppercase font-mono text-xs"
                >
                  CANCEL
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || isUploadingImage || isUploadingExtra}
                  className="px-6 py-2.5 bg-gn-gold hover:bg-yellow-400 text-gn-black font-mono font-bold text-xs uppercase tracking-wider transition-colors shadow-lg disabled:opacity-50"
                >
                  {isUploadingImage || isUploadingExtra
                    ? 'UPLOADING IMAGE...'
                    : isSubmitting
                    ? 'SAVING...'
                    : editingProductId
                    ? 'UPDATE PRODUCT'
                    : '+ CREATE & PUBLISH PRODUCT'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4">
          <div className="bg-gn-surface border border-gn-border max-w-sm w-full p-6 space-y-4">
            <div className="font-heading text-xl font-bold text-red-400 uppercase">
              CONFIRM PRODUCT REMOVAL
            </div>
            <p className="text-xs text-gn-ivory font-mono">
              Are you sure you want to remove <span className="text-gn-gold">{deleteTarget.name}</span>?
            </p>
            <p className="text-[11px] text-gn-muted font-mono leading-relaxed">
              If this product has prior order history, it will be safely archived (soft-deleted) so customer receipts and invoices remain intact.
            </p>
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-gn-border">
              <button
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 bg-gn-black border border-gn-border text-xs font-mono uppercase text-gn-ivory"
              >
                CANCEL
              </button>
              <button
                onClick={handleDelete}
                className="px-4 py-2 bg-red-800 hover:bg-red-700 text-white text-xs font-mono uppercase tracking-wider"
              >
                CONFIRM DELETE
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
