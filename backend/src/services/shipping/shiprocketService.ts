import axios from 'axios';
import { env } from '../../config/env.js';
import { logger } from '../../utils/logger.js';

interface ShiprocketTokenCache {
  token: string | null;
  expiresAt: number;
}

const tokenCache: ShiprocketTokenCache = {
  token: null,
  expiresAt: 0,
};

const SHIPROCKET_BASE_URL = 'https://apiv2.shiprocket.in/v1/external';

/**
 * Obtain or return cached Shiprocket JWT token
 */
export const getShiprocketToken = async (): Promise<string | null> => {
  if (tokenCache.token && Date.now() < tokenCache.expiresAt) {
    return tokenCache.token;
  }

  if (!env.SHIPROCKET_EMAIL || !env.SHIPROCKET_PASSWORD || env.SHIPROCKET_EMAIL.includes('dummy')) {
    return null;
  }

  try {
    const res = await axios.post(`${SHIPROCKET_BASE_URL}/auth/login`, {
      email: env.SHIPROCKET_EMAIL,
      password: env.SHIPROCKET_PASSWORD,
    });

    if (res.data?.token) {
      tokenCache.token = res.data.token;
      // Expire 1 day before the standard 10-day expiration
      tokenCache.expiresAt = Date.now() + 9 * 24 * 60 * 60 * 1000;
      return tokenCache.token;
    }
  } catch (err: any) {
    logger.warn({ error: err.response?.data || err.message }, 'Failed to login to Shiprocket, falling back to simulator');
  }

  return null;
};

export interface ServiceabilityCourier {
  courierId: number;
  courierName: string;
  rate: number; // in rupees
  etd: string; // Estimated delivery date / days
  isCodAvailable: boolean;
  zone?: string;
  rating?: number;
  isRecommended?: boolean;
}

export interface ServiceabilityResponse {
  isServiceable: boolean;
  isSuratLocal: boolean;
  couriers: ServiceabilityCourier[];
  cheapestRate: number;
  estimatedDays: string;
  storePickupAvailable: boolean;
}

/**
 * Check courier serviceability for a delivery pincode
 */
export const checkPincodeServiceability = async (params: {
  pickupPincode?: string;
  deliveryPincode: string;
  weightKg?: number;
  isCod?: boolean;
}): Promise<ServiceabilityResponse> => {
  const {
    pickupPincode = process.env.SHIPROCKET_PICKUP_PINCODE || '395001',
    deliveryPincode,
    weightKg = 1.0,
    isCod = false,
  } = params;
  const isSurat = deliveryPincode.startsWith('395');
  const token = await getShiprocketToken();

  if (token) {
    try {
      const res = await axios.get(`${SHIPROCKET_BASE_URL}/courier/serviceability/`, {
        headers: { Authorization: `Bearer ${token}` },
        params: {
          pickup_postcode: pickupPincode,
          delivery_postcode: deliveryPincode,
          weight: Math.max(0.5, weightKg),
          cod: isCod ? 1 : 0,
        },
      });

      const data = res.data?.data;
      if (data && data.available_courier_companies?.length > 0) {
        const recommendedId = Number(data.recommended_courier_company_id || 0);
        const mapCourier = (c: any): ServiceabilityCourier => ({
          courierId: Number(c.courier_company_id),
          courierName: c.courier_name,
          rate: Math.round(Number(c.rate) || 80),
          etd: c.etd || '3-4 business days',
          isCodAvailable: Boolean(c.cod),
          zone: c.zone || undefined,
          rating: c.rating ? Number(c.rating) : undefined,
          isRecommended: recommendedId > 0 && Number(c.courier_company_id) === recommendedId,
        });

        const couriers: ServiceabilityCourier[] = data.available_courier_companies
          .map(mapCourier)
          .filter((c: ServiceabilityCourier) => (!isCod ? true : c.isCodAvailable));

        const finalCouriers =
          couriers.length > 0 ? couriers : data.available_courier_companies.map(mapCourier);

        finalCouriers.sort((a: ServiceabilityCourier, b: ServiceabilityCourier) => {
          if (a.isRecommended && !b.isRecommended) return -1;
          if (!a.isRecommended && b.isRecommended) return 1;
          return a.rate - b.rate;
        });

        const cheapest = finalCouriers[0]?.rate ?? 80;
        return {
          isServiceable: true,
          isSuratLocal: isSurat,
          couriers: finalCouriers,
          cheapestRate: cheapest,
          estimatedDays: finalCouriers[0]?.etd || '3-4 business days',
          storePickupAvailable: isSurat,
        };
      }
    } catch (err: any) {
      logger.warn({ error: err.response?.data || err.message }, 'Shiprocket serviceability query failed, using simulator');
    }
  }

  // High-fidelity Simulator fallback
  const isGuaranteedIndiaPincode = /^[1-9][0-9]{5}$/.test(deliveryPincode);
  if (!isGuaranteedIndiaPincode) {
    return {
      isServiceable: false,
      isSuratLocal: false,
      couriers: [],
      cheapestRate: 0,
      estimatedDays: 'N/A',
      storePickupAvailable: false,
    };
  }

  const baseRate = isSurat ? 40 : 80;
  const simulatedCouriers: ServiceabilityCourier[] = [
    {
      courierId: 1,
      courierName: 'Delhivery Surface',
      rate: baseRate,
      etd: isSurat ? '1 business day' : '3-4 business days',
      isCodAvailable: true,
    },
    {
      courierId: 2,
      courierName: 'Blue Dart Air Express',
      rate: baseRate + 45,
      etd: isSurat ? 'Same day / 24 hours' : '2 business days',
      isCodAvailable: true,
    },
    {
      courierId: 3,
      courierName: 'Shadowfax Local/Regional',
      rate: baseRate + 15,
      etd: isSurat ? '1 business day' : '4-5 business days',
      isCodAvailable: !isCod,
    },
  ];

  return {
    isServiceable: true,
    isSuratLocal: isSurat,
    couriers: simulatedCouriers,
    cheapestRate: baseRate,
    estimatedDays: isSurat ? '1-2 business days (Same Day Surat)' : '3-4 business days',
    storePickupAvailable: isSurat,
  };
};

export interface CreateShipmentPayload {
  orderNumber: string;
  orderDate: Date;
  customerName: string;
  email: string;
  phone: string;
  shippingAddress: {
    line1: string;
    line2?: string | null;
    city: string;
    state: string;
    pincode: string;
    country?: string;
  };
  items: Array<{
    name: string;
    sku: string;
    qty: number;
    pricePaise: number;
  }>;
  paymentMethod: 'ONLINE' | 'COD' | 'STORE_PICKUP';
  subtotalPaise: number;
  discountPaise: number;
  shippingFeePaise: number;
  totalPaise: number;
  weightKg?: number;
  courierId?: number;
  existingShiprocketOrderId?: string | null;
  existingShipmentId?: string | null;
}

export interface ShipmentResult {
  shiprocketOrderId: string;
  shipmentId: string;
  awb: string;
  courierName: string;
  status: string;
  labelUrl?: string;
  manifestUrl?: string;
  trackingUrl?: string;
}

const buildShiprocketOrderData = (payload: CreateShipmentPayload) => {
  const totalWeight = Math.max(0.5, payload.weightKg || 1.2);
  return {
    order_id: payload.orderNumber,
    order_date: payload.orderDate.toISOString().slice(0, 19).replace('T', ' '),
    pickup_location: process.env.SHIPROCKET_PICKUP_LOCATION || 'work',
    channel_id: '',
    comment: `GymNation Order ${payload.orderNumber}`,
    billing_customer_name: payload.customerName,
    billing_last_name: '',
    billing_address: payload.shippingAddress.line1,
    billing_address_2: payload.shippingAddress.line2 || '',
    billing_city: payload.shippingAddress.city,
    billing_pincode: payload.shippingAddress.pincode,
    billing_state: payload.shippingAddress.state,
    billing_country: payload.shippingAddress.country || 'India',
    billing_email: payload.email,
    billing_phone: payload.phone,
    shipping_is_billing: true,
    order_items: payload.items.map((item) => ({
      name: item.name,
      sku: item.sku,
      units: item.qty,
      selling_price: Math.round(item.pricePaise / 100),
      discount: 0,
      tax: 18,
      hsn: 21069099,
    })),
    payment_method: payload.paymentMethod === 'COD' ? 'COD' : 'Prepaid',
    shipping_charges: Math.round(payload.shippingFeePaise / 100),
    giftwrap_charges: 0,
    transaction_charges: 0,
    total_discount: Math.round(payload.discountPaise / 100),
    sub_total: Math.round(payload.subtotalPaise / 100),
    length: 20,
    breadth: 15,
    height: 15,
    weight: totalWeight,
  };
};

const postShiprocketAdhocOrder = async (
  token: string,
  payload: CreateShipmentPayload
): Promise<{ shiprocketOrderId: string; shipmentId: string }> => {
  const orderData = buildShiprocketOrderData(payload);
  try {
    const createRes = await axios.post(`${SHIPROCKET_BASE_URL}/orders/create/adhoc`, orderData, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return {
      shiprocketOrderId: String(createRes.data?.order_id || ''),
      shipmentId: String(createRes.data?.shipment_id || ''),
    };
  } catch (err: any) {
    const errText = JSON.stringify(err.response?.data || err.message || '').toLowerCase();
    if (errText.includes('order_id') || errText.includes('already') || errText.includes('duplicate')) {
      const retryData = {
        ...orderData,
        order_id: `${payload.orderNumber}-${Date.now().toString().slice(-4)}`,
      };
      const retryRes = await axios.post(`${SHIPROCKET_BASE_URL}/orders/create/adhoc`, retryData, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return {
        shiprocketOrderId: String(retryRes.data?.order_id || ''),
        shipmentId: String(retryRes.data?.shipment_id || ''),
      };
    }
    throw err;
  }
};

/**
 * Create order in Shiprocket at checkout without assigning AWB yet
 * so the order appears immediately in Shiprocket's New Orders list.
 */
export const createShiprocketOrderOnly = async (
  payload: CreateShipmentPayload
): Promise<{ shiprocketOrderId: string; shipmentId: string } | null> => {
  if (payload.paymentMethod === 'STORE_PICKUP') {
    return null;
  }

  const token = await getShiprocketToken();
  if (!token) {
    return null;
  }

  try {
    const { shiprocketOrderId, shipmentId } = await postShiprocketAdhocOrder(token, payload);

    if (!shiprocketOrderId || !shipmentId) {
      logger.warn({ orderNumber: payload.orderNumber }, 'Shiprocket order created without IDs');
      return null;
    }

    return { shiprocketOrderId, shipmentId };
  } catch (err: any) {
    logger.warn(
      { error: err.response?.data || err.message, orderNumber: payload.orderNumber },
      'Shiprocket checkout order sync failed (will retry on admin SHIP)'
    );
    return null;
  }
};

/**
 * Create order (if not already synced at checkout) and assign AWB in Shiprocket
 */
export const createShiprocketShipment = async (
  payload: CreateShipmentPayload
): Promise<ShipmentResult> => {
  const token = await getShiprocketToken();

  if (token) {
    try {
      const hasExistingLiveShipment =
        Boolean(payload.existingShipmentId) && !String(payload.existingShipmentId).startsWith('SHP-');

      let srOrderId = payload.existingShiprocketOrderId || '';
      let srShipmentId = hasExistingLiveShipment ? String(payload.existingShipmentId) : '';

      if (!srShipmentId) {
        const created = await postShiprocketAdhocOrder(token, payload);
        srOrderId = created.shiprocketOrderId;
        srShipmentId = created.shipmentId;
      }

      let awbCode = '';
      let courierName = 'Delhivery Surface';

      // Auto-assign AWB
      if (srShipmentId) {
        try {
          const awbRes = await axios.post(
            `${SHIPROCKET_BASE_URL}/courier/assign/awb`,
            {
              shipment_id: srShipmentId,
              ...(payload.courierId ? { courier_id: payload.courierId } : {}),
            },
            { headers: { Authorization: `Bearer ${token}` } }
          );
          awbCode = awbRes.data?.response?.data?.awb_code || '';
          courierName = awbRes.data?.response?.data?.courier_name || 'Delhivery Surface';
        } catch (awbErr: any) {
          logger.warn({ error: awbErr.response?.data || awbErr.message }, 'Shiprocket AWB auto-assign failed');
        }
      }

      // Generate Label
      let labelUrl: string | undefined;
      if (srShipmentId) {
        try {
          const labelRes = await axios.post(
            `${SHIPROCKET_BASE_URL}/courier/generate/label`,
            { shipment_id: [srShipmentId] },
            { headers: { Authorization: `Bearer ${token}` } }
          );
          labelUrl = labelRes.data?.label_url;
        } catch {
          // ignore label generate error
        }
      }

      return {
        shiprocketOrderId: srOrderId || `SR-${payload.orderNumber}`,
        shipmentId: srShipmentId || `SHP-${payload.orderNumber}`,
        awb: awbCode || `AWB${Date.now()}`,
        courierName,
        status: 'MANIFESTED',
        labelUrl,
        trackingUrl: awbCode ? `https://shiprocket.co/tracking/${awbCode}` : undefined,
      };
    } catch (err: any) {
      logger.error({ error: err.response?.data || err.message }, 'Live Shiprocket order creation error, using simulator');
    }
  }

  // High-fidelity Simulator fallback
  const mockShiprocketId = `SR-${Math.floor(100000 + Math.random() * 900000)}`;
  const mockShipmentId = `SHP-${Math.floor(1000000 + Math.random() * 9000000)}`;
  const mockAwb = `GN${Math.floor(1000000000 + Math.random() * 9000000000)}IN`;
  const courier = payload.shippingAddress.pincode.startsWith('395')
    ? 'GymNation Express Surat'
    : 'Delhivery Surface';

  return {
    shiprocketOrderId: mockShiprocketId,
    shipmentId: mockShipmentId,
    awb: mockAwb,
    courierName: courier,
    status: 'READY_TO_SHIP',
    labelUrl: `https://shiprocket.co/print/label/${mockShipmentId}`,
    manifestUrl: `https://shiprocket.co/print/manifest/${mockShipmentId}`,
    trackingUrl: `https://shiprocket.co/tracking/${mockAwb}`,
  };
};

/**
 * Schedule courier pickup
 */
export const scheduleShipmentPickup = async (shipmentId: string): Promise<{ success: boolean; message: string; date?: string }> => {
  const token = await getShiprocketToken();
  if (token) {
    try {
      const res = await axios.post(
        `${SHIPROCKET_BASE_URL}/orders/address/pickup`,
        { shipment_id: [shipmentId] },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      return {
        success: true,
        message: 'Pickup scheduled successfully with courier partner.',
        date: res.data?.response?.pickup_scheduled_date,
      };
    } catch (err: any) {
      logger.warn({ error: err.response?.data || err.message }, 'Failed live pickup schedule, fallback simulated');
    }
  }

  return {
    success: true,
    message: 'Pickup scheduled for tomorrow 10:00 AM - 1:00 PM at GymNation Warehouse, Surat.',
    date: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
  };
};

/**
 * Fetch tracking details by AWB
 */
export const trackShiprocketAwb = async (awb: string): Promise<any> => {
  const token = await getShiprocketToken();
  if (token) {
    try {
      const res = await axios.get(`${SHIPROCKET_BASE_URL}/courier/track/awb/${awb}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return res.data?.tracking_data;
    } catch (err: any) {
      logger.warn({ error: err.response?.data || err.message }, 'Shiprocket live track failed, using simulated data');
    }
  }

  return {
    track_status: 1,
    shipment_status: 'IN_TRANSIT',
    shipment_track: [
      {
        current_status: 'IN_TRANSIT',
        location: 'Surat Hub, Gujarat',
        date: new Date().toISOString(),
        activity: 'Package dispatched from GymNation Facility via Delhivery',
      },
      {
        current_status: 'MANIFESTED',
        location: 'Adajan, Surat, Gujarat',
        date: new Date(Date.now() - 3600000 * 4).toISOString(),
        activity: 'Shipment created and AWB assigned',
      },
    ],
  };
};

/**
 * Fetch live order status from Shiprocket by Shiprocket Order ID
 */
export const getShiprocketOrderStatus = async (shiprocketOrderId: string): Promise<string | null> => {
  if (!shiprocketOrderId || shiprocketOrderId.startsWith('SR-')) return null;
  const token = await getShiprocketToken();
  if (!token) return null;

  try {
    const res = await axios.get(`${SHIPROCKET_BASE_URL}/orders/show/${shiprocketOrderId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const status = res.data?.data?.status;
    return status ? String(status).toUpperCase() : null;
  } catch (err: any) {
    logger.warn({ error: err.response?.data || err.message, shiprocketOrderId }, 'Failed to fetch Shiprocket order status');
    return null;
  }
};

/**
 * Cancel an order on Shiprocket when cancelled in Admin Panel
 */
export const cancelShiprocketOrder = async (shiprocketOrderId: string): Promise<boolean> => {
  if (!shiprocketOrderId || shiprocketOrderId.startsWith('SR-')) return false;
  const token = await getShiprocketToken();
  if (!token) return false;

  try {
    await axios.post(
      `${SHIPROCKET_BASE_URL}/orders/cancel`,
      { ids: [Number(shiprocketOrderId)] },
      { headers: { Authorization: `Bearer ${token}` } }
    );
    return true;
  } catch (err: any) {
    logger.warn({ error: err.response?.data || err.message, shiprocketOrderId }, 'Failed to cancel Shiprocket order');
    return false;
  }
};
