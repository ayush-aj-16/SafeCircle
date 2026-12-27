import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Clock,
  Hospital,
  MapPin,
  Navigation,
  Phone,
  Plus,
  Send,
  Shield,
  ShieldCheck,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SafetyMap } from '../components/SafetyMap';
import {
  JourneyCompassIllustration,
  PastelEmptyState,
  PastelIconOrb,
  RouteRibbonIllustration,
} from '../components/PastelDecor';
import { computeSafeRoutes, formatCountdown, formatDistance, haversineMeters } from '../lib/safetyMath';
import type { SafePlaceItem } from '../types/app';

const DESTINATION_PRESETS = [
  { label: 'University Main Gate', lat: 18.5361, lng: 73.8312 },
  { label: 'Transit Plaza Station', lat: 18.5259, lng: 73.8425 },
  { label: 'North Medical Center', lat: 18.5284, lng: 73.8512 },
  { label: 'Main Boulevard Pharmacy', lat: 18.5319, lng: 73.8539 },
];

export const SafeRouteScreen: React.FC = () => {
  const { location, safePlaces, unsafeZones, quotaExceeded, setScreen, setJourneyPrefill, t } = useApp();
  const [selectedDestIdx, setSelectedDestIdx] = useState(1);
  const [preferNetworkRoutes, setPreferNetworkRoutes] = useState(true);
  const [selectedRouteId, setSelectedRouteId] = useState('safer');

  const destination = DESTINATION_PRESETS[selectedDestIdx];
  const routes = useMemo(() => {
    const computed = computeSafeRoutes(location, destination, unsafeZones, safePlaces);
    if (!preferNetworkRoutes) return computed;
    return [...computed].sort(
      (a, b) =>
        b.safetyScore + b.networkCoverageScore * 0.25 - (a.safetyScore + a.networkCoverageScore * 0.25),
    );
  }, [location.lat, location.lng, destination.lat, destination.lng, unsafeZones, safePlaces, preferNetworkRoutes]);

  const safestRoute = routes[0];
  const activeRoute = routes.find((r) => r.id === selectedRouteId) || routes[0];

  const networkBadge = (status: 'online' | 'available' | 'offline') => {
    if (status === 'online') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#E4F5EA] text-[#1E5C41] text-[11px] font-bold">
          <Wifi className="w-3 h-3" />
          Online Ahead
        </span>
      );
    }
    if (status === 'available') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#E5F2FF] text-[#2F64BA] text-[11px] font-bold">
          <Wifi className="w-3 h-3" />
          Available Ahead
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FFE3DC] text-[#9C3325] text-[11px] font-bold">
        <WifiOff className="w-3 h-3" />
        Offline Ahead
      </span>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#493B59]">{t('safeRouteTitle')}</h1>
          <p className="text-sm text-[#6E5F7E] mt-1">
            Compares candidate corridors using Haversine distances and Dijkstra weighted risk scoring.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setScreen('report')}
          className="inline-flex items-center gap-2 rounded-full bg-[#FFDFDA] border border-[#F5B7AC] px-4 py-2 text-xs font-bold text-[#9C3325] hover:brightness-97 transition cursor-pointer"
        >
          <AlertTriangle className="w-3.5 h-3.5" />
          Report Unsafe Spot
        </button>
      </div>

      <div className="rounded-[30px] border-2 border-white bg-gradient-to-r from-[#ECFAF2] via-[#F2F7FF] to-[#F4ECFF] p-5 sm:p-6 shadow-[0_14px_32px_-16px_rgba(116,86,201,0.2)] grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
        <div className="md:col-span-7 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-xs font-bold text-[#2D8A64]">Well-Lit &amp; Network-Connected Corridor Planner</p>
            {safestRoute && networkBadge(safestRoute.networkStatusAhead)}
          </div>
          <p className="text-xs sm:text-sm text-[#584A69] leading-relaxed">
            <strong>Recommended Safest Way:</strong> Prefer routes where mobile network is <strong>Online / Available</strong> ahead ({safestRoute?.name} — {safestRoute?.safetyScore}/100 safety, {safestRoute?.networkCoverageScore}% signal). Safety scores are estimates, never a guarantee.
          </p>
        </div>
        <div className="md:col-span-5 h-24 sm:h-28 overflow-hidden rounded-2xl">
          <RouteRibbonIllustration className="w-full h-full object-cover" />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8">
          <SafetyMap
            center={{
              lat: (location.lat + destination.lat) / 2,
              lng: (location.lng + destination.lng) / 2,
            }}
            userLocation={location}
            safePlaces={safePlaces.filter((p) => p.verificationStatus === 'verified')}
            unsafeZones={unsafeZones}
            routes={routes}
            selectedRouteId={activeRoute?.id}
            heightClass="h-[420px] lg:h-[500px]"
            quotaExceeded={quotaExceeded}
          />
        </div>

        <div className="lg:col-span-4 space-y-4">
          <div className="pastel-card p-5 space-y-3">
            <label className="block text-xs font-bold text-[#6E5F7E]">
              Select destination corridor
              <select
                value={selectedDestIdx}
                onChange={(e) => setSelectedDestIdx(Number(e.target.value))}
                className="mt-2 w-full pastel-input px-3.5 py-2.5 text-sm font-semibold"
              >
                {DESTINATION_PRESETS.map((d, idx) => (
                  <option key={d.label} value={idx}>
                    {d.label}
                  </option>
                ))}
              </select>
            </label>
            {activeRoute && (
              <div className="rounded-2xl bg-[#F5EFFF] border border-[#DFD2FA] px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#5B41A8]">Estimated time</span>
                <span className="font-mono font-bold text-[#493B59] tabular-nums">
                  ~{activeRoute.estimatedMinutes} min ({formatDistance(activeRoute.distanceMeters)})
                </span>
              </div>
            )}
            <label className="flex items-center justify-between gap-2 pt-1 text-xs font-semibold text-[#493B59] cursor-pointer">
              <span>Prefer routes with network available</span>
              <input
                type="checkbox"
                checked={preferNetworkRoutes}
                onChange={(e) => setPreferNetworkRoutes(e.target.checked)}
                className="accent-[#2D8A64]"
              />
            </label>
          </div>

          <div className="space-y-3">
            {routes.map((route, idx) => {
              const selected = route.id === activeRoute?.id;
              return (
                <button
                  key={route.id}
                  type="button"
                  onClick={() => setSelectedRouteId(route.id)}
                  className={`w-full text-left rounded-[26px] border-2 p-4 transition-all cursor-pointer space-y-2 ${
                    selected
                      ? 'border-white bg-gradient-to-br from-[#EFE6FF] via-[#FFF0F7] to-[#E5F2FF] shadow-[0_14px_28px_-14px_rgba(116,86,201,0.34)]'
                      : 'border-white/90 bg-white/88 hover:bg-white shadow-sm'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-display text-sm font-semibold text-[#493B59]">{route.tag}</span>
                      {idx === 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-[#6F53C4] text-white text-[10px] font-bold">
                          Safest Way
                        </span>
                      )}
                    </div>
                    <span className="font-mono text-sm font-bold tabular-nums text-[#6F53C4]">
                      {route.safetyScore}/100 est.
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    {networkBadge(route.networkStatusAhead)}
                    <span className="text-[11px] font-mono font-bold text-[#6E5F7E]">
                      Network {route.networkCoverageScore}%
                    </span>
                  </div>
                  <p className="text-xs text-[#6E5F7E] leading-relaxed">{route.summary}</p>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-[#6E5F7E] tabular-nums pt-1">
                    <span>{route.estimatedMinutes} min</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatDistance(route.distanceMeters)}</span>
                    <span aria-hidden="true">·</span>
                    <span>Lighting {route.lightingScore}%</span>
                    <span aria-hidden="true">·</span>
                    <span>Activity {route.activityScore}%</span>
                  </div>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => {
              if (activeRoute) {
                setJourneyPrefill({
                  destinationLabel: destination.label,
                  destLat: destination.lat,
                  destLng: destination.lng,
                  etaMinutes: activeRoute.estimatedMinutes,
                  routeSafetyEstimate: activeRoute.safetyScore,
                });
              }
              setScreen('safecircle');
            }}
            className="w-full py-3.5 rounded-full pastel-btn-primary text-sm font-display font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Navigation className="w-4 h-4" />
            Track with SafeCircle
          </button>
        </div>
      </div>

      {/* Safe Route Comparison Table */}
      <section className="pastel-card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#493B59]">
              {t('safeRouteCompareTitle')}
            </h2>
            <p className="text-xs text-[#6E5F7E]">
              Compare safety score, network status ahead (Online / Available / Offline), lighting, and ETA side by side.
            </p>
          </div>
          <span className="text-xs font-bold text-[#2D8A64]">
            Best Choice: {safestRoute?.name}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-[#EFE4EE] text-[#6E5F7E]">
                <th className="py-2.5 pr-3 font-bold">Route</th>
                <th className="py-2.5 px-3 font-bold">Safety Score</th>
                <th className="py-2.5 px-3 font-bold">Status Ahead</th>
                <th className="py-2.5 px-3 font-bold">Network</th>
                <th className="py-2.5 px-3 font-bold">Lighting / Activity</th>
                <th className="py-2.5 pl-3 font-bold">Time / Distance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3E8F1]">
              {routes.map((r, idx) => {
                const isSelected = r.id === activeRoute?.id;
                return (
                  <tr
                    key={r.id}
                    onClick={() => setSelectedRouteId(r.id)}
                    className={`cursor-pointer transition-colors ${
                      isSelected ? 'bg-[#F5EFFF]' : 'hover:bg-[#FAF7FC]'
                    }`}
                  >
                    <td className="py-3 pr-3">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-[#493B59]">{r.name}</span>
                        {idx === 0 && (
                          <span className="px-2 py-0.5 rounded-full bg-[#E4F5EA] text-[#1E5C41] text-[10px] font-bold">
                            Safest Way
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-3 font-mono font-bold text-[#6F53C4]">{r.safetyScore}/100</td>
                    <td className="py-3 px-3">{networkBadge(r.networkStatusAhead)}</td>
                    <td className="py-3 px-3 font-mono font-semibold text-[#493B59]">{r.networkCoverageScore}%</td>
                    <td className="py-3 px-3 text-[#6E5F7E]">{r.lightingScore}% / {r.activityScore}%</td>
                    <td className="py-3 pl-3 text-[#6E5F7E]">{r.estimatedMinutes} min · {formatDistance(r.distanceMeters)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

export const SafeCircleJourneyScreen: React.FC = () => {
  const {
    activeJourney,
    journeyPrefill,
    startJourney,
    checkInJourney,
    extendJourneyEta,
    simulateJourneyEtaExpired,
    escalateJourney,
    completeJourney,
    openEtaSafetyCheck,
    etaSafetyCheckRemaining,
    contacts,
    location,
    safePlaces,
    unsafeZones,
    quotaExceeded,
    sendFamilyChatMessage,
    showToast,
    t,
  } = useApp();

  const [destinationLabel, setDestinationLabel] = useState(
    journeyPrefill?.destinationLabel || 'Transit Plaza Station',
  );
  const [etaMinutes, setEtaMinutes] = useState(journeyPrefill?.etaMinutes || 18);
  const [intervalMinutes, setIntervalMinutes] = useState(5);
  const [selectedContactIds, setSelectedContactIds] = useState<string[]>(
    contacts.slice(0, 2).map((c) => c.id),
  );
  const [askSafeArrival, setAskSafeArrival] = useState(false);
  const [vehiclePlate, setVehiclePlate] = useState('');
  const [travelPhotoUrl, setTravelPhotoUrl] = useState<string | null>(null);

  const handleTravelPhotoPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') setTravelPhotoUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSendTravelInfo = (e: React.FormEvent) => {
    e.preventDefault();
    const plate = vehiclePlate.trim().toUpperCase();
    if (!plate && !travelPhotoUrl) {
      showToast('Enter a vehicle number plate or upload a photo first.', 'warn');
      return;
    }
    const mapsUrl = `https://maps.google.com/?q=${location.lat.toFixed(5)},${location.lng.toFixed(5)}`;
    const text = `Travelling to ${activeJourney?.destinationLabel || destinationLabel}${plate ? ` · Vehicle Plate: ${plate}` : ''}. Location: ${mapsUrl}`;
    sendFamilyChatMessage('user', text, {
      ...(plate ? { vehiclePlate: plate } : {}),
      ...(travelPhotoUrl ? { imageDataUrl: travelPhotoUrl } : {}),
    });
    setVehiclePlate('');
    setTravelPhotoUrl(null);
  };

  useEffect(() => {
    if (!journeyPrefill) return;
    setDestinationLabel(journeyPrefill.destinationLabel);
    setEtaMinutes(journeyPrefill.etaMinutes);
  }, [journeyPrefill]);

  const showArrivalPrompt = askSafeArrival || activeJourney?.status === 'completed';
  const remainingSeconds =
    activeJourney?.etaRemainingSeconds ?? (activeJourney ? activeJourney.etaMinutes * 60 : 0);
  const etaWallClock = activeJourney?.etaDeadlineIso
    ? new Date(activeJourney.etaDeadlineIso).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      })
    : null;

  const toggleContact = (id: string) => {
    setSelectedContactIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  return (
    <div className="space-y-6">
      <div className="rounded-[30px] border-2 border-white bg-gradient-to-r from-[#FAF5FF] via-[#FFF7FB] to-[#EAF9F1] p-5 sm:p-6 shadow-[0_14px_32px_-16px_rgba(116,86,201,0.2)] flex flex-wrap items-center justify-between gap-4">
        <div className="max-w-xl">
          <h1 className="font-display text-3xl font-bold text-[#493B59]">SafeCircle Journey Tracking</h1>
          <p className="text-sm text-[#6E5F7E] mt-1">
            Share live progress with selected trusted contacts and trigger escalation if a check-in is missed.
          </p>
        </div>
        <JourneyCompassIllustration className="w-20 h-20 sm:w-24 sm:h-24 shrink-0" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6 space-y-5">
          {activeJourney ? (
            <div className="rounded-[30px] border-2 border-white bg-gradient-to-br from-[#F7F1FF] via-[#FFFFFF] to-[#E2F6EC]/80 p-6 space-y-5 shadow-[0_18px_38px_-16px_rgba(116,86,201,0.24)]">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p
                    className={`text-xs font-bold capitalize ${
                      activeJourney.status === 'checkin_overdue'
                        ? 'text-[#B56A07]'
                        : activeJourney.status === 'escalated'
                          ? 'text-[#C83752]'
                          : 'text-[#6F53C4]'
                    }`}
                  >
                    Active Journey · {activeJourney.status.replace('_', ' ')}
                  </p>
                  <h2 className="font-display text-2xl font-bold text-[#493B59] mt-0.5">
                    {activeJourney.destinationLabel}
                  </h2>
                  <p className="text-xs text-[#6E5F7E] mt-1 tabular-nums">
                    {etaWallClock ? `Est. arrival ${etaWallClock} · ` : ''}Check-in every {activeJourney.checkInIntervalMinutes} min · {activeJourney.contactIds.length} contact(s)
                  </p>
                </div>
                <span className="font-mono text-xl font-bold tabular-nums text-[#6F53C4]">
                  {activeJourney.progressPercent}%
                </span>
              </div>

              <div
                className={`rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-3 ${
                  activeJourney.status === 'checkin_overdue'
                    ? 'bg-[#FFF3DC] border-[#F3D08E]'
                    : activeJourney.status === 'escalated'
                      ? 'bg-[#FFE3DC] border-[#F5B7AC]'
                      : 'bg-white/90 border-[#DFD2FA]'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Clock
                    className={`w-5 h-5 ${
                      activeJourney.status === 'checkin_overdue'
                        ? 'text-[#B56A07]'
                        : activeJourney.status === 'escalated'
                          ? 'text-[#C83752]'
                          : 'text-[#6F53C4]'
                    }`}
                  />
                  <div>
                    <p className="text-[11px] font-bold text-[#6E5F7E]">
                      {activeJourney.status === 'checkin_overdue'
                        ? t('etaReachedBadge')
                        : t('etaCountdownLabel')}
                    </p>
                    <p
                      className={`font-mono text-2xl font-bold tabular-nums leading-tight ${
                        activeJourney.status === 'checkin_overdue'
                          ? 'text-[#9C650C]'
                          : activeJourney.status === 'escalated'
                            ? 'text-[#A8273E]'
                            : 'text-[#493B59]'
                      }`}
                    >
                      {formatCountdown(remainingSeconds)}
                    </p>
                  </div>
                </div>
                {activeJourney.status === 'active' && (
                  <button
                    type="button"
                    onClick={() => extendJourneyEta(5)}
                    className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full bg-[#F5EFFF] border border-[#DFD2FA] text-xs font-bold text-[#5B41A8] hover:brightness-97 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    {t('etaExtendBtn')}
                  </button>
                )}
              </div>

              <div className="w-full h-3 rounded-full bg-[#F1E9FF] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    activeJourney.status === 'checkin_overdue'
                      ? 'bg-gradient-to-r from-[#F3A833] to-[#E5734A]'
                      : activeJourney.status === 'escalated'
                        ? 'bg-gradient-to-r from-[#EB4A6A] to-[#C92A38]'
                        : 'bg-gradient-to-r from-[#8E72E8] via-[#B49AF2] to-[#5CC899]'
                  }`}
                  style={{ width: `${activeJourney.progressPercent}%` }}
                />
              </div>

              {activeJourney.status === 'checkin_overdue' && !showArrivalPrompt && (
                <div className="rounded-2xl border-2 border-[#F3D08E] bg-[#FFF8EA] p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-display text-base font-bold text-[#7A5109]">
                        {t('etaSafetyModalTitle')}
                      </p>
                      <p className="text-xs text-[#6B4B16] mt-0.5">
                        {t('etaSafetyModalSubtitle')}
                      </p>
                    </div>
                    <span className="font-mono text-sm font-bold text-[#C83752] tabular-nums shrink-0">
                      {etaSafetyCheckRemaining}s
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        void completeJourney(false);
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gradient-to-r from-[#4CC292] to-[#2D8A64] text-white text-xs font-display font-semibold cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {t('etaSafetyYesBtn')}
                    </button>
                    <button
                      type="button"
                      onClick={() => extendJourneyEta(5)}
                      className="px-4 py-2 rounded-full bg-white border border-[#DFD2FA] text-[#5B41A8] text-xs font-bold cursor-pointer"
                    >
                      {t('etaExtendBtn')}
                    </button>
                    <button
                      type="button"
                      onClick={openEtaSafetyCheck}
                      className="px-4 py-2 rounded-full bg-[#FFF0D3] border border-[#F3D08E] text-[#7A5109] text-xs font-bold cursor-pointer"
                    >
                      {t('etaAnswerCheckBtn')}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        void escalateJourney();
                      }}
                      className="px-4 py-2 rounded-full bg-[#FFDFDA] border border-[#F5B7AC] text-[#A8273E] text-xs font-bold cursor-pointer"
                    >
                      {t('etaSafetyHelpBtn')}
                    </button>
                  </div>
                </div>
              )}

              {showArrivalPrompt ? (
                <div className="rounded-2xl border-2 border-[#8AD1AE] bg-[#E8F8EF] p-4 space-y-3">
                  <p className="font-display text-base font-bold text-[#1E5C41]">
                    Journey completed — have you reached safely?
                  </p>
                  <p className="text-xs text-[#2B6E4E]">
                    Confirming safe arrival lets your trusted contacts and guardian know you are safe. If you need help, trigger SOS right away.
                  </p>
                  <div className="flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      onClick={async () => {
                        setAskSafeArrival(false);
                        await completeJourney(false);
                      }}
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#4CC292] to-[#2D8A64] text-white text-xs font-display font-semibold cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Yes, I Reached Safely
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        setAskSafeArrival(false);
                        await escalateJourney();
                      }}
                      className="px-4 py-2.5 rounded-full bg-[#FFDFDA] border border-[#F5B7AC] text-[#A8273E] text-xs font-bold cursor-pointer"
                    >
                      No, Need Help (SOS)
                    </button>
                  </div>
                </div>
              ) : activeJourney.status === 'checkin_overdue' ? (
                <div className="flex flex-wrap justify-end">
                  <button
                    type="button"
                    onClick={() => completeJourney(true)}
                    className="px-4 py-2 rounded-full bg-white border border-[#EFE4EE] text-[#6E5F7E] text-xs font-bold cursor-pointer"
                  >
                    Stop Tracking
                  </button>
                </div>
              ) : (
                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={checkInJourney}
                    className="px-5 py-2.5 rounded-full pastel-btn-primary text-xs font-display font-semibold cursor-pointer"
                  >
                    Check In Now
                  </button>
                  <button
                    type="button"
                    onClick={() => setAskSafeArrival(true)}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#4CC292] to-[#2D8A64] text-white text-xs font-display font-semibold cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Complete Journey
                  </button>
                  <button
                    type="button"
                    onClick={simulateJourneyEtaExpired}
                    className="px-4 py-2.5 rounded-full bg-[#FFF3DC] border border-[#F3D08E] text-[#7A5109] text-xs font-bold cursor-pointer"
                  >
                    {t('etaSimulateEndBtn')}
                  </button>
                  <button
                    type="button"
                    onClick={escalateJourney}
                    className="px-4 py-2.5 rounded-full bg-[#FFDFDA] border border-[#F5B7AC] text-[#A8273E] text-xs font-bold cursor-pointer"
                  >
                    Simulate Missed Check-In
                  </button>
                  <button
                    type="button"
                    onClick={() => completeJourney(true)}
                    className="px-4 py-2.5 rounded-full bg-white border border-[#EFE4EE] text-[#6E5F7E] text-xs font-bold cursor-pointer"
                  >
                    Stop Tracking
                  </button>
                </div>
              )}
            </div>
          ) : (
            <form
              className="pastel-card p-6 space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                startJourney({
                  destinationLabel: destinationLabel.trim() || 'Safe Destination',
                  destLat: journeyPrefill?.destLat ?? location.lat + 0.008,
                  destLng: journeyPrefill?.destLng ?? location.lng + 0.006,
                  etaMinutes,
                  checkInIntervalMinutes: intervalMinutes,
                  routeSafetyEstimate: journeyPrefill?.routeSafetyEstimate ?? 84,
                  contactIds: selectedContactIds,
                });
              }}
            >
              <h2 className="font-display text-lg font-semibold text-[#493B59]">Start a Tracked Journey</h2>
              <label className="block text-xs font-bold text-[#6E5F7E]">
                Destination
                <input
                  type="text"
                  required
                  value={destinationLabel}
                  onChange={(e) => setDestinationLabel(e.target.value)}
                  className="mt-1.5 w-full pastel-input px-4 py-2.5 text-sm"
                />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block text-xs font-bold text-[#6E5F7E]">
                  ETA (minutes)
                  <input
                    type="number"
                    min={1}
                    max={240}
                    value={etaMinutes}
                    onChange={(e) => setEtaMinutes(Number(e.target.value))}
                    className="mt-1.5 w-full pastel-input px-4 py-2.5 text-sm tabular-nums"
                  />
                </label>
                <label className="block text-xs font-bold text-[#6E5F7E]">
                  Check-in interval (min)
                  <input
                    type="number"
                    min={1}
                    max={60}
                    value={intervalMinutes}
                    onChange={(e) => setIntervalMinutes(Number(e.target.value))}
                    className="mt-1.5 w-full pastel-input px-4 py-2.5 text-sm tabular-nums"
                  />
                </label>
              </div>
              <div className="space-y-2">
                <p className="text-xs font-bold text-[#6E5F7E]">Select trusted contacts</p>
                <div className="space-y-2">
                  {contacts.map((c) => (
                    <label
                      key={c.id}
                      className="flex items-center justify-between gap-2 text-xs rounded-2xl border border-[#EFE4EE] bg-[#FFF8FC]/60 px-3.5 py-2.5 cursor-pointer"
                    >
                      <span className="flex items-center gap-2 font-semibold text-[#493B59]">
                        <input
                          type="checkbox"
                          checked={selectedContactIds.includes(c.id)}
                          onChange={() => toggleContact(c.id)}
                          className="accent-[#6F53C4]"
                        />
                        <span>
                          {c.name} ({c.relationship})
                        </span>
                      </span>
                      <span className="font-mono text-[#6E5F7E]">{c.phone}</span>
                    </label>
                  ))}
                </div>
              </div>
              <button
                type="submit"
                className="w-full py-3.5 rounded-full pastel-btn-primary text-sm font-display font-semibold cursor-pointer"
              >
                Start SafeCircle Journey
              </button>
            </form>
          )}

          {/* Share Travel Vehicle Number Plate / Photo to Parents */}
          <form onSubmit={handleSendTravelInfo} className="pastel-card p-6 space-y-3">
            <h2 className="font-display text-base font-semibold text-[#493B59] flex items-center gap-2">
              <Camera className="w-4 h-4 text-[#6F53C4]" />
              Share Cab / Vehicle Photo &amp; Number Plate to Parents
            </h2>
            <p className="text-xs text-[#6E5F7E]">
              Travelling by cab, auto, or bus? Send the vehicle number plate or a photo directly to your parent/guardian chat.
            </p>
            <input
              type="text"
              value={vehiclePlate}
              onChange={(e) => setVehiclePlate(e.target.value.toUpperCase())}
              placeholder="Vehicle number plate (e.g., MH 12 AB 4567)"
              className="w-full pastel-input px-4 py-2.5 text-sm font-mono uppercase"
            />
            <div className="flex flex-wrap items-center gap-2.5">
              <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white border border-[#DFD2FA] text-xs font-bold text-[#5B41A8] cursor-pointer hover:bg-[#F5EFFF]">
                <Camera className="w-3.5 h-3.5" />
                {travelPhotoUrl ? 'Change Photo' : 'Upload / Take Photo'}
                <input type="file" accept="image/*" capture="environment" onChange={handleTravelPhotoPick} className="hidden" />
              </label>
              {travelPhotoUrl && (
                <button
                  type="button"
                  onClick={() => setTravelPhotoUrl(null)}
                  className="text-xs font-bold text-[#9C3325] hover:underline cursor-pointer"
                >
                  Remove Photo
                </button>
              )}
              <button
                type="submit"
                className="ml-auto inline-flex items-center gap-1.5 px-5 py-2 rounded-full pastel-btn-primary text-xs font-display font-semibold cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                Send to Parent
              </button>
            </div>
            {travelPhotoUrl && (
              <img
                src={travelPhotoUrl}
                alt="Travel vehicle preview"
                className="w-full max-h-44 object-cover rounded-2xl border border-[#EFE4EE]"
              />
            )}
          </form>
        </div>

        <div className="lg:col-span-6">
          <SafetyMap
            center={location}
            userLocation={location}
            safePlaces={safePlaces.filter((p) => p.verificationStatus === 'verified')}
            unsafeZones={unsafeZones}
            heightClass="h-[420px]"
            quotaExceeded={quotaExceeded}
          />
        </div>
      </div>
    </div>
  );
};

export const SafeSpotScreen: React.FC = () => {
  const { safePlaces, location, suggestSafePlace, quotaExceeded } = useApp();
  const [filter, setFilter] = useState<'all' | SafePlaceItem['type']>('all');
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [type, setType] = useState<SafePlaceItem['type']>('assistance_point');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');

  const filtered = useMemo(
    () =>
      safePlaces
        .filter((p) => filter === 'all' || p.type === filter)
        .map((p) => ({ ...p, dist: haversineMeters(location, p) }))
        .sort((a, b) => a.dist - b.dist),
    [safePlaces, filter, location.lat, location.lng],
  );

  const tabs: { id: typeof filter; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'police', label: 'Police' },
    { id: 'hospital', label: 'Hospitals' },
    { id: 'campus_helpdesk', label: 'Campus' },
    { id: 'assistance_point', label: 'Help Points' },
  ];

  const iconFor = (t: SafePlaceItem['type']) => {
    if (t === 'police') {
      return (
        <PastelIconOrb tone="lavender" size="sm">
          <Shield className="w-4 h-4" />
        </PastelIconOrb>
      );
    }
    if (t === 'hospital') {
      return (
        <PastelIconOrb tone="peach" size="sm">
          <Hospital className="w-4 h-4" />
        </PastelIconOrb>
      );
    }
    if (t === 'campus_helpdesk') {
      return (
        <PastelIconOrb tone="blue" size="sm">
          <ShieldCheck className="w-4 h-4" />
        </PastelIconOrb>
      );
    }
    return (
      <PastelIconOrb tone="mint" size="sm">
        <MapPin className="w-4 h-4" />
      </PastelIconOrb>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#493B59]">SafeSpot Nearby Assistance</h1>
          <p className="text-sm text-[#6E5F7E] mt-1">
            Sorted by distance from your active coordinates. Reference entries are labeled for demo preview.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-full pastel-btn-primary px-5 py-2.5 text-xs font-display font-semibold cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Suggest Safe Spot
        </button>
      </div>

      {showAdd && (
        <form
          className="pastel-card p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
          onSubmit={async (e) => {
            e.preventDefault();
            await suggestSafePlace({
              name,
              type,
              address,
              phone: phone || 'N/A',
              hours: 'Pending verification',
              lat: location.lat + (Math.random() - 0.5) * 0.008,
              lng: location.lng + (Math.random() - 0.5) * 0.008,
            });
            setName('');
            setAddress('');
            setPhone('');
            setShowAdd(false);
          }}
        >
          <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Location name" className="pastel-input px-3.5 py-2 text-xs" />
          <select value={type} onChange={(e) => setType(e.target.value as SafePlaceItem['type'])} className="pastel-input px-3.5 py-2 text-xs">
            <option value="assistance_point">Assistance Point</option>
            <option value="safe_establishment">Safe Establishment</option>
            <option value="police">Police Station</option>
            <option value="hospital">Hospital</option>
          </select>
          <input required value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Address / landmark" className="pastel-input px-3.5 py-2 text-xs" />
          <button type="submit" className="rounded-full pastel-btn-primary text-xs font-display font-semibold py-2.5 px-4 cursor-pointer">
            Submit for Review
          </button>
        </form>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <a
          href={`https://www.google.com/maps/search/hospital/@${location.lat},${location.lng},15z`}
          target="_blank"
          rel="noreferrer"
          className="rounded-2xl border border-[#F8D6CC] bg-[#FFF4F0] p-4 flex items-center justify-between gap-3 hover:brightness-97 transition"
        >
          <div className="flex items-center gap-3">
            <PastelIconOrb tone="peach" size="sm">
              <Hospital className="w-4 h-4" />
            </PastelIconOrb>
            <div>
              <p className="font-display text-sm font-bold text-[#493B59]">Nearest Hospital</p>
              <p className="text-xs text-[#6E5F7E]">Live hospitals near GPS</p>
            </div>
          </div>
          <span className="text-xs font-bold text-[#6F53C4] shrink-0">Maps →</span>
        </a>
        <a
          href={`https://www.google.com/maps/search/medical+pharmacy/@${location.lat},${location.lng},15z`}
          target="_blank"
          rel="noreferrer"
          className="rounded-2xl border border-[#C6EBD7] bg-[#EEFAF3] p-4 flex items-center justify-between gap-3 hover:brightness-97 transition"
        >
          <div className="flex items-center gap-3">
            <PastelIconOrb tone="mint" size="sm">
              <Plus className="w-4 h-4" />
            </PastelIconOrb>
            <div>
              <p className="font-display text-sm font-bold text-[#493B59]">Nearest Medical</p>
              <p className="text-xs text-[#6E5F7E]">24/7 pharmacies &amp; clinics</p>
            </div>
          </div>
          <span className="text-xs font-bold text-[#287D58] shrink-0">Maps →</span>
        </a>
        <a
          href={`https://www.google.com/maps/search/public+toilet+washroom/@${location.lat},${location.lng},15z`}
          target="_blank"
          rel="noreferrer"
          className="rounded-2xl border border-[#CFE3FC] bg-[#EEF6FF] p-4 flex items-center justify-between gap-3 hover:brightness-97 transition"
        >
          <div className="flex items-center gap-3">
            <PastelIconOrb tone="blue" size="sm">
              <MapPin className="w-4 h-4" />
            </PastelIconOrb>
            <div>
              <p className="font-display text-sm font-bold text-[#493B59]">Public Washrooms</p>
              <p className="text-xs text-[#6E5F7E]">Nearby toilets &amp; restrooms</p>
            </div>
          </div>
          <span className="text-xs font-bold text-[#2F64BA] shrink-0">Maps →</span>
        </a>
        <a
          href={`https://www.google.com/maps/search/police+station/@${location.lat},${location.lng},15z`}
          target="_blank"
          rel="noreferrer"
          className="rounded-2xl border border-[#DFD2FA] bg-[#F3EEFF] p-4 flex items-center justify-between gap-3 hover:brightness-97 transition"
        >
          <div className="flex items-center gap-3">
            <PastelIconOrb tone="lavender" size="sm">
              <Shield className="w-4 h-4" />
            </PastelIconOrb>
            <div>
              <p className="font-display text-sm font-bold text-[#493B59]">Nearest Police</p>
              <p className="text-xs text-[#6E5F7E]">Live police stations near GPS</p>
            </div>
          </div>
          <span className="text-xs font-bold text-[#6F53C4] shrink-0">Maps →</span>
        </a>
      </div>

      <div className="flex flex-wrap gap-1.5 p-1.5 rounded-full bg-white/80 border border-white shadow-sm w-fit">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setFilter(t.id)}
            className={`px-4 py-1.5 rounded-full text-xs font-bold cursor-pointer transition-all ${
              filter === t.id
                ? 'bg-white text-[#493B59] shadow-sm'
                : 'text-[#6E5F7E] hover:text-[#493B59]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6 space-y-3">
          {filtered.length === 0 ? (
            <PastelEmptyState
              title="No matching spots yet"
              description="Try another filter tab or suggest a verified safe place in your neighborhood."
              icon={<MapPin className="w-6 h-6" />}
            />
          ) : (
            filtered.map((spot) => (
              <div
                key={spot.id}
                className="pastel-card p-4 flex items-start justify-between gap-4 hover:shadow-md transition-shadow"
              >
                <div className="flex items-start gap-3">
                  {iconFor(spot.type)}
                  <div>
                    <p className="font-display text-sm font-semibold text-[#493B59]">{spot.name}</p>
                    <p className="text-xs text-[#6E5F7E] mt-0.5">{spot.address}</p>
                    <p className="text-xs text-[#8A7B99] mt-1 tabular-nums">
                      {spot.verificationStatus} · {spot.hours} · {formatDistance(spot.dist)}
                    </p>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1.5 shrink-0 text-xs">
                  <a
                    href={`https://www.google.com/maps/dir/?api=1&destination=${spot.lat},${spot.lng}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1 rounded-full bg-[#F1E9FF] text-[#5B41A8] font-bold hover:brightness-97"
                  >
                    Navigate
                  </a>
                  {spot.phone !== 'N/A' && (
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#6E5F7E]">
                      <Phone className="w-3 h-3" />
                      {spot.phone}
                    </span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        <div className="lg:col-span-6">
          <SafetyMap
            center={location}
            userLocation={location}
            safePlaces={filtered}
            heightClass="h-[460px]"
            quotaExceeded={quotaExceeded}
          />
        </div>
      </div>
    </div>
  );
};
