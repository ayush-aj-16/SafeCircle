import React, { useEffect, useState } from 'react';
import {
  AlertOctagon,
  Battery,
  BatteryCharging,
  Bell,
  CheckCheck,
  CheckCircle2,
  Clock,
  Compass,
  ExternalLink,
  Hospital,
  MapPin,
  Mic,
  Navigation,
  PhoneCall,
  RefreshCw,
  Route,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Users,
  Vibrate,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
  XCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { MEDIA_ASSETS } from '../data/demoData';
import { buildSmsFallbackHref } from '../lib/offlineQueue';
import { haversineMeters } from '../lib/safetyMath';
import { audioEngine } from '../lib/audioEngine';
import { PastelIconOrb } from '../components/PastelDecor';
import { ShakeSosCard } from '../components/ShakeSosCard';
import type { PhoneResponseMode } from '../types/app';

export const DashboardScreen: React.FC = () => {
  const {
    profile,
    setScreen,
    operationalMode,
    batteryPercent,
    batteryCharging,
    location,
    locationError,
    refreshGpsLocation,
    triggerEmergency,
    activeJourney,
    voiceGuard,
    contacts,
    safePlaces,
    history,
    notifications,
    respondNotification,
    offlineQueue,
    scheduleFakeCall,
    shakeSos,
    setShakeSosEnabled,
    demoMode,
    firebaseUser,
    parentMessages,
  } = useApp();

  const nearestHospital = safePlaces
    .filter((p) => p.type === 'hospital')
    .map((p) => ({ ...p, dist: haversineMeters(location, p) }))
    .sort((a, b) => a.dist - b.dist)[0];

  const nearestPolice = safePlaces
    .filter((p) => p.type === 'police')
    .map((p) => ({ ...p, dist: haversineMeters(location, p) }))
    .sort((a, b) => a.dist - b.dist)[0];

  const formatDist = (m: number) => (m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(1)} km`);

  const nearbyAlert = notifications.find((n) => n.kind === 'nearby_distress' && n.responseAction === 'none');
  const rawName =
    (profile.displayName && profile.displayName !== 'SafeCircle Member' ? profile.displayName : '') ||
    firebaseUser?.displayName?.trim() ||
    firebaseUser?.email?.split('@')[0]?.trim() ||
    '';
  const welcomeName = rawName ? rawName.trim().split(/\s+/)[0] : 'there';

  const quickModules = [
    {
      id: 'safecircle' as const,
      title: 'Safe Journey',
      meta: activeJourney ? `${activeJourney.progressPercent}% in progress` : 'Share live ETA & check-ins',
      icon: Navigation,
      tone: 'mint' as const,
      surface: 'bg-gradient-to-br from-[#F0FBF4] via-[#FFFFFF] to-[#E3F5EA] border-white shadow-[0_10px_24px_-14px_rgba(78,186,136,0.34)]',
    },
    {
      id: 'saferoute' as const,
      title: 'SafeRoute Finder',
      meta: 'Well-lit route estimates',
      icon: Route,
      tone: 'blue' as const,
      surface: 'bg-gradient-to-br from-[#F0F7FF] via-[#FFFFFF] to-[#DFEDFF] border-white shadow-[0_10px_24px_-14px_rgba(98,155,232,0.34)]',
    },
    {
      id: 'safespot' as const,
      title: 'SafeSpot Places',
      meta: 'Police, hospitals & hubs',
      icon: MapPin,
      tone: 'peach' as const,
      surface: 'bg-gradient-to-br from-[#FFF4F0] via-[#FFFFFF] to-[#FFE1D8] border-white shadow-[0_10px_24px_-14px_rgba(235,134,116,0.34)]',
    },
    {
      id: 'campus' as const,
      title: 'CampusShield',
      meta: 'Campus map & help desk',
      icon: ShieldCheck,
      tone: 'butter' as const,
      surface: 'bg-gradient-to-br from-[#FFFCF0] via-[#FFFFFF] to-[#FFF0D3] border-white shadow-[0_10px_24px_-14px_rgba(232,175,78,0.32)]',
    },
    {
      id: 'assistant' as const,
      title: 'AI Assistant',
      meta: 'Calm real-time guidance',
      icon: Compass,
      tone: 'lavender' as const,
      surface: 'bg-gradient-to-br from-[#F8F3FF] via-[#FFFFFF] to-[#ECE2FF] border-white shadow-[0_10px_24px_-14px_rgba(143,108,224,0.34)]',
    },
    {
      id: 'voiceguard' as const,
      title: 'VoiceGuard AI',
      meta: voiceGuard.active ? 'Listening on-device' : 'Standby (mic off)',
      icon: Mic,
      tone: 'blush' as const,
      surface: 'bg-gradient-to-br from-[#FFF2F8] via-[#FFFFFF] to-[#FDE2EE] border-white shadow-[0_10px_24px_-14px_rgba(229,122,167,0.34)]',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Welcome Hero with soft pastel dusk boulevard illustration */}
      <div className="relative rounded-[32px] overflow-hidden border-2 border-white shadow-[0_20px_46px_-18px_rgba(131,102,206,0.22)] bg-gradient-to-r from-[#FFF6FA] via-[#FFF9F2] to-[#F2ECFF] grid grid-cols-1 md:grid-cols-12 items-stretch">
        <div className="md:col-span-6 p-6 sm:p-8 flex flex-col justify-between gap-4 relative z-10">
          <div className="space-y-2">
            <p className="text-xs font-bold text-[#7456C9]">
              {demoMode ? 'Demo Mode Active' : 'Cloud Synced'} · Safety Overview
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#493B59] leading-tight">
              Welcome, {welcomeName}
            </h1>
            <p className="text-sm text-[#6E5F7E] max-w-md leading-relaxed">
              Your calm, dependable companion for evening commutes, live check-ins, and immediate support whenever needed.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-[#493B59] tabular-nums">
            <span className="inline-flex items-center gap-1.5">
              {operationalMode === 'offline' ? (
                <WifiOff className="w-3.5 h-3.5 text-[#C2781A]" />
              ) : (
                <Wifi className="w-3.5 h-3.5 text-[#2D8A64]" />
              )}
              {operationalMode === 'online' ? 'Online' : operationalMode === 'low_power' ? 'Low-Power' : 'Offline'}
            </span>
            <span aria-hidden="true" className="text-[#B8A8C9]">·</span>
            <span className="inline-flex items-center gap-1.5">
              {batteryCharging ? (
                <BatteryCharging className="w-3.5 h-3.5 text-[#7456C9]" />
              ) : (
                <Battery className="w-3.5 h-3.5 text-[#6E5F7E]" />
              )}
              {batteryPercent}%
            </span>
            <span aria-hidden="true" className="text-[#B8A8C9]">·</span>
            <button
              type="button"
              onClick={refreshGpsLocation}
              className="inline-flex items-center gap-1 text-[#7456C9] font-bold hover:underline cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" />
              {location.source === 'gps' ? 'GPS Live' : 'Demo Coords'}
            </button>
          </div>
        </div>

        <div className="md:col-span-6 relative min-h-[220px] sm:min-h-[246px] overflow-hidden">
          <img
            src={MEDIA_ASSETS.heroCommute}
            alt="Young woman walking confidently down a glowing pastel city boulevard at dusk"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-[86%_22%] md:absolute md:inset-0"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-[#FFF9F2] via-[#FFF9F2]/40 to-transparent md:inset-y-0 md:right-auto md:w-28 md:h-auto md:bg-gradient-to-r md:from-[#FFF8F6] md:via-[#FFF8F6]/50 md:to-transparent"
          />
        </div>
      </div>

      {/* Main Focal Area: Prominent SOS Button + Safety Module Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-5 rounded-[32px] bg-gradient-to-b from-[#FFF6F9] via-[#FFFFFF] to-[#FFE7EE] border-2 border-white shadow-[0_20px_44px_-18px_rgba(235,74,106,0.24)] p-6 sm:p-8 flex flex-col items-center justify-center text-center space-y-5 relative overflow-hidden">

          <p className="text-xs font-bold text-[#C83752]">One-Tap Emergency Dispatch</p>

          <div className="relative flex items-center justify-center py-2">
            <span className="absolute w-48 h-48 rounded-full bg-[#FFDFDA]/75 animate-sos-ring" aria-hidden="true" />
            <span className="absolute w-40 h-40 rounded-full bg-[#FCE8F0]" aria-hidden="true" />
            <button
              type="button"
              onClick={() => triggerEmergency('manual_sos')}
              className="relative w-36 h-36 rounded-full pastel-btn-sos flex flex-col items-center justify-center gap-1 cursor-pointer"
            >
              <AlertOctagon className="w-9 h-9" />
              <span className="font-display text-3xl font-bold tracking-tight leading-none">SOS</span>
              <span className="text-[11px] font-semibold text-white/95">Tap for help</span>
            </button>
          </div>

          <p className="text-xs text-[#6E5F7E] max-w-xs leading-relaxed">
            Response: <strong className="text-[#493B59] capitalize">{profile.sosPhoneResponse}</strong> · 1 km alert radius. Instant false-positive cancel included.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => scheduleFakeCall('Mom', 'Mobile · Emergency Exit', 3)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#F1E9FF] hover:bg-[#E7DAFF] border border-[#D9C9FF] px-4 py-2 text-xs font-bold text-[#5B41A8] transition-colors cursor-pointer"
            >
              <PhoneCall className="w-3.5 h-3.5" />
              Fake Call (3s)
            </button>
            <button
              type="button"
              onClick={() => setShakeSosEnabled(!shakeSos.enabled)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-bold transition-colors cursor-pointer ${
                shakeSos.enabled
                  ? 'bg-[#E4F5EA] hover:bg-[#D5EEDF] border-[#BFE8CE] text-[#1E5C41]'
                  : 'bg-white hover:bg-[#F1E9FF] border-[#EFE4EE] text-[#493B59]'
              }`}
            >
              <Vibrate className="w-3.5 h-3.5" />
              {shakeSos.enabled ? `Shake SOS On (${shakeSos.requiredShakes}×)` : 'Enable Shake SOS'}
            </button>
            <button
              type="button"
              onClick={() => setScreen('evidence')}
              className="inline-flex items-center gap-1.5 rounded-full bg-white hover:bg-[#FCE8F0] border border-[#EFE4EE] px-4 py-2 text-xs font-bold text-[#493B59] transition-colors cursor-pointer"
            >
              Evidence Locker
            </button>
          </div>

          <p className="text-[11px] font-semibold text-[#8A7B99] pt-1">
            {contacts.length} trusted contacts linked · {voiceGuard.active ? 'VoiceGuard listening' : 'VoiceGuard on standby'}
          </p>
        </div>

        <div className="lg:col-span-7 flex flex-col gap-5 justify-between">
          <div className="pastel-card p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-[#8A7B99]">Current Position</p>
                <p className="font-mono text-sm font-semibold tabular-nums mt-0.5 text-[#493B59]">
                  {location.lat.toFixed(5)}, {location.lng.toFixed(5)}
                </p>
                <p className="text-xs text-[#6E5F7E] mt-0.5">
                  {location.source === 'gps'
                    ? `Live GPS accuracy ±${location.accuracyMeters} m`
                    : 'Demo reference coordinates — tap GPS Live to request browser location'}
                </p>
                {locationError && (
                  <p className="text-xs font-semibold text-[#C2781A] mt-1">{locationError}</p>
                )}
              </div>
              <span className="text-xs font-bold text-[#2D8A64]">
                Ready · {contacts.length} trusted contacts
              </span>
            </div>

            {offlineQueue.length > 0 && (
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#F3D5A3] bg-[#FFF1D9] px-4 py-2.5 text-xs font-semibold text-[#6B4B16]">
                <span>{offlineQueue.length} emergency alert(s) queued offline pending sync.</span>
                <button
                  type="button"
                  onClick={() => setScreen('battery')}
                  className="font-bold underline cursor-pointer shrink-0"
                >
                  Review Queue
                </button>
              </div>
            )}

            {/* Soft Pastel 3D-feel Safety Module Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 pt-1">
              {quickModules.map((mod) => {
                const Icon = mod.icon;
                return (
                  <button
                    key={mod.id}
                    type="button"
                    onClick={() => setScreen(mod.id)}
                    className={`text-left rounded-[24px] border-2 p-4 transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_16px_28px_-14px_rgba(116,86,201,0.28)] cursor-pointer space-y-3 ${mod.surface}`}
                  >
                    <PastelIconOrb tone={mod.tone} size="sm">
                      <Icon className="w-4 h-4" />
                    </PastelIconOrb>
                    <div>
                      <p className="font-display text-sm font-semibold text-[#493B59]">{mod.title}</p>
                      <p className="text-xs text-[#6E5F7E] mt-0.5 leading-snug">{mod.meta}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {nearbyAlert && (
            <div className="rounded-[28px] border border-[#F4D6A5] bg-gradient-to-r from-[#FFF8E8] to-[#FFECE8] p-5 space-y-3 shadow-sm">
              <div className="flex items-start gap-3">
                <PastelIconOrb tone="butter" size="sm">
                  <Bell className="w-4 h-4" />
                </PastelIconOrb>
                <div>
                  <p className="font-display text-sm font-semibold text-[#493B59]">{nearbyAlert.title}</p>
                  <p className="text-xs text-[#6E5F7E] mt-1 leading-relaxed">
                    {nearbyAlert.body} Approx distance: {nearbyAlert.approxDistanceMeters} m. Identity is kept private.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 pl-12">
                <button
                  type="button"
                  onClick={() => setScreen('community')}
                  className="px-4 py-2 rounded-full bg-white border border-[#EFE4EE] text-xs font-bold text-[#493B59] hover:bg-[#FFF1D9] cursor-pointer"
                >
                  View Location
                </button>
                <button
                  type="button"
                  onClick={() => respondNotification(nearbyAlert.id, 'can_help')}
                  className="px-4 py-2 rounded-full pastel-btn-primary text-xs font-display font-semibold cursor-pointer"
                >
                  I Can Help
                </button>
                <button
                  type="button"
                  onClick={() => respondNotification(nearbyAlert.id, 'dismissed')}
                  className="px-3 py-2 text-xs font-semibold text-[#6E5F7E] hover:text-[#493B59] cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Nearby Hospital & Police Station + Parent Alert Read Receipts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="pastel-card p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-semibold text-[#493B59] flex items-center gap-2.5">
              <PastelIconOrb tone="peach" size="sm">
                <Hospital className="w-4 h-4" />
              </PastelIconOrb>
              Nearby Hospital &amp; Police Station
            </h2>
            <button
              type="button"
              onClick={() => setScreen('safespot')}
              className="text-xs font-bold text-[#6F53C4] hover:underline cursor-pointer"
            >
              All SafeSpots
            </button>
          </div>

          <div className="space-y-3">
            {[
              {
                label: 'Nearest Hospital',
                item: nearestHospital,
                icon: Hospital,
                tone: 'bg-[#FFF3EF] border-[#F8D6CC]',
                mapsQuery: 'hospital',
                fallbackPhone: '108',
              },
              {
                label: 'Nearest Police Station',
                item: nearestPolice,
                icon: Shield,
                tone: 'bg-[#F3EEFF] border-[#DFD2FA]',
                mapsQuery: 'police+station',
                fallbackPhone: '112',
              },
            ].map((entry) => {
              const Icon = entry.icon;
              const mapsHref = entry.item && entry.item.dist <= 15000
                ? `https://www.google.com/maps/dir/?api=1&destination=${entry.item.lat},${entry.item.lng}`
                : `https://www.google.com/maps/search/${entry.mapsQuery}/@${location.lat},${location.lng},15z`;
              return (
                <div key={entry.label} className={`rounded-2xl border p-3.5 space-y-2 ${entry.tone}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Icon className="w-4 h-4 text-[#493B59] shrink-0" />
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-wide text-[#6E5F7E]">{entry.label}</p>
                        <p className="text-sm font-bold text-[#493B59]">
                          {entry.item ? entry.item.name : `Local ${entry.label}`}
                        </p>
                      </div>
                    </div>
                    {entry.item && (
                      <span className="text-xs font-mono font-bold text-[#493B59] shrink-0">
                        {formatDist(entry.item.dist)}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <a
                      href={`tel:${entry.item?.phone?.split('/')[0]?.trim() || entry.fallbackPhone}`}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white border border-[#E5DCE9] font-bold text-[#493B59] hover:bg-[#FFF6FA]"
                    >
                      <PhoneCall className="w-3 h-3" />
                      Call {entry.item?.phone || entry.fallbackPhone}
                    </a>
                    <a
                      href={mapsHref}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white border border-[#E5DCE9] font-bold text-[#6F53C4] hover:bg-[#F3EEFF]"
                    >
                      <ExternalLink className="w-3 h-3" />
                      Directions
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="pastel-card p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-semibold text-[#493B59] flex items-center gap-2.5">
              <PastelIconOrb tone="mint" size="sm">
                <CheckCheck className="w-4 h-4" />
              </PastelIconOrb>
              Parent Alert Messages &amp; Read Status
            </h2>
            <button
              type="button"
              onClick={() => setScreen('battery')}
              className="text-xs font-bold text-[#6F53C4] hover:underline cursor-pointer"
            >
              Test Alerts
            </button>
          </div>

          {parentMessages.length === 0 ? (
            <div className="rounded-2xl bg-[#FAF7FC] border border-[#EFE4EE] p-4 text-xs text-[#6E5F7E] leading-relaxed">
              No automated parent alerts sent yet. Messages are sent automatically when battery drops below 10%, location is turned off/unavailable, or after 12 hours of inactivity—and you&apos;ll see here whether your parent has read them.
            </div>
          ) : (
            <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
              {parentMessages.slice(0, 5).map((m) => (
                <div key={m.id} className="rounded-2xl border border-[#EFE4EE] bg-white p-3.5 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold text-[#493B59]">{m.title}</p>
                    {m.readByParent ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#E4F5EA] text-[#1E5C41] text-[11px] font-bold shrink-0">
                        <CheckCheck className="w-3 h-3" />
                        Read by Parent
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FFF1D9] text-[#9E6716] text-[11px] font-bold shrink-0">
                        <Clock className="w-3 h-3" />
                        Unread ({m.deliveryStatus === 'queued_offline' ? 'Queued' : 'Sent'})
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#6E5F7E] leading-relaxed">{m.body}</p>
                  <p className="text-[11px] text-[#8A7B99]">
                    Sent {new Date(m.createdAtIso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    {m.readByParent && m.readAtIso
                      ? ` · Read ${new Date(m.readAtIso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                      : ''}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Bottom 2-column Summary: Trusted Contacts & Recent History */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="pastel-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-[#493B59] flex items-center gap-2.5">
              <PastelIconOrb tone="blush" size="sm">
                <Users className="w-4 h-4" />
              </PastelIconOrb>
              Trusted Contacts
            </h2>
            <button
              type="button"
              onClick={() => setScreen('contacts')}
              className="text-xs font-bold text-[#6F53C4] hover:underline cursor-pointer"
            >
              Manage
            </button>
          </div>
          <div className="divide-y divide-[#F3E8F1]">
            {contacts.slice(0, 3).map((c) => (
              <div key={c.id} className="py-3 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-[#493B59]">{c.name}</p>
                  <p className="text-xs text-[#6E5F7E]">
                    {c.relationship} · Priority {c.priority}
                  </p>
                </div>
                <span className="font-mono text-xs tabular-nums text-[#6E5F7E]">
                  {c.phone}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="pastel-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-[#493B59] flex items-center gap-2.5">
              <PastelIconOrb tone="lavender" size="sm">
                <ShieldAlert className="w-4 h-4" />
              </PastelIconOrb>
              Recent Safety History
            </h2>
            <button
              type="button"
              onClick={() => setScreen('history')}
              className="text-xs font-bold text-[#6F53C4] hover:underline cursor-pointer"
            >
              View All
            </button>
          </div>
          <div className="divide-y divide-[#F3E8F1]">
            {history.slice(0, 3).map((h) => (
              <div key={h.id} className="py-3 space-y-0.5">
                <p className="text-sm font-bold text-[#493B59]">{h.title}</p>
                <p className="text-xs text-[#6E5F7E] capitalize">
                  {h.deliveryStatus.replace(/_/g, ' ')} · {h.locationSummary}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};

export const SosScreen: React.FC = () => {
  const {
    activeAlert,
    triggerEmergency,
    cancelEmergencyAsFalsePositive,
    resolveEmergency,
    profile,
    updateProfile,
    contacts,
    location,
    isOnline,
    setScreen,
  } = useApp();
  const [previewPlaying, setPreviewPlaying] = useState(false);

  useEffect(() => {
    return () => {
      if (previewPlaying) audioEngine.stopPhoneResponse();
    };
  }, [previewPlaying]);

  const toggleTonePreview = () => {
    if (previewPlaying) {
      audioEngine.stopPhoneResponse();
      setPreviewPlaying(false);
    } else {
      setPreviewPlaying(true);
      audioEngine.previewSosTone(0.75, () => setPreviewPlaying(false));
    }
  };

  const smsHref = buildSmsFallbackHref(
    contacts.map((c) => c.phone),
    location.lat,
    location.lng,
    activeAlert?.triggerType || 'manual_sos',
  );

  const responseModes: { id: PhoneResponseMode; label: string }[] = [
    { id: 'both', label: 'Vibration + Alarm' },
    { id: 'alarm', label: 'Loud Alarm' },
    { id: 'vibration', label: 'Strong Vibration' },
    { id: 'silent', label: 'Silent Mode' },
  ];

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#493B59]">Emergency SOS Console</h1>
          <p className="text-sm text-[#6E5F7E] mt-1">
            Immediate alert workflow with clear cancellation, SMS fallback preparation, and honest delivery tracking.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setScreen('dashboard')}
          className="px-4 py-2 rounded-full bg-white border border-[#EFE4EE] text-xs font-bold text-[#493B59] hover:bg-[#F7F1FA] cursor-pointer"
        >
          Back to Dashboard
        </button>
      </div>

      {activeAlert ? (
        <div className="rounded-[34px] border-2 border-[#F9B4C7] bg-gradient-to-br from-[#FFF0F5] via-[#FFFFFF] to-[#FFE3DC]/70 p-6 sm:p-8 space-y-6 shadow-[0_22px_48px_-18px_rgba(235,74,106,0.3)]">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5">
              <p className="text-xs font-bold text-[#C83752] capitalize">
                Emergency Active · {activeAlert.triggerType.replace(/_/g, ' ').replace(/\bsos\b/gi, 'SOS')}
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#493B59]">
                {activeAlert.status === 'queued_offline' ? 'Queued Offline (Local Device)' : 'Alert Dispatched in Session'}
              </h2>
              <p className="text-xs text-[#6E5F7E] font-mono tabular-nums">
                GPS: {activeAlert.lat.toFixed(5)}, {activeAlert.lng.toFixed(5)} · Radius: {activeAlert.radiusMeters} m
              </p>
              {activeAlert.detectedClass && (
                <p className="text-xs font-semibold text-[#C83752]">
                  VoiceGuard pattern: {activeAlert.detectedClass} ({Math.round((activeAlert.confidence || 0) * 100)}% estimate)
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => audioEngine.stopPhoneResponse()}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#F2B1BE] bg-white px-5 py-2.5 text-xs font-bold text-[#B82C46] hover:bg-[#FFDFDA] cursor-pointer"
            >
              <VolumeX className="w-4 h-4" />
              Silence Alarm
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="rounded-3xl bg-white/95 border border-[#EFE4EE] p-5 space-y-1.5">
              <p className="font-display text-sm font-semibold text-[#493B59]">Delivery Truthfulness Check</p>
              <p className="text-[#6E5F7E] leading-relaxed">
                {isOnline
                  ? 'Event written to session log (and Firestore when signed in). Push alerts to 1 km network require Firebase Cloud Messaging on supported devices.'
                  : 'No internet detected. Saved to local retry queue. GPS works offline, but SMS requires cellular service and Bluetooth relay requires native Android peers.'}
              </p>
            </div>
            <div className="rounded-3xl bg-white/95 border border-[#EFE4EE] p-5 space-y-2">
              <p className="font-display text-sm font-semibold text-[#493B59]">SMS Emergency Fallback</p>
              <p className="text-[#6E5F7E] leading-relaxed">
                Opens your phone dialer/SMS app pre-filled with GPS coordinates for {contacts.length} contact(s). Requires cellular signal.
              </p>
              <a
                href={smsHref}
                className="inline-flex items-center gap-1.5 text-[#6F53C4] font-bold hover:underline"
              >
                Prepare SMS Draft
              </a>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={resolveEmergency}
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#4CC292] to-[#2D8A64] px-6 py-3.5 text-sm font-display font-semibold text-white shadow-[0_10px_22px_-8px_rgba(45,138,100,0.5)] cursor-pointer hover:brightness-105"
            >
              <CheckCircle2 className="w-4 h-4" />
              I Am Safe (Resolve)
            </button>
            <button
              type="button"
              onClick={cancelEmergencyAsFalsePositive}
              className="inline-flex items-center gap-2 rounded-full border border-[#E9DCE8] bg-white px-6 py-3.5 text-sm font-bold text-[#493B59] cursor-pointer hover:bg-[#FCE8F0]"
            >
              <XCircle className="w-4 h-4 text-[#E64560]" />
              Cancel (False Positive)
            </button>
          </div>
        </div>
      ) : (
        <div className="rounded-[34px] border-2 border-white bg-gradient-to-b from-[#FFFFFF] via-[#FFF6FA] to-[#FFE6EE]/70 p-8 sm:p-10 text-center space-y-7 shadow-[0_22px_48px_-18px_rgba(235,74,106,0.24)]">
          <div className="flex flex-col items-center gap-5">
            <div className="relative flex items-center justify-center">
              <span className="absolute w-56 h-56 rounded-full bg-[#FFDFDA]/75 animate-sos-ring" aria-hidden="true" />
              <span className="absolute w-48 h-48 rounded-full bg-[#FCE8F0]" aria-hidden="true" />
              <button
                type="button"
                onClick={() => triggerEmergency('manual_sos')}
                className="relative w-44 h-44 rounded-full pastel-btn-sos flex flex-col items-center justify-center gap-1 cursor-pointer px-4"
              >
                <AlertOctagon className="w-9 h-9" />
                <span className="font-display text-2xl font-bold leading-tight text-center">
                  Trigger<br />SOS
                </span>
              </button>
            </div>
            <p className="text-sm text-[#6E5F7E] max-w-md leading-relaxed">
              Activating SOS triggers your selected phone response, prepares SMS fallback coordinates, and notifies opted-in 1 km safety network members without exposing your identity publicly.
            </p>
          </div>

          <div className="max-w-xl mx-auto space-y-2.5 text-left">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold text-[#8A7B99]">Configured Phone Response</p>
              <button
                type="button"
                onClick={toggleTonePreview}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                  previewPlaying
                    ? 'border-[#F2B1BE] bg-[#FFDFDA] text-[#A8273E]'
                    : 'border-[#E0D4EC] bg-white text-[#5B41A8] hover:bg-[#F1EBFF]'
                }`}
              >
                {previewPlaying ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                {previewPlaying ? 'Stop Tone Preview' : 'Preview SOS Tone'}
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {responseModes.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => updateProfile({ sosPhoneResponse: m.id })}
                  className={`py-2.5 px-3 rounded-full border text-xs font-bold cursor-pointer transition-all ${
                    profile.sosPhoneResponse === m.id
                      ? 'border-[#CDB7FA] bg-[#F1E9FF] text-[#5B41A8] shadow-sm'
                      : 'border-[#EFE4EE] bg-white text-[#6E5F7E] hover:bg-[#FCE8F0]/50'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-5 border-t border-[#F3E4EB] flex flex-wrap items-center justify-center gap-4 text-xs font-bold">
            <a
              href="tel:112"
              className="px-4 py-2 rounded-full bg-[#FFDFDA] text-[#A8273E] hover:brightness-97 transition"
            >
              Call Helpline 112
            </a>
            <a
              href="tel:181"
              className="px-4 py-2 rounded-full bg-[#F1E9FF] text-[#5B41A8] hover:brightness-97 transition"
            >
              Women Helpline 181
            </a>
            <a
              href={smsHref}
              className="px-4 py-2 rounded-full bg-[#E5EFFF] text-[#2F5DA8] hover:brightness-97 transition"
            >
              Open SMS Draft
            </a>
          </div>
        </div>
      )}

      <ShakeSosCard />
    </div>
  );
};
