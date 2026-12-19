'use client';

import React, { useEffect, useState } from 'react';
import { apiClient } from '../../lib/api';

export interface CourierOption {
  courierId: number;
  courierName: string;
  rate: number;
  etd: string;
  isCodAvailable: boolean;
  zone?: string;
  rating?: number;
  isRecommended?: boolean;
}

interface ShipCourierModalProps {
  orderId: string;
  orderNumber: string;
  onClose: () => void;
  onSuccess: (result: { awb: string; courierName: string; order: any; shipment: any }) => void;
}

export const ShipCourierModal: React.FC<ShipCourierModalProps> = ({
  orderId,
  orderNumber,
  onClose,
  onSuccess,
}) => {
  const [weightKg, setWeightKg] = useState('0.125');
  const [couriers, setCouriers] = useState<CourierOption[]>([]);
  const [deliveryPincode, setDeliveryPincode] = useState('');
  const [isCod, setIsCod] = useState(false);
  const [selectedCourierId, setSelectedCourierId] = useState<number | null>(null);
  const [loadingCouriers, setLoadingCouriers] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadCouriers = async (weightVal?: string) => {
    try {
      setLoadingCouriers(true);
      setError(null);
      const parsed = weightVal ? Number(weightVal) : NaN;
      const res = await apiClient.get(`/admin/orders/${orderId}/couriers`, {
        params: Number.isFinite(parsed) && parsed > 0 ? { weightKg: Math.max(0.05, parsed) } : undefined,
      });
      if (res.data?.success) {
        const list: CourierOption[] = res.data.data?.couriers || [];
        setCouriers(list);
        setDeliveryPincode(res.data.data?.deliveryPincode || '');
        setIsCod(Boolean(res.data.data?.isCod));
        if (res.data.data?.weightKg) {
          setWeightKg(String(res.data.data.weightKg));
        }
        if (list.length > 0) {
          const rec = list.find((c) => c.isRecommended) || list[0];
          setSelectedCourierId(rec.courierId);
        }
      }
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'Failed to load Shiprocket couriers');
    } finally {
      setLoadingCouriers(false);
    }
  };

  useEffect(() => {
    loadCouriers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderId]);

  const handleDispatch = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      setError(null);
      const selected = couriers.find((c) => c.courierId === selectedCourierId);
      const res = await apiClient.post(`/admin/orders/${orderId}/shiprocket`, {
        weightKg: Math.max(0.05, Number(weightKg) || 0.5),
        ...(selectedCourierId ? { courierId: selectedCourierId } : {}),
        ...(selected ? { courierName: selected.courierName } : {}),
      });
      if (res.data?.success) {
        onSuccess({
          awb: res.data.data?.shipment?.awb || '',
          courierName: res.data.data?.shipment?.courierName || selected?.courierName || '',
          order: res.data.data?.order,
          shipment: res.data.data?.shipment,
        });
      }
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'Failed to dispatch via Shiprocket');
    } finally {
      setSubmitting(false);
    }
  };

  const minRate = couriers.length > 0 ? Math.min(...couriers.map((c) => c.rate)) : 0;

  return (
    <div className="fixed inset-0 bg-black/85 z-50 flex items-start sm:items-center justify-center p-3 sm:p-4 backdrop-blur-sm overflow-y-auto">
      <div className="bg-gn-surface border border-gn-border max-w-2xl w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-4 shadow-2xl my-auto">
        <div className="flex items-center justify-between border-b border-gn-border pb-3">
          <div>
            <h3 className="font-heading text-xl font-bold uppercase text-gn-ivory">
              SELECT COURIER &bull; {orderNumber}
            </h3>
            <p className="text-[11px] font-mono text-gn-gold mt-0.5">
              LIVE SHIPROCKET RATES {deliveryPincode ? `• PINCODE ${deliveryPincode}` : ''}{' '}
              {isCod ? '• COD' : '• PREPAID'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 border border-gn-border text-xs font-mono uppercase text-zinc-400 hover:text-white"
          >
            ✕ CLOSE
          </button>
        </div>

        <form onSubmit={handleDispatch} className="space-y-4">
          <div className="flex flex-wrap items-end gap-3 bg-gn-black/60 border border-gn-border p-3">
            <div className="flex-1 min-w-[140px]">
              <label className="block text-[10px] font-mono uppercase text-zinc-400 mb-1">
                PACKAGE WEIGHT (KG) {Number(weightKg) > 0 ? `• ${Math.round(Number(weightKg) * 1000)}g` : ''}
              </label>
              <input
                type="number"
                step="0.001"
                min="0.05"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                className="w-full bg-gn-surface border border-gn-border px-3 py-2 text-xs font-mono text-gn-ivory focus:outline-none focus:border-gn-gold"
              />
            </div>
            <button
              type="button"
              onClick={() => loadCouriers(weightKg)}
              disabled={loadingCouriers}
              className="px-4 py-2 border border-gn-gold/60 text-gn-gold hover:bg-gn-gold hover:text-black text-xs font-mono uppercase font-bold transition-colors disabled:opacity-50"
            >
              {loadingCouriers ? 'FETCHING...' : '↻ REFRESH RATES'}
            </button>
          </div>

          {error && (
            <div className="p-3 bg-red-950/60 border border-red-700 text-red-300 text-xs font-mono">
              {error}
            </div>
          )}

          <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
            {loadingCouriers ? (
              <div className="p-8 text-center text-xs font-mono uppercase text-gn-muted border border-gn-border bg-gn-black/40">
                FETCHING LIVE SHIPROCKET COURIER PARTNERS...
              </div>
            ) : couriers.length === 0 ? (
              <div className="p-6 text-center text-xs font-mono text-zinc-400 border border-gn-border bg-gn-black/40">
                No specific courier list returned. Clicking Ship Now will auto-assign the best available Shiprocket courier.
              </div>
            ) : (
              couriers.map((c) => {
                const isSelected = selectedCourierId === c.courierId;
                const isCheapest = c.rate === minRate;
                return (
                  <button
                    key={c.courierId}
                    type="button"
                    onClick={() => setSelectedCourierId(c.courierId)}
                    className={`w-full text-left p-3.5 border transition-colors flex items-center justify-between gap-3 ${
                      isSelected
                        ? 'border-gn-gold bg-gn-gold/10'
                        : 'border-gn-border bg-gn-black/50 hover:border-zinc-500'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-heading font-bold text-sm uppercase text-gn-ivory">
                          {c.courierName}
                        </span>
                        {c.isRecommended && (
                          <span className="px-2 py-0.5 bg-emerald-950 text-emerald-300 border border-emerald-700 text-[9px] font-mono uppercase font-bold">
                            RECOMMENDED
                          </span>
                        )}
                        {isCheapest && (
                          <span className="px-2 py-0.5 bg-gn-gold/20 text-gn-gold border border-gn-gold/60 text-[9px] font-mono uppercase font-bold">
                            LOWEST RATE
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] font-mono text-zinc-400 flex flex-wrap items-center gap-3">
                        <span>ETA: {c.etd}</span>
                        {c.rating ? <span>★ {c.rating.toFixed(1)}</span> : null}
                        {c.zone ? <span>Zone: {c.zone}</span> : null}
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="font-heading font-extrabold text-lg text-gn-gold">
                        ₹{c.rate}
                      </div>
                      <div className="text-[10px] font-mono text-zinc-400 uppercase">
                        {isSelected ? '✓ SELECTED' : 'SELECT'}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-gn-border">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 border border-gn-border text-xs font-mono uppercase text-zinc-300 hover:text-white"
            >
              CANCEL
            </button>
            <button
              type="submit"
              disabled={submitting || loadingCouriers}
              className="px-6 py-2.5 bg-gn-gold hover:bg-white text-black font-heading font-black text-xs uppercase tracking-widest transition-colors disabled:opacity-50"
            >
              {submitting ? 'ASSIGNING AWB...' : 'SHIP NOW & ASSIGN AWB →'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
