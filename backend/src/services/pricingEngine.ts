import { prisma } from '../config/db.js';
import { AppError } from '../utils/response.js';
import { CouponType, PaymentMethod } from '@prisma/client';
import { checkPincodeServiceability, ServiceabilityCourier } from './shipping/shiprocketService.js';

export interface CartItemInput {
  variantId: string;
  qty: number;
}

export interface PricingResultItem {
  variantId: string;
  productId: string;
  productName: string;
  variantLabel: string;
  sku: string;
  unitPrice: number; // in paise (GST inclusive)
  qty: number;
  totalPrice: number; // unitPrice * qty in paise
  gstRate: number;
  gstAmount: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  weightGrams: number;
  stockAvailable: number;
}

export interface CartValidationResult {
  items: PricingResultItem[];
  subtotal: number; // in paise
  discount: number; // in paise
  shippingFee: number; // in paise
  taxAmount: number; // total GST included in paise
  cgstTotal: number;
  sgstTotal: number;
  igstTotal: number;
  total: number; // in paise
  totalWeightGrams: number;
  appliedCoupon: {
    code: string;
    type: CouponType;
    value: number;
    discountAmount: number;
  } | null;
  shippingRule: {
    freeShippingThreshold: number;
    isFreeShipping: boolean;
    flatShippingFee: number;
    source: 'FREE' | 'SHIPROCKET' | 'FLAT';
    totalWeightKg: number;
    selectedCourier: ServiceabilityCourier | null;
    availableCouriers: ServiceabilityCourier[];
  };
}

export const calculateCartTotals = async (params: {
  items: CartItemInput[];
  couponCode?: string | null;
  state?: string | null;
  pincode?: string | null;
  courierId?: number | null;
  paymentMethod?: PaymentMethod | 'ONLINE' | 'COD' | 'STORE_PICKUP';
}): Promise<CartValidationResult> => {
  const { items, couponCode, state = 'Gujarat', pincode, courierId, paymentMethod = 'ONLINE' } = params;

  if (!items || items.length === 0) {
    throw new AppError('Cart cannot be empty', 400);
  }

  // Merge duplicate variantIds so stock checks cannot be bypassed by splitting quantities
  const mergedMap = new Map<string, number>();
  for (const rawItem of items) {
    if (!rawItem?.variantId || !Number.isInteger(rawItem.qty) || rawItem.qty < 1 || rawItem.qty > 99) {
      throw new AppError('Invalid item quantity (must be an integer between 1 and 99)', 400);
    }
    mergedMap.set(rawItem.variantId, (mergedMap.get(rawItem.variantId) || 0) + rawItem.qty);
  }
  const normalizedItems = Array.from(mergedMap.entries()).map(([variantId, qty]) => ({ variantId, qty }));

  // 1. Fetch site settings
  const settings = await prisma.siteSetting.findUnique({ where: { id: 'singleton' } });
  if (paymentMethod === 'COD' && settings && !settings.codEnabled) {
    throw new AppError('Cash on Delivery is currently unavailable', 400);
  }
  if (paymentMethod === 'STORE_PICKUP' && settings && !settings.storePickupEnabled) {
    throw new AppError('Store Pickup is currently unavailable', 400);
  }

  const freeShippingThreshold = settings?.freeShippingThreshold ?? 0; // 0 = disabled (charge live Shiprocket rate)
  const flatShippingFee = settings?.flatShippingFee ?? 9900; // ₹99
  const codFee = settings?.codFee ?? 5000; // ₹50

  // 2. Fetch all variants with their products
  const variantIds = normalizedItems.map((i) => i.variantId);
  const dbVariants = await prisma.productVariant.findMany({
    where: { id: { in: variantIds }, isActive: true },
    include: { product: true },
  });

  const variantMap = new Map(dbVariants.map((v) => [v.id, v]));

  // Is Gujarat (Intra-state CGST + SGST) or Inter-state (IGST)
  const isGujarat =
    !state ||
    state.toLowerCase().trim() === 'gujarat' ||
    state.toLowerCase().trim() === 'gj';

  let subtotal = 0;
  let totalWeightGrams = 0;
  let totalTaxAmount = 0;
  let totalCgst = 0;
  let totalSgst = 0;
  let totalIgst = 0;

  const resultItems: PricingResultItem[] = [];

  for (const item of normalizedItems) {
    const variant = variantMap.get(item.variantId);
    if (!variant || !variant.product || variant.product.deletedAt || !variant.product.isActive) {
      throw new AppError(`Item "${item.variantId}" is no longer available`, 400);
    }

    if (item.qty <= 0) {
      throw new AppError(`Quantity for "${variant.product.name}" must be at least 1`, 400);
    }

    if (variant.stock < item.qty) {
      throw new AppError(
        `Insufficient stock for "${variant.product.name} - ${variant.label}". Available: ${variant.stock}, requested: ${item.qty}`,
        400
      );
    }

    const itemTotalPrice = variant.price * item.qty;
    subtotal += itemTotalPrice;

    const itemWeight = (variant.weightGrams || variant.product.weightGrams || 1000) * item.qty;
    totalWeightGrams += itemWeight;

    // GST calculation: prices in India are GST-inclusive
    const gstRate = variant.product.gstRate || 18.0;
    const baseAmount = Math.round(itemTotalPrice / (1 + gstRate / 100));
    const gstAmount = itemTotalPrice - baseAmount;

    let cgstAmount = 0;
    let sgstAmount = 0;
    let igstAmount = 0;

    if (isGujarat) {
      cgstAmount = Math.round(gstAmount / 2);
      sgstAmount = gstAmount - cgstAmount;
    } else {
      igstAmount = gstAmount;
    }

    totalTaxAmount += gstAmount;
    totalCgst += cgstAmount;
    totalSgst += sgstAmount;
    totalIgst += igstAmount;

    resultItems.push({
      variantId: variant.id,
      productId: variant.product.id,
      productName: variant.product.name,
      variantLabel: variant.label,
      sku: variant.sku,
      unitPrice: variant.price,
      qty: item.qty,
      totalPrice: itemTotalPrice,
      gstRate,
      gstAmount,
      cgstAmount,
      sgstAmount,
      igstAmount,
      weightGrams: itemWeight,
      stockAvailable: variant.stock,
    });
  }

  // 3. Coupon discount calculation
  let discount = 0;
  let appliedCoupon: CartValidationResult['appliedCoupon'] = null;

  if (couponCode) {
    const coupon = await prisma.coupon.findUnique({
      where: { code: couponCode.trim().toUpperCase() },
    });

    if (
      coupon &&
      coupon.isActive &&
      (!coupon.startsAt || coupon.startsAt <= new Date()) &&
      (!coupon.endsAt || coupon.endsAt >= new Date()) &&
      (!coupon.usageLimit || coupon.usedCount < coupon.usageLimit) &&
      subtotal >= coupon.minOrderValue
    ) {
      if (coupon.type === CouponType.PERCENT) {
        let calcDiscount = Math.round((subtotal * coupon.value) / 100);
        if (coupon.maxDiscount && calcDiscount > coupon.maxDiscount) {
          calcDiscount = coupon.maxDiscount;
        }
        discount = calcDiscount;
      } else if (coupon.type === CouponType.FLAT) {
        discount = Math.min(coupon.value, subtotal);
      }

      appliedCoupon = {
        code: coupon.code,
        type: coupon.type,
        value: coupon.value,
        discountAmount: discount,
      };
    }
  }

  // 4. Shipping fee calculation (Live Shiprocket weight + zone rates when pincode provided)
  let shippingFee = 0;
  const isStorePickup = paymentMethod === 'STORE_PICKUP';
  const isFreeShipping = isStorePickup || (freeShippingThreshold > 0 && subtotal >= freeShippingThreshold);
  const totalWeightKg = Math.max(0.5, Number((totalWeightGrams / 1000).toFixed(2)));
  let shippingSource: 'FREE' | 'SHIPROCKET' | 'FLAT' = isFreeShipping ? 'FREE' : 'FLAT';
  let selectedCourier: ServiceabilityCourier | null = null;
  let availableCouriers: ServiceabilityCourier[] = [];

  const cleanPin = pincode ? pincode.trim() : '';
  const hasValidPin = /^[1-9][0-9]{5}$/.test(cleanPin);

  const getZoneShippingFeePaise = (pin: string): number => {
    if (/^39[45]/.test(pin)) return 4900; // Local: Surat (₹49)
    if (/^3[6-9]/.test(pin)) return 7900;  // State: Gujarat (₹79)
    if (/^[1-9][0-9]{5}$/.test(pin)) return 9900; // Rest of India (₹99)
    return flatShippingFee;
  };

  if (!isFreeShipping) {
    if (hasValidPin) {
      const serviceability = await checkPincodeServiceability({
        deliveryPincode: cleanPin,
        weightKg: totalWeightKg,
        isCod: paymentMethod === 'COD',
      });

      if (!serviceability.isServiceable || serviceability.couriers.length === 0) {
        throw new AppError(`Delivery is not serviceable at PIN code ${cleanPin}`, 400);
      }

      availableCouriers = serviceability.couriers;
      // Prefer cost-efficient Delhivery / Xpressbees Surface (on-road) couriers first
      const surfaceCouriers = availableCouriers
        .filter((c) => !c.courierName.toLowerCase().includes('air'))
        .sort((a, b) => a.rate - b.rate);
      const preferredSurface = surfaceCouriers.find((c) => {
        const name = c.courierName.toLowerCase();
        return name.includes('delhivery') || name.includes('xpressbees');
      });
      selectedCourier =
        (courierId ? availableCouriers.find((c) => c.courierId === courierId) : null) ||
        preferredSurface ||
        surfaceCouriers[0] ||
        availableCouriers[0];
      shippingFee = Math.round(selectedCourier.rate * 100);
      shippingSource = 'SHIPROCKET';
    } else {
      shippingFee = getZoneShippingFeePaise(cleanPin);
    }
  }

  // 5. COD fee check (only add store COD fee when using flat fallback; Shiprocket cod=1 rate already includes COD charge)
  if (paymentMethod === 'COD' && settings?.codEnabled && shippingSource !== 'SHIPROCKET') {
    shippingFee += codFee;
  }

  const total = Math.max(0, subtotal - discount + shippingFee);

  if (paymentMethod === 'COD' && settings?.codMaxOrderValue && total > settings.codMaxOrderValue) {
    throw new AppError(
      `Cash on Delivery is only available for orders up to ₹${(settings.codMaxOrderValue / 100).toLocaleString('en-IN')}`,
      400
    );
  }

  return {
    items: resultItems,
    subtotal,
    discount,
    shippingFee,
    taxAmount: totalTaxAmount,
    cgstTotal: totalCgst,
    sgstTotal: totalSgst,
    igstTotal: totalIgst,
    total,
    totalWeightGrams,
    appliedCoupon,
    shippingRule: {
      freeShippingThreshold,
      isFreeShipping,
      flatShippingFee,
      source: shippingSource,
      totalWeightKg,
      selectedCourier,
      availableCouriers,
    },
  };
};
