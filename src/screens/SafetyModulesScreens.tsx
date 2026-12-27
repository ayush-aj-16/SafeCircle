import React, { useState } from 'react';
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Mic,
  MicOff,
  Plus,
  Shield,
  Star,
  Trash2,
  UserCheck,
  Volume2,
  Zap,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CAMPUS_ZONE_FREQUENCY, MEDIA_ASSETS } from '../data/demoData';
import { SafetyMap } from '../components/SafetyMap';
import { CommunityCircleIllustration, PastelIconOrb } from '../components/PastelDecor';
import { GuardianAccessManager } from './GuardianScreens';
import type { CampusIncidentItem, PhoneResponseMode } from '../types/app';

export const CampusShieldScreen: React.FC = () => {
  const {
    campusIncidents,
    submitCampusIncident,
    updateCampusIncidentStatus,
    isCampusSecurity,
    triggerEmergency,
    location,
    safePlaces,
    unsafeZones,
    quotaExceeded,
  } = useApp();

  const [zone, setZone] = useState('Science Block Parking Lot');
  const [category, setCategory] = useState<CampusIncidentItem['category']>('lighting');
  const [severity, setSeverity] = useState<CampusIncidentItem['severity']>('medium');
  const [summary, setSummary] = useState('');
  const [viewRole, setViewRole] = useState<'student' | 'security'>('student');

  return (
    <div className="space-y-6">
      <div className="relative rounded-[32px] overflow-hidden border-2 border-white shadow-[0_20px_46px_-18px_rgba(131,102,206,0.24)] grid grid-cols-1 md:grid-cols-12 bg-gradient-to-r from-[#FFF8F2] via-[#FFF6FA] to-[#EFF5FF]">
        <div className="md:col-span-6 p-6 sm:p-8 flex flex-col justify-between gap-4 relative z-10">
          <div className="space-y-1.5">
            <p className="text-xs font-bold text-[#7456C9]">
              CampusShield · Campus Safety Network
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#493B59]">
              Campus Map, Reporting &amp; Security Desk
            </h1>
          </div>
          <div>
            <button
              type="button"
              onClick={() => triggerEmergency('campus_sos', { notes: 'CampusShield urgent assistance request.' })}
              className="px-5 py-2.5 rounded-full pastel-btn-sos text-xs font-display font-semibold cursor-pointer"
            >
              Request Campus Security SOS
            </button>
          </div>
        </div>
        <div className="md:col-span-6 relative min-h-[200px] sm:min-h-[220px] overflow-hidden">
          <img
            src={MEDIA_ASSETS.campusWalkway}
            alt="Soft 3D clay campus courtyard with warm glowing pathway bollards at pastel dusk"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-right md:absolute md:inset-0"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-12 bg-gradient-to-b from-[#FFF6FA] to-transparent md:inset-y-0 md:right-auto md:w-24 md:h-auto md:bg-gradient-to-r md:from-[#FFF6FA] md:via-[#FFF6FA]/50 md:to-transparent"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1.5 p-1.5 rounded-full bg-[#F5EDF7]">
          <button
            type="button"
            onClick={() => setViewRole('student')}
            className={`px-4 py-1.5 rounded-full text-xs font-bold cursor-pointer transition-all ${
              viewRole === 'student' ? 'bg-white text-[#493B59] shadow-sm' : 'text-[#6E5F7E]'
            }`}
          >
            Student View
          </button>
          <button
            type="button"
            onClick={() => setViewRole('security')}
            className={`px-4 py-1.5 rounded-full text-xs font-bold cursor-pointer transition-all ${
              viewRole === 'security' ? 'bg-white text-[#493B59] shadow-sm' : 'text-[#6E5F7E]'
            }`}
          >
            Security Desk {isCampusSecurity ? '' : '(Preview)'}
          </button>
        </div>
        <span className="text-xs font-semibold text-[#6E5F7E]">
          Campus Security Hotline: +91-20-0000-1122 (Demo)
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6 space-y-6">
          <form
            className="pastel-card p-6 space-y-4"
            onSubmit={async (e) => {
              e.preventDefault();
              await submitCampusIncident({
                zone,
                category,
                severity,
                summary,
                lat: location.lat,
                lng: location.lng,
              });
              setSummary('');
            }}
          >
            <h2 className="font-display text-lg font-semibold text-[#493B59]">Submit Safety Complaint</h2>
            <div className="space-y-3">
              <input value={zone} onChange={(e) => setZone(e.target.value)} required placeholder="Campus zone" className="w-full pastel-input px-3.5 py-2.5 text-xs" />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <select value={category} onChange={(e) => setCategory(e.target.value as CampusIncidentItem['category'])} className="pastel-input px-3.5 py-2.5 text-xs">
                  <option value="lighting">Lighting</option>
                  <option value="stalking">Stalking</option>
                  <option value="harassment">Harassment</option>
                  <option value="trespassing">Trespassing</option>
                  <option value="infrastructure">Infrastructure</option>
                </select>
                <select value={severity} onChange={(e) => setSeverity(e.target.value as CampusIncidentItem['severity'])} className="pastel-input px-3.5 py-2.5 text-xs">
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
            </div>
            <textarea
              required
              minLength={5}
              maxLength={600}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Describe the campus hazard, lighting outage, or concern..."
              rows={3}
              className="w-full pastel-input px-3.5 py-2.5 text-sm"
            />
            <button type="submit" className="px-6 py-2.5 rounded-full pastel-btn-primary text-xs font-display font-semibold cursor-pointer">
              Submit Ticket
            </button>
          </form>

          <div className="pastel-card p-6 space-y-3">
            <h2 className="font-display text-lg font-semibold text-[#493B59]">Complaint Tracker</h2>
            <div className="divide-y divide-[#F3E8F1]">
              {campusIncidents.map((inc) => (
                <div key={inc.id} className="py-3.5 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono font-bold text-[#6F53C4]">{inc.ticketCode}</span>
                    <span className="text-[#8A7B99] font-semibold capitalize">
                      {inc.severity} · {inc.status}
                    </span>
                  </div>
                  <p className="font-display text-sm font-semibold text-[#493B59]">{inc.zone}</p>
                  <p className="text-xs text-[#6E5F7E]">{inc.summary}</p>
                  {viewRole === 'security' && (
                    <div className="flex gap-3 pt-1">
                      {(['investigating', 'resolved', 'closed'] as const).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => updateCampusIncidentStatus(inc.id, st)}
                          className="text-[11px] font-bold text-[#6F53C4] hover:underline cursor-pointer capitalize"
                        >
                          Mark {st}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 space-y-6">
          <div className="pastel-card p-6 space-y-3">
            <h2 className="font-display text-lg font-semibold text-[#493B59]">
              Campus Incident Frequency (Demo)
            </h2>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={CAMPUS_ZONE_FREQUENCY}>
                  <XAxis dataKey="zone" tick={{ fill: '#6E5F7E', fontSize: 11 }} />
                  <YAxis tick={{ fill: '#6E5F7E', fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#EFE4EE',
                      borderRadius: 16,
                      color: '#493B59',
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="reports" fill="#C4A6FF" radius={[12, 12, 0, 0]} name="Reports" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <SafetyMap
            center={{ lat: 18.5356, lng: 73.8312 }}
            safePlaces={safePlaces.filter((p) => p.type === 'campus_helpdesk' || p.type === 'police')}
            unsafeZones={unsafeZones}
            heightClass="h-[300px]"
            quotaExceeded={quotaExceeded}
          />
        </div>
      </div>
    </div>
  );
};

export const VoiceGuardScreen: React.FC = () => {
  const {
    voiceGuard,
    toggleVoiceGuard,
    updateVoiceGuardSettings,
    simulateDistressDetection,
    profile,
  } = useApp();

  const responseOptions: { id: PhoneResponseMode; label: string }[] = [
    { id: 'both', label: 'Vibration + Alarm' },
    { id: 'alarm', label: 'Loud Alarm' },
    { id: 'vibration', label: 'Strong Vibration' },
    { id: 'silent', label: 'Silent Mode' },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 pastel-card p-6 sm:p-7 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#493B59]">
                VoiceGuard AI Audio
              </h1>
              <p className="text-sm text-[#6E5F7E] mt-1 max-w-xl">
                On-device audio monitoring using Web Audio spectral analysis in this preview (production Android uses TensorFlow Lite in a foreground service). Raw audio stays on your device.
              </p>
            </div>
            <button
              type="button"
              onClick={() => toggleVoiceGuard(!voiceGuard.active)}
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-display font-semibold cursor-pointer transition-all ${
                voiceGuard.active ? 'pastel-btn-sos' : 'pastel-btn-primary'
              }`}
            >
              {voiceGuard.active ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              {voiceGuard.active ? 'Stop Listening' : 'Enable Microphone'}
            </button>
          </div>

          {voiceGuard.error && (
            <div className="rounded-2xl border border-[#F5B7AC] bg-[#FFDFDA] p-3.5 text-xs font-semibold text-[#8A291F]">
              {voiceGuard.error}
            </div>
          )}

          {/* Soft Pastel Level Meter */}
          <div className="rounded-[26px] border border-white bg-gradient-to-br from-[#F7F1FF] via-[#FFF4F9] to-[#E9F4FF] p-5 space-y-3 shadow-inner">
            <div className="flex items-center justify-between text-xs gap-2 flex-wrap">
              <span className="font-bold text-[#493B59]">{voiceGuard.peakLabel}</span>
              <span className="font-mono font-semibold tabular-nums text-[#7456C9]">
                Confidence {Math.round(voiceGuard.confidence * 100)}% / Threshold {Math.round(voiceGuard.threshold * 100)}%
              </span>
            </div>
            <div className="w-full h-3.5 rounded-full bg-white/95 border border-white overflow-hidden shadow-inner">
              <div
                className={`h-full rounded-full transition-all duration-150 ${
                  voiceGuard.confidence >= voiceGuard.threshold
                    ? 'bg-gradient-to-r from-[#FF859D] to-[#EB4A6A]'
                    : 'bg-gradient-to-r from-[#C1A6FF] via-[#F6A5C7] to-[#87C5FF]'
                }`}
                style={{ width: `${Math.max(4, voiceGuard.rmsDb)}%` }}
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold text-[#6E5F7E] tabular-nums">
              <span>Acoustic energy: {voiceGuard.rmsDb}%</span>
              <span>High-freq ratio: {voiceGuard.highFreqRatio}</span>
              <span>Alert radius: {voiceGuard.alertRadiusMeters} m</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block text-xs font-bold text-[#6E5F7E] space-y-2">
              <span className="flex justify-between">
                <span>Detection Threshold</span>
                <span className="font-mono tabular-nums text-[#493B59]">
                  {Math.round(voiceGuard.threshold * 100)}%
                </span>
              </span>
              <input
                type="range"
                min={0.45}
                max={0.95}
                step={0.01}
                value={voiceGuard.threshold}
                onChange={(e) => updateVoiceGuardSettings({ threshold: Number(e.target.value) })}
                className="w-full accent-[#6F53C4]"
              />
            </label>
            <label className="block text-xs font-bold text-[#6E5F7E] space-y-2">
              <span className="flex justify-between">
                <span className="inline-flex items-center gap-1">
                  <Volume2 className="w-3.5 h-3.5" /> Alarm Volume
                </span>
                <span className="font-mono tabular-nums text-[#493B59]">
                  {Math.round(voiceGuard.volume * 100)}%
                </span>
              </span>
              <input
                type="range"
                min={0.1}
                max={1}
                step={0.05}
                value={voiceGuard.volume}
                onChange={(e) => updateVoiceGuardSettings({ volume: Number(e.target.value) })}
                className="w-full accent-[#6F53C4]"
              />
            </label>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-bold text-[#6E5F7E]">Immediate Phone Response</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {responseOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => updateVoiceGuardSettings({ response: opt.id })}
                  className={`py-2.5 px-2.5 rounded-full border text-xs font-bold cursor-pointer transition-all ${
                    profile.sosPhoneResponse === opt.id
                      ? 'border-[#CDB7FA] bg-[#F1E9FF] text-[#5B41A8]'
                      : 'border-[#EFE4EE] bg-[#FFFCFA] text-[#6E5F7E]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-[#F3E8F1] flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => simulateDistressDetection('Scream / Cry for Help', 0.89)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#FFDFDA] border border-[#F5B7AC] text-[#A8273E] text-xs font-bold hover:brightness-97 cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5" />
              Test Scream Trigger
            </button>
            <button
              type="button"
              onClick={() => simulateDistressDetection('Glass Breaking', 0.86)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#FFF1D9] border border-[#F3D5A3] text-[#7D5514] text-xs font-bold hover:brightness-97 cursor-pointer"
            >
              Test Glass-Break Trigger
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-[32px] overflow-hidden border-2 border-white shadow-[0_20px_44px_-18px_rgba(131,102,206,0.24)] bg-gradient-to-br from-[#FFF2F8] via-[#FFFFFF] to-[#EAF3FF] flex flex-col">
          <img
            src={MEDIA_ASSETS.voiceGuardConcept}
            alt="Soft 3D clay smartphone on a lavender cloud surrounded by pastel acoustic waves and a mint shield charm"
            referrerPolicy="no-referrer"
            className="w-full flex-1 object-cover min-h-[250px]"
          />
          <div className="bg-gradient-to-r from-white/95 via-[#FFF8FC]/95 to-[#F3EEFF]/95 border-t border-white p-6 space-y-1.5">
            <p className="text-xs font-bold text-[#7456C9]">Privacy-First On-Device Processing</p>
            <p className="text-xs text-[#6E5F7E] leading-relaxed">
              Detects distress patterns (screaming, cries for help, glass breaking) without uploading continuous microphone recordings. False-positive cancellation is always one tap away.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export const TrustedContactsScreen: React.FC = () => {
  const { contacts, addContact, removeContact } = useApp();
  const [name, setName] = useState('');
  const [relationship, setRelationship] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [smsFallbackEnabled, setSmsFallbackEnabled] = useState(true);

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="font-display text-3xl font-bold text-[#493B59]">Trusted Contacts</h1>
        <p className="text-sm text-[#6E5F7E] mt-1">
          Contacts are notified in priority order during SOS, VoiceGuard, and missed check-in escalations.
        </p>
      </div>

      <form
        className="pastel-card p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
        onSubmit={async (e) => {
          e.preventDefault();
          await addContact({
            name: name.trim(),
            relationship: relationship.trim(),
            phone: phone.trim(),
            email: email.trim() || undefined,
            priority: contacts.length + 1,
            smsFallbackEnabled,
          });
          setName('');
          setRelationship('');
          setPhone('');
          setEmail('');
        }}
      >
        <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Contact name" className="pastel-input px-3.5 py-2.5 text-xs" />
        <input required value={relationship} onChange={(e) => setRelationship(e.target.value)} placeholder="Relationship" className="pastel-input px-3.5 py-2.5 text-xs" />
        <input required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone (+91...)" className="pastel-input px-3.5 py-2.5 text-xs" />
        <button type="submit" className="inline-flex items-center justify-center gap-1.5 rounded-full pastel-btn-primary text-xs font-display font-semibold py-2.5 px-4 cursor-pointer">
          <Plus className="w-3.5 h-3.5" />
          Add Contact
        </button>
        <label className="sm:col-span-2 lg:col-span-4 flex items-center gap-2 text-xs text-[#6E5F7E] cursor-pointer pt-1">
          <input type="checkbox" checked={smsFallbackEnabled} onChange={(e) => setSmsFallbackEnabled(e.target.checked)} className="accent-[#6F53C4]" />
          Include in offline SMS fallback draft (requires cellular service)
        </label>
      </form>

      <div className="pastel-card divide-y divide-[#F3E8F1]">
        {contacts.length === 0 ? (
          <div className="p-8 text-center space-y-1.5">
            <p className="font-display text-sm font-semibold text-[#493B59]">No emergency contacts added yet</p>
            <p className="text-xs text-[#6E5F7E]">
              Add your parent, guardian, or trusted friend above to enable SOS alerts, Quick Dial, and Emergency QR contact details.
            </p>
          </div>
        ) : (
          contacts.map((c) => (
            <div key={c.id} className="p-5 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <PastelIconOrb tone="blush" size="sm">
                  <span className="font-display font-bold text-xs">{c.name.slice(0, 1).toUpperCase()}</span>
                </PastelIconOrb>
                <div className="space-y-0.5">
                  <p className="font-display text-sm font-semibold text-[#493B59]">{c.name}</p>
                  <p className="text-xs text-[#6E5F7E]">
                    {c.relationship} · Priority {c.priority} · SMS fallback {c.smsFallbackEnabled ? 'on' : 'off'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-xs tabular-nums text-[#6E5F7E]">{c.phone}</span>
                <a
                  href={`tel:${c.phone}`}
                  className="px-3 py-1.5 rounded-full bg-[#E4F5EA] border border-[#8AD1AE] text-xs font-bold text-[#1E5C41] hover:brightness-97"
                >
                  Call
                </a>
                <button
                  type="button"
                  onClick={() => removeContact(c.id)}
                  className="p-2 rounded-full text-[#8A7B99] hover:text-[#E64560] hover:bg-[#FFDFDA] cursor-pointer transition-colors"
                  aria-label={`Remove ${c.name}`}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
      <GuardianAccessManager />
    </div>
  );
};

export const CommunityMapScreen: React.FC = () => {
  const {
    safetyReports,
    volunteers,
    applyVolunteer,
    notifications,
    respondNotification,
    location,
    safePlaces,
    unsafeZones,
    quotaExceeded,
    setScreen,
    profile,
    showToast,
  } = useApp();

  const [area, setArea] = useState('North University Avenue');
  const [availability, setAvailability] = useState<'daytime' | 'evening' | 'overnight' | 'flexible'>('evening');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewPlace, setReviewPlace] = useState('');
  const [reviewText, setReviewText] = useState('');
  const [reviews, setReviews] = useState<
    { id: string; author: string; rating: number; place: string; comment: string; createdAtIso: string }[]
  >(() => {
    try {
      const saved = localStorage.getItem('safecircle_user_reviews_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore storage error
    }
    return [
      {
        id: 'rev-1',
        author: 'Ananya M.',
        rating: 5,
        place: 'University Avenue Corridor',
        comment: 'Well-lit main road with active security booths and reliable mobile signal.',
        createdAtIso: new Date(Date.now() - 86400000).toISOString(),
      },
      {
        id: 'rev-2',
        author: 'Priya S.',
        rating: 4,
        place: 'Transit Plaza Station',
        comment: 'SafeCircle check-in worked smoothly on my evening commute.',
        createdAtIso: new Date(Date.now() - 172800000).toISOString(),
      },
    ];
  });

  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
      : '5.0';

  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewText.trim()) return;
    const entry = {
      id: `rev-${Date.now()}`,
      author: profile.displayName || 'SafeCircle Member',
      rating: reviewRating,
      place: reviewPlace.trim() || 'General Corridor',
      comment: reviewText.trim(),
      createdAtIso: new Date().toISOString(),
    };
    const next = [entry, ...reviews];
    setReviews(next);
    try {
      localStorage.setItem('safecircle_user_reviews_v1', JSON.stringify(next.slice(0, 30)));
    } catch {
      // ignore storage error
    }
    setReviewPlace('');
    setReviewText('');
    setReviewRating(5);
    showToast('Thank you! Your safety review has been added.', 'success');
  };

  return (
    <div className="space-y-6">
      <div className="rounded-[30px] border-2 border-white bg-gradient-to-r from-[#FFF5F0] via-[#FFF9FC] to-[#F3ECFF] p-5 sm:p-6 shadow-[0_14px_32px_-16px_rgba(116,86,201,0.2)] flex flex-wrap items-center justify-between gap-4">
        <div className="max-w-xl">
          <h1 className="font-display text-3xl font-bold text-[#493B59]">
            Community Safety Map &amp; Volunteers
          </h1>
          <p className="text-sm text-[#6E5F7E] mt-1">
            Verified community reports and opted-in nearby safety network alerts. Identities are never exposed publicly.
          </p>
        </div>
        <div className="flex items-center gap-4">
          <CommunityCircleIllustration className="w-24 h-20 hidden sm:block shrink-0" />
          <button
            type="button"
            onClick={() => setScreen('report')}
            className="rounded-full pastel-btn-primary px-5 py-2.5 text-xs font-display font-semibold cursor-pointer whitespace-nowrap"
          >
            Submit Incident Report
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-5">
          <SafetyMap
            center={location}
            userLocation={location}
            safePlaces={safePlaces.filter((p) => p.verificationStatus === 'verified')}
            unsafeZones={unsafeZones}
            heightClass="h-[380px]"
            quotaExceeded={quotaExceeded}
          />

          <div className="pastel-card p-6 space-y-3">
            <h2 className="font-display text-lg font-semibold text-[#493B59]">Community Reports Feed</h2>
            <div className="divide-y divide-[#F3E8F1]">
              {safetyReports.map((r) => (
                <div key={r.id} className="py-3.5 space-y-1">
                  <div className="flex items-center justify-between text-xs font-semibold text-[#8A7B99] capitalize">
                    <span>{r.category.replace('_', ' ')} · {r.severity}</span>
                    <span>{r.moderationStatus}</span>
                  </div>
                  <p className="font-display text-sm font-semibold text-[#493B59]">{r.title}</p>
                  <p className="text-xs text-[#6E5F7E]">{r.description}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 space-y-5">
          <div className="pastel-card p-6 space-y-3">
            <h2 className="font-display text-lg font-semibold text-[#493B59]">
              Nearby Opted-In Alerts (1 km)
            </h2>
            {notifications.map((n) => (
              <div
                key={n.id}
                className="rounded-3xl border border-[#EFE4EE] bg-gradient-to-br from-[#FFF9F4] to-[#FFFFFF] p-4 space-y-2"
              >
                <p className="font-display text-sm font-semibold text-[#493B59]">{n.title}</p>
                <p className="text-xs text-[#6E5F7E] leading-relaxed">{n.body}</p>
                <div className="flex items-center justify-between text-xs pt-1">
                  <span className="text-[#8A7B99] font-semibold tabular-nums">
                    {n.approxDistanceMeters ? `~${n.approxDistanceMeters} m away` : 'Account update'}
                  </span>
                  {n.responseAction === 'none' && n.kind === 'nearby_distress' ? (
                    <button
                      type="button"
                      onClick={() => respondNotification(n.id, 'can_help')}
                      className="px-4 py-1.5 rounded-full pastel-btn-primary text-xs font-display font-semibold cursor-pointer"
                    >
                      I Can Help
                    </button>
                  ) : (
                    <span className="text-[#6F53C4] font-bold">
                      {n.responseAction === 'can_help' ? 'Responded' : 'Read'}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>

          <form
            className="pastel-card p-6 space-y-3"
            onSubmit={async (e) => {
              e.preventDefault();
              await applyVolunteer({
                displayName: profile.displayName,
                area,
                availability,
                optedInRadiusMeters: 1000,
              });
            }}
          >
            <h2 className="font-display text-base font-semibold text-[#493B59] flex items-center gap-2.5">
              <PastelIconOrb tone="mint" size="sm">
                <UserCheck className="w-4 h-4" />
              </PastelIconOrb>
              Register as Safety Volunteer
            </h2>
            <input value={area} onChange={(e) => setArea(e.target.value)} required placeholder="Preferred corridor / area" className="w-full pastel-input px-3.5 py-2.5 text-xs" />
            <select value={availability} onChange={(e) => setAvailability(e.target.value as typeof availability)} className="w-full pastel-input px-3.5 py-2.5 text-xs">
              <option value="daytime">Daytime</option>
              <option value="evening">Evening</option>
              <option value="overnight">Overnight</option>
              <option value="flexible">Flexible</option>
            </select>
            <button type="submit" className="w-full py-3 rounded-full pastel-btn-primary text-xs font-display font-semibold cursor-pointer">
              Apply for Verification
            </button>
            <div className="pt-2 divide-y divide-[#F3E8F1] text-xs">
              {volunteers.map((v) => (
                <div key={v.id} className="py-2.5 flex items-center justify-between">
                  <span className="flex items-center gap-1.5 font-semibold text-[#493B59]">
                    <Shield className="w-3.5 h-3.5 text-[#6F53C4]" />
                    {v.displayName} · {v.area}
                  </span>
                  <span className="text-[#8A7B99] capitalize">{v.verificationStatus}</span>
                </div>
              ))}
            </div>
          </form>
        </div>
      </div>

      {/* User Reviews & Safety Ratings */}
      <section className="pastel-card p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#493B59] flex items-center gap-2">
              <Star className="w-5 h-5 text-[#E59819] fill-[#E59819]" />
              User Reviews &amp; Corridor Ratings
            </h2>
            <p className="text-xs text-[#6E5F7E] mt-0.5">
              Share feedback on route lighting, network coverage, and SafeCircle safety tools.
            </p>
          </div>
          <div className="px-4 py-1.5 rounded-full bg-[#FFFCF0] border border-[#F5DFAA] text-xs font-bold text-[#9E6716]">
            {avgRating} ★ ({reviews.length} reviews)
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form onSubmit={handleReviewSubmit} className="lg:col-span-5 space-y-3 rounded-3xl bg-[#FAF7FC] border border-[#EFE4EE] p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#493B59]">Your Rating</span>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setReviewRating(star)}
                    aria-label={`Rate ${star} stars`}
                    className="p-1 cursor-pointer"
                  >
                    <Star
                      className={`w-4 h-4 ${
                        star <= reviewRating ? 'text-[#E59819] fill-[#E59819]' : 'text-[#D3C7DD]'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>
            <input
              type="text"
              value={reviewPlace}
              onChange={(e) => setReviewPlace(e.target.value)}
              placeholder="Location or route (optional)"
              className="w-full pastel-input px-3.5 py-2 text-xs"
            />
            <textarea
              required
              rows={3}
              value={reviewText}
              onChange={(e) => setReviewText(e.target.value)}
              placeholder="Share your safety review or corridor feedback..."
              className="w-full pastel-input px-3.5 py-2 text-xs resize-none"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-full pastel-btn-primary text-xs font-display font-semibold cursor-pointer"
            >
              Submit Review
            </button>
          </form>

          <div className="lg:col-span-7 space-y-2.5 max-h-72 overflow-y-auto pr-1">
            {reviews.map((rev) => (
              <div key={rev.id} className="rounded-2xl border border-[#EFE4EE] bg-white p-4 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-[#493B59]">{rev.author}</p>
                    <p className="text-[11px] text-[#8A7B99]">{rev.place}</p>
                  </div>
                  <span className="text-xs font-bold text-[#E59819]">
                    {'★'.repeat(rev.rating)}{'☆'.repeat(5 - rev.rating)}
                  </span>
                </div>
                <p className="text-xs text-[#6E5F7E] leading-relaxed">{rev.comment}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
