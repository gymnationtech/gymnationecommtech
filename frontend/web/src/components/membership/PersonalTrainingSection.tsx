'use client';

import React, { useEffect, useState } from 'react';
import { ScrollReveal } from '../common/ScrollReveal';
import { CloseIcon, CheckIcon } from '../common/Icons';
import { apiClient } from '../../lib/api';
import { validateName, validateIndianPhone, sanitizeInput } from '../../lib/validation';

interface PTPackage {
  id: string;
  tier: string;
  trainerName: string;
  price1m: number;
  price3m: number;
  price6m: number;
  price12m: number;
  isPopular: boolean;
}

interface TrainerInfo {
  id: string;
  name: string;
  photoUrl?: string;
}

interface EnquiryTarget {
  pkg: PTPackage;
  durationLabel: string;
  price: number;
}

type DurationKey = '1m' | '3m' | '6m' | '12m';

const DURATIONS: { key: DurationKey; label: string }[] = [
  { key: '1m', label: '1 Month' },
  { key: '3m', label: '3 Months' },
  { key: '6m', label: '6 Months' },
  { key: '12m', label: '12 Months' },
];

const TIER_ORDER = ['Diamond', 'Platinum', 'Gold', 'Silver', 'Basic'];

export const PersonalTrainingSection: React.FC = () => {
  const [packages, setPackages] = useState<PTPackage[]>([]);
  const [trainerPhotos, setTrainerPhotos] = useState<Record<string, string>>({});
  const [duration, setDuration] = useState<DurationKey>('3m');

  // PT Enquiry Popup Modal State
  const [enquiryTarget, setEnquiryTarget] = useState<EnquiryTarget | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedInfo, setSubmittedInfo] = useState<{
    name: string;
    phone: string;
    coachName: string;
    tier: string;
    durationLabel: string;
  } | null>(null);

  useEffect(() => {
    const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';
    Promise.all([
      fetch(`${apiBase}/personal-training`).then((r) => r.json()).catch(() => null),
      fetch(`${apiBase}/trainers`).then((r) => r.json()).catch(() => null),
    ]).then(([ptJson, trJson]) => {
      if (ptJson?.success && Array.isArray(ptJson.data)) {
        setPackages(ptJson.data);
      }
      if (trJson?.success && Array.isArray(trJson.data)) {
        const map: Record<string, string> = {};
        trJson.data.forEach((t: TrainerInfo) => {
          if (t.name && t.photoUrl) {
            map[t.name.trim().toLowerCase()] = t.photoUrl;
          }
        });
        setTrainerPhotos(map);
      }
    });
  }, []);

  if (packages.length === 0) return null;

  const getPrice = (pkg: PTPackage) => {
    if (duration === '1m') return pkg.price1m;
    if (duration === '3m') return pkg.price3m;
    if (duration === '6m') return pkg.price6m;
    return pkg.price12m;
  };

  const openEnquiryModal = (pkg: PTPackage, durationLabel: string, price: number) => {
    setEnquiryTarget({ pkg, durationLabel, price });
    setName('');
    setPhone('');
    setMessage('');
    setErrorMsg(null);
    setSubmittedInfo(null);
  };

  const closeEnquiryModal = () => {
    setEnquiryTarget(null);
    setSubmittedInfo(null);
    setErrorMsg(null);
  };

  const handleEnquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!enquiryTarget) return;
    setErrorMsg(null);

    const nameCheck = validateName(name);
    if (!nameCheck.isValid) {
      setErrorMsg(nameCheck.error || 'Please enter your full name.');
      return;
    }

    const phoneCheck = validateIndianPhone(phone);
    if (!phoneCheck.isValid) {
      setErrorMsg(phoneCheck.error || 'Please enter a valid 10-digit mobile number.');
      return;
    }

    try {
      setSubmitting(true);
      const cleanName = sanitizeInput(name);
      const cleanMsg = sanitizeInput(message);

      const res = await apiClient.post('/personal-training/enquiries', {
        name: cleanName,
        phone: phoneCheck.cleanPhone,
        coachName: enquiryTarget.pkg.trainerName,
        tier: enquiryTarget.pkg.tier,
        duration: enquiryTarget.durationLabel,
        price: enquiryTarget.price,
        message: cleanMsg || null,
      });

      if (res.data?.success) {
        setSubmittedInfo({
          name: cleanName,
          phone: phoneCheck.cleanPhone,
          coachName: enquiryTarget.pkg.trainerName,
          tier: enquiryTarget.pkg.tier,
          durationLabel: enquiryTarget.durationLabel,
        });
      }
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || err.message || 'Failed to submit enquiry.');
    } finally {
      setSubmitting(false);
    }
  };

  // Group packages by tier in canonical order
  const grouped = TIER_ORDER.map((tier) => ({
    tier,
    items: packages.filter((p) => p.tier.toLowerCase() === tier.toLowerCase()),
  })).filter((g) => g.items.length > 0);

  return (
    <section className="py-8 px-6 lg:px-16 bg-gn-surface border-t border-gn-border">
      <div className="max-w-7xl mx-auto space-y-6">
        <ScrollReveal effect="fade-up">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="text-xs font-sans font-bold uppercase tracking-widest text-gn-gold">
                1-ON-1 DEDICATED COACHING
              </div>
              <h2 className="font-heading text-3xl sm:text-5xl font-bold uppercase tracking-tight text-gn-ivory leading-none">
                PERSONAL TRAINING <span className="font-accent text-5xl sm:text-6xl text-gn-gold lowercase">packages</span>
              </h2>
              <p className="text-sm text-zinc-600">
                Choose your coaching tier and duration. Each tier pairs you with a dedicated certified coach.
              </p>
            </div>

            <div className="inline-flex bg-white border border-gn-border p-1 shadow-sm">
              {DURATIONS.map((d) => (
                <button
                  key={d.key}
                  type="button"
                  onClick={() => setDuration(d.key)}
                  className={`px-3 sm:px-4 py-2 text-xs font-sans font-semibold uppercase tracking-wider transition-colors ${
                    duration === d.key
                      ? 'bg-gn-maroon text-white font-bold'
                      : 'text-zinc-600 hover:text-zinc-900'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>
        </ScrollReveal>

        <div className="space-y-5">
          {grouped.map((group, gIdx) => (
            <ScrollReveal effect="fade-up" delay={gIdx * 60} key={group.tier}>
              <div className="bg-white border border-gn-border p-5 space-y-4 shadow-sm">
                <div className="flex items-center justify-between border-b border-gn-border pb-4">
                  <div className="flex items-center gap-3">
                    <span className="font-heading text-2xl sm:text-3xl font-bold uppercase tracking-tight text-gn-maroon">
                      {group.tier} TIER
                    </span>
                    {group.items.some((i) => i.isPopular) && (
                      <span className="text-[10px] font-sans uppercase px-2.5 py-0.5 bg-[#F2B91D] text-black font-bold">
                        MOST POPULAR
                      </span>
                    )}
                  </div>
                  <span className="text-xs font-sans text-zinc-500 uppercase">
                    {group.items.length} {group.items.length === 1 ? 'Coach' : 'Coaches'}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {group.items.map((pkg) => {
                    const photo = trainerPhotos[pkg.trainerName.trim().toLowerCase()];
                    const durationLabel = DURATIONS.find((d) => d.key === duration)?.label || '3 Months';
                    const activePrice = getPrice(pkg);
                    return (
                      <div
                        key={pkg.id}
                        className={`p-5 bg-gn-surface border flex flex-col justify-between gap-5 ${
                          pkg.isPopular ? 'border-gn-maroon' : 'border-gn-border'
                        }`}
                      >
                        <div className="flex items-center gap-4">
                          <div className="w-16 h-16 aspect-square flex-shrink-0 overflow-hidden border-2 border-gn-maroon/40 bg-zinc-100">
                            {photo ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={photo}
                                alt={pkg.trainerName}
                                className="w-full h-full object-cover object-top"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-xs font-sans text-zinc-500">
                                COACH
                              </div>
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="text-[10px] font-sans font-semibold uppercase text-zinc-500">COACH</div>
                            <div className="font-heading text-xl font-bold uppercase text-zinc-900 truncate">
                              {pkg.trainerName}
                            </div>
                            <div className="font-heading text-2xl font-bold text-gn-maroon mt-0.5 tabular-nums">
                              ₹{activePrice.toLocaleString('en-IN')}
                              <span className="text-[11px] font-sans text-zinc-500 font-normal ml-1.5">
                                / {durationLabel}
                              </span>
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => openEnquiryModal(pkg, durationLabel, activePrice)}
                          className="block w-full text-center py-2.5 bg-gn-maroon hover:bg-gn-maroon-dark text-white text-xs font-sans uppercase tracking-wider font-bold transition-colors cursor-pointer"
                        >
                          ENQUIRE / BOOK PT
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </ScrollReveal>
          ))}
        </div>
      </div>

      {/* PT Enquiry Popup Modal + Success Confirmation Popup */}
      {enquiryTarget && (
        <div className="fixed inset-0 bg-black/75 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white border border-zinc-200 shadow-2xl max-w-md w-full p-6 space-y-5 relative">
            {submittedInfo ? (
              /* Success Popup View */
              <div className="py-4 text-center space-y-4">
                <div
                  style={{ borderRadius: '9999px' }}
                  className="w-14 h-14 bg-emerald-50 border border-emerald-200 text-emerald-600 mx-auto flex items-center justify-center"
                >
                  <CheckIcon className="w-7 h-7" />
                </div>
                <div className="space-y-1">
                  <h3 className="font-heading text-2xl font-bold text-zinc-900">
                    PT Enquiry Submitted!
                  </h3>
                  <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
                    Thank you, <strong className="text-zinc-900">{submittedInfo.name}</strong>! We have received your Personal Training request for{' '}
                    <strong className="text-[#841716]">Coach {submittedInfo.coachName}</strong> ({submittedInfo.tier} &bull; {submittedInfo.durationLabel}).
                  </p>
                </div>
                <div className="bg-[#F8FAFC] border border-zinc-200 p-3 text-xs text-zinc-600 space-y-1 text-left">
                  <div>
                    <span className="font-semibold text-zinc-900">Callback Number:</span> {submittedInfo.phone}
                  </div>
                  <div>
                    <span className="font-semibold text-zinc-900">Response Time:</span> Our coaching desk will contact you shortly.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={closeEnquiryModal}
                  className="w-full py-3 bg-[#841716] hover:bg-[#6B1211] text-white font-sans font-bold text-xs uppercase tracking-wider transition-colors"
                >
                  DONE &amp; CLOSE
                </button>
              </div>
            ) : (
              /* PT Enquiry Form View */
              <>
                <div className="flex items-start justify-between border-b border-zinc-200 pb-3">
                  <div>
                    <div className="text-[11px] font-sans font-bold uppercase tracking-wider text-[#841716]">
                      {enquiryTarget.pkg.tier} TIER &bull; {enquiryTarget.durationLabel}
                    </div>
                    <h3 className="font-heading text-xl font-bold text-zinc-900 mt-0.5">
                      Personal Training Enquiry
                    </h3>
                    <div className="text-xs text-zinc-500 mt-0.5 tabular-nums">
                      Package Fee: ₹{enquiryTarget.price.toLocaleString('en-IN')} / {enquiryTarget.durationLabel}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={closeEnquiryModal}
                    className="p-1 text-zinc-400 hover:text-zinc-900 transition-colors"
                    aria-label="Close"
                  >
                    <CloseIcon className="w-5 h-5" />
                  </button>
                </div>

                {errorMsg && (
                  <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs font-sans">
                    {errorMsg}
                  </div>
                )}

                <form onSubmit={handleEnquirySubmit} className="space-y-3.5 text-xs font-sans">
                  <div>
                    <label className="block text-zinc-700 font-semibold uppercase mb-1">
                      Selected Coach *
                    </label>
                    <input
                      type="text"
                      readOnly
                      value={enquiryTarget.pkg.trainerName}
                      className="w-full bg-[#F8FAFC] border border-zinc-300 px-3 py-2.5 text-zinc-900 font-bold focus:outline-none cursor-default"
                    />
                  </div>

                  <div>
                    <label className="block text-zinc-700 font-semibold uppercase mb-1">
                      Your Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Enter your full name"
                      className="w-full bg-white border border-zinc-300 px-3 py-2.5 text-zinc-900 focus:outline-none focus:border-[#841716]"
                    />
                  </div>

                  <div>
                    <label className="block text-zinc-700 font-semibold uppercase mb-1">
                      Mobile Number *
                    </label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="w-full bg-white border border-zinc-300 px-3 py-2.5 text-zinc-900 focus:outline-none focus:border-[#841716]"
                    />
                  </div>

                  <div>
                    <label className="block text-zinc-700 font-semibold uppercase mb-1">
                      Enquiry Message
                    </label>
                    <textarea
                      rows={3}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Share your fitness goals, preferred time slot, or any questions..."
                      className="w-full bg-white border border-zinc-300 px-3 py-2.5 text-zinc-900 focus:outline-none focus:border-[#841716] resize-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-3 bg-[#841716] hover:bg-[#6B1211] text-white font-sans font-bold text-xs uppercase tracking-wider transition-colors disabled:opacity-50 shadow-sm"
                  >
                    {submitting ? 'SUBMITTING ENQUIRY...' : 'SUBMIT PT ENQUIRY'}
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
