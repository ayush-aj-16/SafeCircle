import React, { useEffect, useRef, useState } from 'react';
import {
  AlertOctagon,
  Battery,
  BatteryCharging,
  Bell,
  Camera,
  CheckCheck,
  CheckCircle2,
  Clock,
  Compass,
  Download,
  ExternalLink,
  Flashlight,
  Hospital,
  MapPin,
  MessageCircle,
  Mic,
  MicOff,
  Navigation,
  PhoneCall,
  RefreshCw,
  Route,
  Send,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Users,
  Vibrate,
  Video,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
  XCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { MEDIA_ASSETS } from '../data/demoData';
import { buildSmsFallbackHref } from '../lib/offlineQueue';
import { formatCountdown, haversineMeters } from '../lib/safetyMath';
import { audioEngine } from '../lib/audioEngine';
import {
  measureVideoBrightness,
  setStreamTorch,
  startCameraStream,
  stopMediaStream,
} from '../lib/sosMediaEngine';
import { PastelIconOrb } from '../components/PastelDecor';
import { ShakeSosCard } from '../components/ShakeSosCard';
import type { PhoneResponseMode } from '../types/app';

const AmbulanceEmergencyModal: React.FC<{
  open: boolean;
  onClose: () => void;
  nearestHospitalName?: string;
  lat: number;
  lng: number;
  onConfirmDispatch: () => void;
}> = ({ open, onClose, nearestHospitalName, lat, lng, onConfirmDispatch }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-[28px] bg-white border-2 border-[#F5B7AC] shadow-2xl p-6 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#FFE3DC] text-[#C83752] flex items-center justify-center shrink-0">
              <Hospital className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-[#C83752]">Ambulance Emergency</p>
              <h2 className="font-display text-lg font-bold text-[#493B59]">Do you need an Ambulance?</h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1 rounded-full bg-[#FAF7FC] text-xs font-bold text-[#6E5F7E] cursor-pointer"
          >
            Close
          </button>
        </div>

        <p className="text-xs text-[#6E5F7E] leading-relaxed">
          Call emergency ambulance services directly or notify your parent/guardian with your live GPS coordinates ({lat.toFixed(4)}, {lng.toFixed(4)})
          {nearestHospitalName ? ` near ${nearestHospitalName}` : ''}.
        </p>

        <div className="grid grid-cols-2 gap-2.5">
          <a
            href="tel:108"
            className="inline-flex items-center justify-center gap-1.5 py-3 px-4 rounded-2xl pastel-btn-sos text-xs font-display font-bold"
          >
            <PhoneCall className="w-4 h-4" />
            Call 108 (Ambulance)
          </a>
          <a
            href="tel:102"
            className="inline-flex items-center justify-center gap-1.5 py-3 px-4 rounded-2xl bg-[#FFF3EF] border border-[#F8D6CC] text-[#9C3325] text-xs font-bold"
          >
            <PhoneCall className="w-4 h-4" />
            Call 102 (Medical)
          </a>
        </div>

        <button
          type="button"
          onClick={() => {
            onConfirmDispatch();
            onClose();
          }}
          className="w-full py-3 px-4 rounded-2xl bg-[#2D8A64] text-white text-xs font-display font-bold cursor-pointer hover:brightness-105"
        >
          Yes, Alert Parent &amp; Share GPS for Ambulance
        </button>
      </div>
    </div>
  );
};

export const DashboardScreen: React.FC = () => {
  const {
    profile,
    setScreen,
    operationalMode,
    batteryPercent,
    batteryCharging,
    lowBatteryWarningActive,
    location,
    lastKnownLocation,
    locationError,
    refreshGpsLocation,
    triggerEmergency,
    activeJourney,
    voiceGuard,
    contacts,
    addContact,
    safePlaces,
    history,
    notifications,
    respondNotification,
    offlineQueue,
    audioGuidanceEnabled,
    toggleAudioGuidance,
    speakContextGuidance,
    scheduleFakeCall,
    shakeSos,
    setShakeSosEnabled,
    demoMode,
    firebaseUser,
    simpleMode,
    parentMessages,
    familyChatMessages,
    sendFamilyChatMessage,
    markFamilyChatRead,
    sendParentMessage,
    deleteFamilyChatMessage,
    clearFamilyChatHistory,
    emergencyAudio,
    saveEmergencyAudio,
    clearEmergencyAudio,
    contactEscalation,
    startPriorityEscalation,
    acceptPriorityEscalation,
    escalateToNextContactNow,
    t,
  } = useApp();
  const [chatDraft, setChatDraft] = useState('');
  const [travelPlate, setTravelPlate] = useState('');
  const [travelPhoto, setTravelPhoto] = useState<string | null>(null);
  const [ambulanceOpen, setAmbulanceOpen] = useState(false);
  const [recordingAudio, setRecordingAudio] = useState(false);
  const audioRecRef = useRef<MediaRecorder | null>(null);
  const audioStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioStartRef = useRef<number>(0);

  const toggleEmergencyAudioRecord = async () => {
    if (recordingAudio && audioRecRef.current) {
      try {
        audioRecRef.current.stop();
      } catch {
        // ignore
      }
      setRecordingAudio(false);
      return;
    }
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioStreamRef.current = stream;
      audioChunksRef.current = [];
      audioStartRef.current = Date.now();
      const rec = new MediaRecorder(stream);
      rec.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };
      rec.onstop = () => {
        stopMediaStream(audioStreamRef.current);
        audioStreamRef.current = null;
        if (audioChunksRef.current.length > 0) {
          const blob = new Blob(audioChunksRef.current, { type: rec.mimeType || 'audio/webm' });
          const durationSeconds = Math.max(1, Math.round((Date.now() - audioStartRef.current) / 1000));
          const reader = new FileReader();
          reader.onloadend = () => {
            if (typeof reader.result === 'string') {
              saveEmergencyAudio({
                dataUrl: reader.result,
                durationSeconds,
                recordedAtIso: new Date().toISOString(),
              });
            }
          };
          reader.readAsDataURL(blob);
        }
      };
      rec.start();
      audioRecRef.current = rec;
      setRecordingAudio(true);
    } catch {
      setRecordingAudio(false);
    }
  };

  useEffect(() => {
    markFamilyChatRead('user');
  }, [familyChatMessages.length, markFamilyChatRead]);

  const nearestHospital = safePlaces
    .filter((p) => p.type === 'hospital')
    .map((p) => ({ ...p, dist: haversineMeters(location, p) }))
    .sort((a, b) => a.dist - b.dist)[0];

  const nearestPolice = safePlaces
    .filter((p) => p.type === 'police')
    .map((p) => ({ ...p, dist: haversineMeters(location, p) }))
    .sort((a, b) => a.dist - b.dist)[0];

  const nearestMedical = safePlaces
    .filter((p) => /pharmacy|medical|clinic/i.test(p.name) || p.type === 'hospital')
    .map((p) => ({ ...p, dist: haversineMeters(location, p) }))
    .sort((a, b) => a.dist - b.dist)[0];

  const nearestWashroom = safePlaces
    .filter((p) => /toilet|washroom|restroom/i.test(p.name))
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
      meta: activeJourney
        ? activeJourney.status === 'checkin_overdue'
          ? 'ETA reached · Check in!'
          : `${formatCountdown(activeJourney.etaRemainingSeconds ?? activeJourney.etaMinutes * 60)} left · ${activeJourney.progressPercent}%`
        : 'Share live ETA & check-ins',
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

  if (simpleMode) {
    const firstContact = [...contacts].sort((a, b) => a.priority - b.priority)[0];
    return (
      <div className="max-w-3xl mx-auto space-y-6 py-2">
        <div className="rounded-[32px] border-2 border-white bg-gradient-to-r from-[#FFF6FA] via-[#FFF9F2] to-[#F2ECFF] p-6 sm:p-8 shadow-[0_18px_40px_-18px_rgba(131,102,206,0.2)] text-center space-y-2">
          <p className="text-xs font-bold text-[#7456C9]">Simple Safety View</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#493B59]">
            {t('welcomeUserPrefix')} {welcomeName}
          </h1>
          <p className="text-sm text-[#6E5F7E]">
            Large, clear buttons for quick help. Tap any button below.
          </p>
        </div>

        <div className="rounded-[32px] bg-gradient-to-b from-[#FFF6F9] via-[#FFFFFF] to-[#FFE7EE] border-2 border-white shadow-[0_20px_44px_-18px_rgba(235,74,106,0.24)] p-8 flex flex-col items-center text-center space-y-4">
          <button
            type="button"
            onClick={() => triggerEmergency('manual_sos')}
            className="w-48 h-48 rounded-full pastel-btn-sos flex flex-col items-center justify-center gap-1.5 cursor-pointer"
          >
            <AlertOctagon className="w-10 h-10" />
            <span className="font-display text-3xl font-bold">SOS HELP</span>
          </button>
          <p className="text-sm font-semibold text-[#6E5F7E]">
            Tap the red button if you need immediate emergency help.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {firstContact && (
            <a
              href={`tel:${firstContact.phone}`}
              className="pastel-card p-6 flex items-center gap-4 hover:bg-[#FAF7FC]"
            >
              <PastelIconOrb tone="mint" size="md">
                <PhoneCall className="w-5 h-5" />
              </PastelIconOrb>
              <div>
                <p className="font-display text-lg font-bold text-[#493B59]">Call {firstContact.name}</p>
                <p className="text-xs font-semibold text-[#6E5F7E]">{firstContact.phone}</p>
              </div>
            </a>
          )}

          <button
            type="button"
            onClick={() => {
              const mapsUrl = `https://maps.google.com/?q=${lastKnownLocation.lat.toFixed(5)},${lastKnownLocation.lng.toFixed(5)}`;
              const urgentMsg = `I don’t feel safe right now and need your help. Please call me as soon as you receive this. My current or last known location is: ${mapsUrl}. If you can’t reach me, please contact emergency services.`;
              sendFamilyChatMessage('user', urgentMsg);
              startPriorityEscalation(urgentMsg, 15);
            }}
            className="pastel-card p-6 flex items-center gap-4 text-left cursor-pointer"
          >
            <PastelIconOrb tone="blush" size="md">
              <MessageCircle className="w-5 h-5" />
            </PastelIconOrb>
            <div>
              <p className="font-display text-lg font-bold text-[#493B59]">Alert Family Now</p>
              <p className="text-xs font-semibold text-[#6E5F7E]">Sends location to {firstContact?.name || 'family'}</p>
            </div>
          </button>

          <a href="tel:108" className="pastel-card p-6 flex items-center gap-4">
            <PastelIconOrb tone="peach" size="md">
              <Hospital className="w-5 h-5" />
            </PastelIconOrb>
            <div>
              <p className="font-display text-lg font-bold text-[#493B59]">Ambulance (108)</p>
              <p className="text-xs font-semibold text-[#6E5F7E]">Medical emergency call</p>
            </div>
          </a>

          <a href="tel:112" className="pastel-card p-6 flex items-center gap-4">
            <PastelIconOrb tone="lavender" size="md">
              <Shield className="w-5 h-5" />
            </PastelIconOrb>
            <div>
              <p className="font-display text-lg font-bold text-[#493B59]">Police (112)</p>
              <p className="text-xs font-semibold text-[#6E5F7E]">Emergency police helpline</p>
            </div>
          </a>

          <button
            type="button"
            onClick={() => scheduleFakeCall('Family', 'Mobile Call', 2)}
            className="pastel-card p-6 flex items-center gap-4 text-left cursor-pointer"
          >
            <PastelIconOrb tone="blue" size="md">
              <PhoneCall className="w-5 h-5" />
            </PastelIconOrb>
            <div>
              <p className="font-display text-lg font-bold text-[#493B59]">Fake Call</p>
              <p className="text-xs font-semibold text-[#6E5F7E]">Rings in 2 seconds</p>
            </div>
          </button>

          <button
            type="button"
            onClick={speakContextGuidance}
            className="pastel-card p-6 flex items-center gap-4 text-left cursor-pointer"
          >
            <PastelIconOrb tone="lavender" size="md">
              <Volume2 className="w-5 h-5" />
            </PastelIconOrb>
            <div>
              <p className="font-display text-lg font-bold text-[#493B59]">Speak Status</p>
              <p className="text-xs font-semibold text-[#6E5F7E]">Hear nearby help &amp; safety status</p>
            </div>
          </button>
        </div>

        <div className="text-center pt-2">
          <button
            type="button"
            onClick={() => setScreen('privacy')}
            className="text-xs font-bold text-[#6F53C4] hover:underline cursor-pointer"
          >
            Change Simple Mode in Settings →
          </button>
        </div>
      </div>
    );
  }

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
              {t('welcomeUserPrefix')} {welcomeName}
            </h1>
            <p className="text-sm text-[#6E5F7E] max-w-md leading-relaxed">
              {t('dashboardSubtitle')}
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
                <Battery className={`w-3.5 h-3.5 ${lowBatteryWarningActive ? 'text-[#C83752]' : 'text-[#6E5F7E]'}`} />
              )}
              {batteryPercent}%
              {lowBatteryWarningActive && (
                <span className="px-2 py-0.5 rounded-full bg-[#FFE3DC] border border-[#F5B7AC] text-[#9C3325] text-[10px] font-bold">
                  Phone Discharging
                </span>
              )}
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
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={speakContextGuidance}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F5EFFF] border border-[#DFD2FA] text-xs font-bold text-[#5B41A8] cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  Audio Guidance
                </button>
                <button
                  type="button"
                  onClick={toggleAudioGuidance}
                  aria-pressed={audioGuidanceEnabled}
                  className={`px-3 py-1.5 rounded-full border text-xs font-bold cursor-pointer ${
                    audioGuidanceEnabled
                      ? 'bg-[#6F53C4] border-[#6F53C4] text-white'
                      : 'bg-white border-[#EFE4EE] text-[#6E5F7E]'
                  }`}
                >
                  {audioGuidanceEnabled ? 'Auto-Guide: ON' : 'Auto-Guide: OFF'}
                </button>
              </div>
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
              {t('nearbyHospitalsPolice')}
            </h2>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setAmbulanceOpen(true)}
                className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#FFE3DC] border border-[#F5B7AC] text-[11px] font-bold text-[#9C3325] cursor-pointer"
              >
                <Hospital className="w-3 h-3" />
                Ambulance (108)
              </button>
              <button
                type="button"
                onClick={() => setScreen('safespot')}
                className="text-xs font-bold text-[#6F53C4] hover:underline cursor-pointer"
              >
                All SafeSpots
              </button>
            </div>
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
                label: 'Nearest Medical / Pharmacy',
                item: nearestMedical,
                icon: MapPin,
                tone: 'bg-[#EEFAF3] border-[#C6EBD7]',
                mapsQuery: 'medical+pharmacy',
                fallbackPhone: '108',
              },
              {
                label: 'Nearest Public Toilet / Washroom',
                item: nearestWashroom,
                icon: MapPin,
                tone: 'bg-[#EEF6FF] border-[#CFE3FC]',
                mapsQuery: 'public+toilet+washroom',
                fallbackPhone: '112',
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
              {t('parentAlertStatus')}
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

      {/* User <-> Parent / Guardian Chat */}
      <section className="pastel-card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-base font-semibold text-[#493B59] flex items-center gap-2.5">
            <PastelIconOrb tone="lavender" size="sm">
              <MessageCircle className="w-4 h-4" />
            </PastelIconOrb>
            Chat with Parent / Guardian
          </h2>
          <div className="flex flex-wrap gap-1.5 items-center">
            {['On my way home', 'Reached safely', 'Please call me'].map((quick) => (
              <button
                key={quick}
                type="button"
                onClick={() => sendFamilyChatMessage('user', quick)}
                className="px-3 py-1 rounded-full bg-[#F5EFFF] border border-[#DFD2FA] text-[11px] font-bold text-[#5B41A8] hover:brightness-97 cursor-pointer"
              >
                {quick}
              </button>
            ))}
            {familyChatMessages.length > 0 && (
              <button
                type="button"
                onClick={clearFamilyChatHistory}
                className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#FFE3DC] border border-[#F5B7AC] text-[11px] font-bold text-[#9C3325] cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
                Clear History
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => {
              const mapsUrl = `https://maps.google.com/?q=${lastKnownLocation.lat.toFixed(5)},${lastKnownLocation.lng.toFixed(5)}`;
              const urgentMsg = `I don’t feel safe right now and need your help. Please call me as soon as you receive this. My current or last known location is: ${mapsUrl}. If you can’t reach me, please contact emergency services.`;
              sendFamilyChatMessage('user', urgentMsg);
              startPriorityEscalation(urgentMsg, 15);
            }}
            className="w-full py-3 px-4 rounded-2xl pastel-btn-sos text-xs font-display font-bold flex items-center justify-center gap-2 shadow-[0_10px_24px_-10px_rgba(235,74,106,0.55)] cursor-pointer"
          >
            <AlertOctagon className="w-4 h-4 shrink-0" />
            Send Urgent Preloaded Message (Priority #1 → #2)
          </button>

          <button
            type="button"
            disabled={!emergencyAudio}
            onClick={() => {
              if (!emergencyAudio) return;
              const mapsUrl = `https://maps.google.com/?q=${lastKnownLocation.lat.toFixed(5)},${lastKnownLocation.lng.toFixed(5)}`;
              const caption = `Emergency Voice Note (${emergencyAudio.durationSeconds}s) · Location: ${mapsUrl}`;
              sendFamilyChatMessage('user', caption, {
                dataUrl: emergencyAudio.dataUrl,
                durationSeconds: emergencyAudio.durationSeconds,
              });
              startPriorityEscalation(caption, 15);
            }}
            className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-[#8E72E8] to-[#6F53C4] text-white text-xs font-display font-bold flex items-center justify-center gap-2 shadow-sm cursor-pointer disabled:opacity-50"
          >
            <Mic className="w-4 h-4 shrink-0" />
            {emergencyAudio
              ? `Send Recorded Audio (${emergencyAudio.durationSeconds}s) to Parent`
              : 'Record Emergency Audio Below First'}
          </button>
        </div>

        <div className="rounded-2xl border border-[#EFE4EE] bg-[#FAF7FC] p-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={toggleEmergencyAudioRecord}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold cursor-pointer ${
                recordingAudio
                  ? 'pastel-btn-sos'
                  : 'bg-white border border-[#DFD2FA] text-[#5B41A8]'
              }`}
            >
              {recordingAudio ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
              {recordingAudio ? 'Stop & Save Audio' : emergencyAudio ? 'Re-record Emergency Audio' : 'Record Emergency Audio'}
            </button>
            {emergencyAudio && (
              <button
                type="button"
                onClick={clearEmergencyAudio}
                className="px-3 py-2 rounded-full bg-white border border-[#EFE4EE] text-[11px] font-bold text-[#9C3325] cursor-pointer"
              >
                Delete Audio
              </button>
            )}
          </div>
          {emergencyAudio && (
            <audio controls src={emergencyAudio.dataUrl} className="h-8 max-w-xs" />
          )}
        </div>

        {contactEscalation && (
          <div className="rounded-2xl border border-[#F3D5A3] bg-[#FFF8EB] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-display text-xs font-bold text-[#6B4B16]">
                {contactEscalation.active
                  ? `Priority Escalation Active · Waiting ${contactEscalation.remainingSeconds}s`
                  : contactEscalation.acceptedBy
                    ? `Accepted by ${contactEscalation.acceptedBy}`
                    : 'Priority Escalation Finished'}
              </p>
              {contactEscalation.active && (
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={acceptPriorityEscalation}
                    className="px-3 py-1 rounded-full bg-[#2D8A64] text-white text-[11px] font-bold cursor-pointer"
                  >
                    Mark Accepted
                  </button>
                  <button
                    type="button"
                    onClick={escalateToNextContactNow}
                    className="px-3 py-1 rounded-full bg-[#E64560] text-white text-[11px] font-bold cursor-pointer"
                  >
                    No Response → Send to Next
                  </button>
                </div>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {contactEscalation.recipients.map((rec) => (
                <div
                  key={rec.contactId}
                  className={`rounded-xl border p-2.5 text-[11px] space-y-0.5 ${
                    rec.status === 'accepted'
                      ? 'bg-[#E4F5EA] border-[#8AD1AE] text-[#1E5C41]'
                      : rec.status === 'pending'
                        ? 'bg-white border-[#6F53C4] text-[#493B59]'
                        : rec.status === 'timed_out'
                          ? 'bg-[#FFE3DC] border-[#F5B7AC] text-[#9C3325]'
                          : 'bg-white/70 border-[#EFE4EE] text-[#8A7B99]'
                  }`}
                >
                  <p className="font-bold truncate">
                    #{rec.priority} {rec.name}
                  </p>
                  <p className="font-mono text-[10px]">{rec.phone}</p>
                  <p className="font-bold uppercase text-[10px]">
                    {rec.status === 'pending'
                      ? `Waiting (${contactEscalation.remainingSeconds}s)`
                      : rec.status === 'accepted'
                        ? 'Accepted'
                        : rec.status === 'timed_out'
                          ? 'Not Accepted · Escalated'
                          : 'Queued Next'}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="space-y-2 max-h-56 overflow-y-auto pr-1 rounded-2xl bg-[#FAF7FC] border border-[#EFE4EE] p-3.5">
          {familyChatMessages.length === 0 ? (
            <p className="text-xs text-[#8A7B99] text-center py-3">
              No saved chat history. Send a message below to start chatting.
            </p>
          ) : (
            familyChatMessages.map((msg) => {
              const isUser = msg.sender === 'user';
              return (
                <div key={msg.id} className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[82%] rounded-2xl px-3.5 py-2 text-xs space-y-1 ${
                      isUser
                        ? 'bg-[#6F53C4] text-white'
                        : 'bg-white border border-[#EFE4EE] text-[#493B59]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="leading-relaxed">{msg.text}</p>
                      <button
                        type="button"
                        onClick={() => deleteFamilyChatMessage(msg.id)}
                        aria-label="Delete message"
                        title="Delete message"
                        className={`p-0.5 rounded opacity-70 hover:opacity-100 cursor-pointer shrink-0 ${
                          isUser ? 'text-white' : 'text-[#8A7B99]'
                        }`}
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                    {msg.vehiclePlate && (
                      <p className={`inline-block px-2 py-0.5 rounded font-mono text-[11px] font-bold ${isUser ? 'bg-white/20 text-white' : 'bg-[#F5EFFF] text-[#5B41A8]'}`}>
                        Plate: {msg.vehiclePlate}
                      </p>
                    )}
                    {msg.imageDataUrl && (
                      <img src={msg.imageDataUrl} alt="Shared travel photo" className="w-full max-w-[230px] max-h-40 object-cover rounded-xl border border-white/20" />
                    )}
                    {msg.audioDataUrl && (
                      <audio controls src={msg.audioDataUrl} className="h-8 w-full max-w-[230px]" />
                    )}
                    <p className={`text-[10px] ${isUser ? 'text-white/80' : 'text-[#8A7B99]'}`}>
                      {msg.senderName} · {new Date(msg.createdAtIso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      {isUser ? (msg.readByRecipient ? ' · Read' : ' · Sent') : ''}
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <form
          className="rounded-2xl border border-[#EFE4EE] bg-[#FAF7FC] p-3 flex flex-wrap items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const plate = travelPlate.trim().toUpperCase();
            if (!plate && !travelPhoto) return;
            const mapsUrl = `https://maps.google.com/?q=${lastKnownLocation.lat.toFixed(5)},${lastKnownLocation.lng.toFixed(5)}`;
            sendFamilyChatMessage(
              'user',
              `Travelling${plate ? ` · Number Plate: ${plate}` : ''}. Location: ${mapsUrl}`,
              { ...(plate ? { vehiclePlate: plate } : {}), ...(travelPhoto ? { imageDataUrl: travelPhoto } : {}) },
            );
            setTravelPlate('');
            setTravelPhoto(null);
          }}
        >
          <input
            type="text"
            value={travelPlate}
            onChange={(e) => setTravelPlate(e.target.value.toUpperCase())}
            placeholder="Cab / Auto number plate (e.g. MH 12 AB 4567)"
            className="flex-1 min-w-[180px] pastel-input px-3 py-2 text-xs font-mono uppercase"
          />
          <label className="inline-flex items-center gap-1 px-3 py-2 rounded-full bg-white border border-[#DFD2FA] text-[11px] font-bold text-[#5B41A8] cursor-pointer">
            <Camera className="w-3.5 h-3.5" />
            {travelPhoto ? 'Photo Ready' : 'Upload Photo'}
            <input
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onloadend = () => {
                  if (typeof reader.result === 'string') setTravelPhoto(reader.result);
                };
                reader.readAsDataURL(file);
              }}
            />
          </label>
          <button
            type="submit"
            className="px-4 py-2 rounded-full pastel-btn-primary text-[11px] font-bold cursor-pointer"
          >
            Send Travel Info
          </button>
        </form>

        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!chatDraft.trim()) return;
            sendFamilyChatMessage('user', chatDraft);
            setChatDraft('');
          }}
        >
          <input
            type="text"
            value={chatDraft}
            onChange={(e) => setChatDraft(e.target.value)}
            placeholder="Message your parent or guardian..."
            className="flex-1 pastel-input px-4 py-2.5 text-xs"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full pastel-btn-primary text-xs font-display font-semibold cursor-pointer shrink-0"
          >
            <Send className="w-3.5 h-3.5" />
            Send
          </button>
        </form>
      </section>

      {/* Harassment & Cybercrime Anonymous Complaint Redirect */}
      <section className="pastel-card overflow-hidden grid grid-cols-1 md:grid-cols-12 items-stretch border-2 border-[#F5B7AC]">
        <div className="md:col-span-4 relative min-h-[150px]">
          <img
            src={MEDIA_ASSETS.voiceGuardConcept}
            alt="Support for harassment, stalking, and online abuse complaints"
            className="w-full h-full object-cover"
          />
          <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-[#C83752] text-white text-[10px] font-bold uppercase tracking-wide shadow">
            Harassment Complaint
          </span>
        </div>
        <div className="md:col-span-8 p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1 max-w-xl">
            <h2 className="font-display text-lg font-bold text-[#493B59]">
              Report Harassment, Stalking or Cyber Abuse Anonymously
            </h2>
            <p className="text-xs text-[#6E5F7E] leading-relaxed">
              Directly submit an anonymous harassment or cybercrime complaint on the official Cybercrime Portal (`cybercrime.gov.in`).
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a
              href="https://cybercrime.gov.in/crimereportanonymously"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full pastel-btn-sos text-xs font-display font-bold"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              File Complaint Now
            </a>
            <button
              type="button"
              onClick={() => setScreen('report')}
              className="px-4 py-2.5 rounded-full bg-white border border-[#EFE4EE] text-xs font-bold text-[#493B59] cursor-pointer"
            >
              Local Incident Form
            </button>
          </div>
        </div>
      </section>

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
            {contacts.length === 0 ? (
              <div className="py-5 text-center space-y-2.5">
                <p className="text-xs text-[#6E5F7E]">
                  No emergency contacts added yet. Add a parent, guardian, or trusted friend so SOS and Quick Dial can reach them.
                </p>
                <button
                  type="button"
                  onClick={() => setScreen('contacts')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full pastel-btn-primary text-xs font-display font-semibold cursor-pointer"
                >
                  + Add Emergency Contact
                </button>
              </div>
            ) : (
              contacts.slice(0, 3).map((c) => (
                <div key={c.id} className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-bold text-[#493B59]">{c.name}</p>
                    <p className="text-xs text-[#6E5F7E]">
                      {c.relationship} · Priority {c.priority}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="hidden sm:inline font-mono text-xs tabular-nums text-[#6E5F7E]">
                      {c.phone}
                    </span>
                    <a
                      href={`tel:${c.phone}`}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#E4F5EA] border border-[#8AD1AE] text-xs font-bold text-[#1E5C41] hover:brightness-97"
                    >
                      <PhoneCall className="w-3 h-3" />
                      Call
                    </a>
                  </div>
                </div>
              ))
            )}
          </div>
          <div className="pt-2 border-t border-[#F3E8F1] flex flex-wrap items-center gap-2 text-xs">
            <span className="font-bold text-[#6E5F7E]">Quick Dial:</span>
            <a href="tel:112" className="px-3 py-1 rounded-full bg-[#FFE3DC] text-[#9C3325] font-bold">112 Emergency</a>
            <a href="tel:181" className="px-3 py-1 rounded-full bg-[#F5EFFF] text-[#5B41A8] font-bold">181 Women</a>
            <a href="tel:108" className="px-3 py-1 rounded-full bg-[#FFF3EF] text-[#9C3325] font-bold">108 Ambulance</a>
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
      <AmbulanceEmergencyModal
        open={ambulanceOpen}
        onClose={() => setAmbulanceOpen(false)}
        nearestHospitalName={nearestHospital?.name}
        lat={location.lat}
        lng={location.lng}
        onConfirmDispatch={() => {
          const mapsUrl = `https://maps.google.com/?q=${location.lat.toFixed(5)},${location.lng.toFixed(5)}`;
          const msg = `Ambulance emergency requested. Location: ${mapsUrl}${nearestHospital ? ` (Nearest hospital: ${nearestHospital.name})` : ''}.`;
          sendParentMessage('manual', 'Ambulance Emergency Requested', msg);
          sendFamilyChatMessage('user', msg);
        }}
      />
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
    addContact,
    safePlaces,
    unsafeZones,
    location,
    isOnline,
    setScreen,
    addEvidenceRecord,
    showToast,
    sendParentMessage,
    sendFamilyChatMessage,
    voiceSosEnabled,
    voiceSosLastHeard,
    toggleVoiceSos,
    offlineQueue,
    queueOfflineSosNow,
    retryOfflineQueue,
    removeFromOfflineQueue,
    audioGuidanceEnabled,
    toggleAudioGuidance,
    speakContextGuidance,
    simpleMode,
    t,
  } = useApp();
  const [previewPlaying, setPreviewPlaying] = useState(false);
  const [sosAmbulanceOpen, setSosAmbulanceOpen] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [qcName, setQcName] = useState('');
  const [qcRel, setQcRel] = useState('');
  const [qcPhone, setQcPhone] = useState('');

  // Live SOS front + rear camera, mic, auto-flash, and timestamped recording
  const rearVideoRef = useRef<HTMLVideoElement | null>(null);
  const frontVideoRef = useRef<HTMLVideoElement | null>(null);
  const rearStreamRef = useRef<MediaStream | null>(null);
  const frontStreamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const captureStartRef = useRef<number>(0);

  const [rearActive, setRearActive] = useState(false);
  const [frontActive, setFrontActive] = useState(false);
  const [micActive, setMicActive] = useState(false);
  const [recording, setRecording] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [torchSupported, setTorchSupported] = useState(false);
  const [darkDetected, setDarkDetected] = useState(false);
  const [avgBrightness, setAvgBrightness] = useState(128);
  const [captureError, setCaptureError] = useState<string | null>(null);
  const [recordedUrl, setRecordedUrl] = useState<string | null>(null);
  const [liveTimestamp, setLiveTimestamp] = useState(() => new Date().toLocaleString());

  const stopAllSosCapture = (saveToLocker = false) => {
    const durationSeconds = captureStartRef.current
      ? Math.max(1, Math.round((Date.now() - captureStartRef.current) / 1000))
      : 0;
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      try {
        recorderRef.current.stop();
      } catch {
        // ignore recorder stop error
      }
    }
    recorderRef.current = null;
    setStreamTorch(rearStreamRef.current, false).catch(() => undefined);
    stopMediaStream(rearStreamRef.current);
    stopMediaStream(frontStreamRef.current);
    rearStreamRef.current = null;
    frontStreamRef.current = null;
    setRearActive(false);
    setFrontActive(false);
    setMicActive(false);
    setRecording(false);
    setTorchOn(false);

    if (saveToLocker && durationSeconds > 0) {
      addEvidenceRecord({
        label: `SOS Auto-Capture (${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})`,
        mediaType: 'video',
        durationSeconds,
        storageLocation: 'device_local_only',
        lat: location.lat,
        lng: location.lng,
        sharedWithContacts: true,
      }).catch(() => undefined);
    }
  };

  useEffect(() => {
    if (!activeAlert) {
      stopAllSosCapture(false);
      return;
    }

    let cancelled = false;
    setCaptureError(null);
    setRecordedUrl(null);
    captureStartRef.current = Date.now();

    (async () => {
      const rear = await startCameraStream('environment', true);
      if (cancelled) {
        stopMediaStream(rear);
        return;
      }
      if (rear) {
        rearStreamRef.current = rear;
        setRearActive(rear.getVideoTracks().length > 0);
        setMicActive(rear.getAudioTracks().length > 0);
        if (rearVideoRef.current) {
          rearVideoRef.current.srcObject = rear;
          rearVideoRef.current.play().catch(() => undefined);
        }
        const caps = (rear.getVideoTracks()[0]?.getCapabilities?.() || {}) as { torch?: boolean };
        setTorchSupported(Boolean(caps.torch));

        if (typeof MediaRecorder !== 'undefined') {
          try {
            chunksRef.current = [];
            const rec = new MediaRecorder(rear);
            rec.ondataavailable = (ev) => {
              if (ev.data && ev.data.size > 0) chunksRef.current.push(ev.data);
            };
            rec.onstop = () => {
              if (chunksRef.current.length > 0) {
                const blob = new Blob(chunksRef.current, { type: rec.mimeType || 'video/webm' });
                setRecordedUrl(URL.createObjectURL(blob));
              }
            };
            rec.start(1000);
            recorderRef.current = rec;
            setRecording(true);
          } catch {
            // MediaRecorder unavailable for this stream
          }
        }
      }

      const front = await startCameraStream('user', !rear || rear.getAudioTracks().length === 0);
      if (cancelled) {
        stopMediaStream(front);
        return;
      }
      if (front) {
        frontStreamRef.current = front;
        setFrontActive(front.getVideoTracks().length > 0);
        if (front.getAudioTracks().length > 0) setMicActive(true);
        if (frontVideoRef.current) {
          frontVideoRef.current.srcObject = front;
          frontVideoRef.current.play().catch(() => undefined);
        }
      }

      if (!rear && !front) {
        setCaptureError('Camera/microphone permission was not granted in this browser. Location & timestamp logging remain active.');
      }
    })();

    const tick = window.setInterval(async () => {
      setLiveTimestamp(new Date().toLocaleString());
      const luma = measureVideoBrightness(rearVideoRef.current || frontVideoRef.current);
      setAvgBrightness(luma);
      const isDark = luma < 65;
      setDarkDetected(isDark);
      if (isDark && rearStreamRef.current && !torchOn) {
        const res = await setStreamTorch(rearStreamRef.current, true);
        if (res.active) setTorchOn(true);
      }
    }, 1000);

    return () => {
      cancelled = true;
      window.clearInterval(tick);
      stopAllSosCapture(false);
    };
  }, [activeAlert?.id]);

  const toggleManualTorch = async () => {
    const next = !torchOn;
    const res = await setStreamTorch(rearStreamRef.current, next);
    setTorchSupported(res.supported);
    setTorchOn(res.active);
    if (!res.supported) {
      showToast('Hardware camera flash is not supported on this device/browser.', 'info');
    }
  };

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

  const exitDirectionLabel = (fromLat: number, fromLng: number, toLat: number, toLng: number) => {
    const ns = toLat >= fromLat ? 'North' : 'South';
    const ew = toLng >= fromLng ? 'East' : 'West';
    return `Head ${ns}-${ew}`;
  };

  const alternativeExitRoutes = [...safePlaces]
    .filter((p) => p.verificationStatus === 'verified')
    .map((p) => {
      const dist = haversineMeters(location, p);
      const mid = { lat: (location.lat + p.lat) / 2, lng: (location.lng + p.lng) / 2 };
      const hazardNear = unsafeZones.some((z) => haversineMeters(mid, z) <= z.radiusMeters * 1.1);
      return {
        ...p,
        dist,
        walkMins: Math.max(1, Math.round(dist / 75)),
        direction: exitDirectionLabel(location.lat, location.lng, p.lat, p.lng),
        hazardNear,
      };
    })
    .sort((a, b) => (a.hazardNear === b.hazardNear ? a.dist - b.dist : a.hazardNear ? 1 : -1))
    .slice(0, 3);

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
          <h1 className="font-display text-3xl font-bold text-[#493B59]">{t('emergencySosConsole')}</h1>
          <p className="text-sm text-[#6E5F7E] mt-1">
            Immediate alert workflow with clear cancellation, SMS fallback preparation, and honest delivery tracking.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setScreen('dashboard')}
          className="px-4 py-2 rounded-full bg-white border border-[#EFE4EE] text-xs font-bold text-[#493B59] hover:bg-[#F7F1FA] cursor-pointer"
        >
          {t('backToDashboard')}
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

          {/* Live Front & Rear Camera, Mic, Auto-Flash & Timestamped Telemetry */}
          <div className="rounded-3xl bg-white/95 border border-[#EFE4EE] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-display text-sm font-semibold text-[#493B59] flex items-center gap-2">
                  <Video className="w-4 h-4 text-[#C83752]" />
                  Live SOS Camera, Mic &amp; Auto-Flash Capture
                </p>
                <p className="text-[11px] font-mono text-[#6E5F7E] mt-0.5">
                  Timestamp: {liveTimestamp} · GPS: {location.lat.toFixed(5)}, {location.lng.toFixed(5)}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full ${micActive ? 'bg-[#E4F5EA] text-[#1E5C41]' : 'bg-[#FFF1D9] text-[#9E6716]'}`}>
                  {micActive ? <Mic className="w-3 h-3" /> : <MicOff className="w-3 h-3" />}
                  {micActive ? 'Mic Active' : 'Mic Off'}
                </span>
                <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full ${darkDetected ? 'bg-[#493B59] text-white' : 'bg-[#F3EEFF] text-[#5B41A8]'}`}>
                  <Flashlight className="w-3 h-3" />
                  {torchOn ? 'Flash ON (Dark)' : darkDetected ? `Dark Area (${avgBrightness})` : `Light OK (${avgBrightness})`}
                </span>
                {recording && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FFE3DC] text-[#C83752]">
                    ● Recording
                  </span>
                )}
              </div>
            </div>

            {captureError && (
              <p className="text-xs font-semibold text-[#9E6716] bg-[#FFF1D9] border border-[#F3D5A3] rounded-2xl px-3.5 py-2.5">
                {captureError}
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-2xl overflow-hidden border border-[#EFE4EE] bg-[#1E1924] relative aspect-video flex items-center justify-center">
                <video ref={rearVideoRef} muted playsInline className="w-full h-full object-cover" />
                <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-black/60 text-white text-[10px] font-bold inline-flex items-center gap-1">
                  <Camera className="w-3 h-3" />
                  Rear Camera {rearActive ? '· Live' : '· Unavailable'}
                </span>
                <span className="absolute bottom-2 left-2 right-2 px-2 py-0.5 rounded bg-black/60 text-white font-mono text-[10px] truncate">
                  {liveTimestamp} · {location.lat.toFixed(4)}, {location.lng.toFixed(4)}
                </span>
              </div>
              <div className="rounded-2xl overflow-hidden border border-[#EFE4EE] bg-[#1E1924] relative aspect-video flex items-center justify-center">
                <video ref={frontVideoRef} muted playsInline className="w-full h-full object-cover" />
                <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-black/60 text-white text-[10px] font-bold inline-flex items-center gap-1">
                  <Camera className="w-3 h-3" />
                  Front Camera {frontActive ? '· Live' : '· Unavailable'}
                </span>
                <span className="absolute bottom-2 left-2 right-2 px-2 py-0.5 rounded bg-black/60 text-white font-mono text-[10px] truncate">
                  {liveTimestamp} · {location.lat.toFixed(4)}, {location.lng.toFixed(4)}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <button
                type="button"
                onClick={toggleManualTorch}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#F3EEFF] border border-[#DFD2FA] font-bold text-[#5B41A8] cursor-pointer"
              >
                <Flashlight className="w-3.5 h-3.5" />
                {torchOn ? 'Turn Flash Off' : torchSupported ? 'Turn Flash On' : 'Check Flash / Torch'}
              </button>
              <button
                type="button"
                onClick={() => stopAllSosCapture(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white border border-[#EFE4EE] font-bold text-[#493B59] cursor-pointer"
              >
                Save Capture to Evidence Locker
              </button>
              {recordedUrl && (
                <a
                  href={recordedUrl}
                  download={`safecircle-sos-${Date.now()}.webm`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#E4F5EA] text-[#1E5C41] font-bold"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download Recording
                </a>
              )}
            </div>
          </div>

          {/* Nearby Alternative Exit Routes during Emergency */}
          <div className="rounded-3xl bg-white/95 border border-[#EFE4EE] p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-display text-sm font-semibold text-[#493B59] flex items-center gap-2">
                  <Route className="w-4 h-4 text-[#2D8A64]" />
                  Nearby Alternative Exit Routes (Safest Escapes)
                </p>
                <p className="text-xs text-[#6E5F7E]">
                  Closest verified safe spots ranked to avoid nearby unsafe zones.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setScreen('saferoute')}
                className="text-xs font-bold text-[#6F53C4] hover:underline cursor-pointer"
              >
                Open SafeRoute Map →
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {alternativeExitRoutes.map((exit, idx) => (
                <div
                  key={exit.id}
                  className={`rounded-2xl border p-3.5 space-y-2 text-xs ${
                    idx === 0
                      ? 'bg-[#EEFAF3] border-[#8AD1AE]'
                      : 'bg-[#FAF7FC] border-[#EFE4EE]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-bold text-[#493B59] leading-snug">{exit.name}</span>
                    <span className="px-2 py-0.5 rounded-full bg-white text-[10px] font-bold text-[#2D8A64] shrink-0">
                      {idx === 0 ? 'Best Exit' : `Alt #${idx}`}
                    </span>
                  </div>
                  <p className="text-[11px] font-semibold text-[#6E5F7E]">
                    {exit.direction} · ~{exit.walkMins} min walk ({exit.dist < 1000 ? `${Math.round(exit.dist)} m` : `${(exit.dist / 1000).toFixed(1)} km`})
                  </p>
                  <a
                    href={`https://www.google.com/maps/dir/?api=1&origin=${location.lat},${location.lng}&destination=${exit.lat},${exit.lng}&travelmode=walking`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white border border-[#E5DCE9] font-bold text-[#6F53C4] hover:bg-[#F5EFFF]"
                  >
                    <ExternalLink className="w-3 h-3" />
                    Walk Exit Route
                  </a>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                stopAllSosCapture(true);
                resolveEmergency();
              }}
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#4CC292] to-[#2D8A64] px-6 py-3.5 text-sm font-display font-semibold text-white shadow-[0_10px_22px_-8px_rgba(45,138,100,0.5)] cursor-pointer hover:brightness-105"
            >
              <CheckCircle2 className="w-4 h-4" />
              I Am Safe (Resolve)
            </button>
            <button
              type="button"
              onClick={() => {
                stopAllSosCapture(false);
                cancelEmergencyAsFalsePositive();
              }}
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
            <div className="flex flex-col items-center gap-2 pt-1">
              <button
                type="button"
                onClick={toggleVoiceSos}
                aria-pressed={voiceSosEnabled}
                className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full border text-xs font-display font-bold cursor-pointer transition-all ${
                  voiceSosEnabled
                    ? 'bg-[#EB4A6A] border-[#EB4A6A] text-white shadow-[0_8px_20px_-8px_rgba(235,74,106,0.55)]'
                    : 'bg-white border-[#F2B1BE] text-[#A8273E] hover:bg-[#FFE8EE]'
                }`}
              >
                {voiceSosEnabled ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
                {voiceSosEnabled ? 'Voice SOS: ON (Listening for "Help" / "SOS")' : 'Turn On Voice-Activated SOS'}
              </button>
              <button
                type="button"
                onClick={() => setSosAmbulanceOpen(true)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#FFF3EF] border border-[#F5B7AC] text-[#9C3325] text-xs font-display font-bold cursor-pointer hover:brightness-97"
              >
                <Hospital className="w-4 h-4" />
                Ask for Ambulance (108)
              </button>
              <button
                type="button"
                onClick={() => queueOfflineSosNow()}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#FFF8EB] border border-[#F3D5A3] text-[#6B4B16] text-xs font-display font-bold cursor-pointer hover:brightness-97"
              >
                <WifiOff className="w-4 h-4" />
                Queue Offline SOS ({offlineQueue.length})
              </button>
              {voiceSosEnabled && voiceSosLastHeard && (
                <p className="text-[11px] font-mono text-[#6E5F7E]">
                  Heard: &ldquo;{voiceSosLastHeard}&rdquo;
                </p>
              )}
            </div>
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

      {/* Emergency Contact Quick Dial */}
      <section className="pastel-card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-semibold text-[#493B59] flex items-center gap-2">
              <PhoneCall className="w-4 h-4 text-[#2D8A64]" />
              Emergency Contact Quick Dial
            </h2>
            <p className="text-xs text-[#6E5F7E] mt-0.5">
              One-tap calling for your priority trusted contacts and national emergency helplines.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setQuickAddOpen((v) => !v)}
              className="text-xs font-bold text-[#2D8A64] hover:underline cursor-pointer"
            >
              {quickAddOpen ? 'Close' : '+ Add Contact'}
            </button>
            <button
              type="button"
              onClick={() => setScreen('contacts')}
              className="text-xs font-bold text-[#6F53C4] hover:underline cursor-pointer"
            >
              Manage Contacts
            </button>
          </div>
        </div>
        {(quickAddOpen || contacts.length === 0) && (
          <form
            className="rounded-2xl border border-[#EFE4EE] bg-[#FAF7FC] p-3.5 grid grid-cols-1 sm:grid-cols-4 gap-2.5"
            onSubmit={async (e) => {
              e.preventDefault();
              if (!qcName.trim() || !qcPhone.trim()) return;
              await addContact({
                name: qcName.trim(),
                relationship: qcRel.trim() || 'Family / Guardian',
                phone: qcPhone.trim(),
                priority: contacts.length + 1,
                smsFallbackEnabled: true,
              });
              setQcName('');
              setQcRel('');
              setQcPhone('');
              setQuickAddOpen(false);
            }}
          >
            <input
              required
              value={qcName}
              onChange={(e) => setQcName(e.target.value)}
              placeholder="Contact name"
              className="pastel-input px-3 py-2 text-xs"
            />
            <input
              value={qcRel}
              onChange={(e) => setQcRel(e.target.value)}
              placeholder="Relationship (e.g. Mother)"
              className="pastel-input px-3 py-2 text-xs"
            />
            <input
              required
              value={qcPhone}
              onChange={(e) => setQcPhone(e.target.value)}
              placeholder="Phone number"
              className="pastel-input px-3 py-2 text-xs"
            />
            <button
              type="submit"
              className="rounded-full pastel-btn-primary text-xs font-display font-semibold py-2 px-4 cursor-pointer"
            >
              Save Contact
            </button>
          </form>
        )}
        {contacts.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {[...contacts]
              .sort((a, b) => a.priority - b.priority)
              .map((c) => (
                <a
                  key={c.id}
                  href={`tel:${c.phone}`}
                  className="rounded-2xl border border-[#C6EBD7] bg-[#EEFAF3] p-3.5 flex items-center justify-between gap-2 hover:brightness-97 transition"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#493B59] truncate">
                      #{c.priority} {c.name}
                    </p>
                    <p className="text-[11px] text-[#6E5F7E] font-mono truncate">{c.phone}</p>
                  </div>
                  <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#2D8A64] text-white text-[11px] font-bold shrink-0">
                    <PhoneCall className="w-3 h-3" />
                    Call
                  </span>
                </a>
              ))}
          </div>
        )}
        <div className="flex flex-wrap gap-2 text-xs pt-1">
          <a href="tel:112" className="px-4 py-2 rounded-full pastel-btn-sos font-bold">Call 112 (Emergency)</a>
          <a href="tel:181" className="px-4 py-2 rounded-full bg-[#F1E9FF] text-[#5B41A8] font-bold">Call 181 (Women Helpline)</a>
          <a href="tel:108" className="px-4 py-2 rounded-full bg-[#FFF3EF] text-[#9C3325] font-bold">Call 108 (Ambulance)</a>
          <a href="tel:100" className="px-4 py-2 rounded-full bg-[#EEF6FF] text-[#2F64BA] font-bold">Call 100 (Police)</a>
        </div>
      </section>

      {/* Offline SOS Queue */}
      <section className="pastel-card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold text-[#493B59] flex items-center gap-2">
              <WifiOff className="w-4 h-4 text-[#C2781A]" />
              Offline SOS Queue ({offlineQueue.length})
            </h2>
            <p className="text-xs text-[#6E5F7E] mt-0.5">
              SOS alerts queued when offline or on weak signal. Automatically syncs when internet reconnects.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => queueOfflineSosNow()}
              className="px-4 py-2 rounded-full bg-[#FFF8EB] border border-[#F3D5A3] text-xs font-bold text-[#6B4B16] cursor-pointer"
            >
              + Queue Offline SOS
            </button>
            <button
              type="button"
              onClick={retryOfflineQueue}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full pastel-btn-primary text-xs font-display font-semibold cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Sync Queue Now
            </button>
          </div>
        </div>

        {offlineQueue.length === 0 ? (
          <p className="text-xs text-[#6E5F7E]">
            No offline SOS alerts waiting in the queue.
          </p>
        ) : (
          <div className="space-y-2.5">
            {offlineQueue.map((item) => (
              <div
                key={item.localId}
                className="rounded-2xl border border-[#F3D5A3] bg-[#FFFDF8] p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs"
              >
                <div className="space-y-0.5">
                  <p className="font-bold text-[#493B59]">
                    Queued SOS ({item.alert.triggerType.replace(/_/g, ' ')})
                  </p>
                  <p className="text-[#6E5F7E] font-mono">
                    {new Date(item.queuedAtIso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} ·{' '}
                    {item.alert.lat.toFixed(4)}, {item.alert.lng.toFixed(4)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <a
                    href={buildSmsFallbackHref(
                      contacts.map((c) => c.phone),
                      item.alert.lat,
                      item.alert.lng,
                      item.alert.triggerType,
                    )}
                    className="px-3 py-1.5 rounded-full bg-[#F5EFFF] text-[#5B41A8] font-bold"
                  >
                    SMS Draft
                  </a>
                  <button
                    type="button"
                    onClick={() => removeFromOfflineQueue(item.localId)}
                    className="px-3 py-1.5 rounded-full bg-[#FFE3DC] text-[#9C3325] font-bold cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <ShakeSosCard />
      <AmbulanceEmergencyModal
        open={sosAmbulanceOpen}
        onClose={() => setSosAmbulanceOpen(false)}
        lat={location.lat}
        lng={location.lng}
        onConfirmDispatch={() => {
          const mapsUrl = `https://maps.google.com/?q=${location.lat.toFixed(5)},${location.lng.toFixed(5)}`;
          const msg = `Ambulance emergency requested from SOS Console. Location: ${mapsUrl}.`;
          sendParentMessage('manual', 'Ambulance Emergency Requested', msg);
          sendFamilyChatMessage('user', msg);
        }}
      />
    </div>
  );
};
