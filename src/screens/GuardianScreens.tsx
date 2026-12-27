import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  Battery,
  BatteryCharging,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Link2,
  MapPin,
  MessageCircle,
  Mic,
  MicOff,
  Navigation,
  Phone,
  RefreshCw,
  Send,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Trash2,
  UserCheck,
  Users,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SafetyMap } from '../components/SafetyMap';
import { GuardianCareIllustration, PastelIconOrb } from '../components/PastelDecor';
import type { GuardianLinkItem } from '../types/app';

function formatRelativeTime(iso: string): string {
  const diffSec = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return 'just now';
  const min = Math.round(diffSec / 60);
  if (min < 60) return `${min}m ago`;
  const hrs = Math.round(min / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.round(hrs / 24)}d ago`;
}

export const GuardianLoginScreen: React.FC = () => {
  const {
    signInAsGuardianWithGoogle,
    enterGuardianDemoMode,
    setScreen,
    authError,
  } = useApp();
  const [pairingCode, setPairingCode] = useState('');

  return (
    <div className="max-w-lg mx-auto py-8">
      <div className="pastel-card-glass p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <PastelIconOrb tone="mint" size="md">
              <Users className="w-5 h-5" />
            </PastelIconOrb>
            <div>
              <h1 className="font-display text-2xl font-bold text-[#493B59]">Parent / Guardian Login</h1>
              <p className="text-xs font-semibold text-[#6E5F7E]">
                Consent-based location &amp; phone status monitor
              </p>
            </div>
          </div>
          <GuardianCareIllustration className="w-24 h-20 shrink-0 self-center sm:self-auto" />
        </div>

        <p className="text-sm text-[#6E5F7E] leading-relaxed">
          Monitor a linked family member&apos;s shared GPS location, battery level, network status, active SafeCircle journey, and SOS alerts. Access requires an active pairing code approved by the user.
        </p>

        <label className="block text-xs font-bold text-[#6E5F7E]">
          Pairing code (optional for demo preview)
          <div className="mt-1.5 flex items-center gap-2 pastel-input px-3.5 py-2.5">
            <KeyRound className="w-4 h-4 text-[#8A7B99] shrink-0" />
            <input
              type="text"
              value={pairingCode}
              onChange={(e) => setPairingCode(e.target.value.toUpperCase())}
              maxLength={20}
              placeholder="e.g., SC-7K4M9P"
              className="w-full bg-transparent text-sm font-mono tracking-wider uppercase outline-none"
            />
          </div>
        </label>

        {authError && (
          <div className="rounded-2xl border border-[#F3D5A3] bg-[#FFF1D9] p-3 text-xs font-semibold text-[#6B4B16]">
            {authError}
          </div>
        )}

        <div className="space-y-3">
          <button
            type="button"
            onClick={() => signInAsGuardianWithGoogle(pairingCode)}
            className="w-full py-3.5 rounded-full pastel-btn-mint text-sm font-display font-semibold cursor-pointer flex items-center justify-center gap-2"
          >
            <ShieldCheck className="w-4 h-4" />
            Continue as Guardian with Google
          </button>
          <button
            type="button"
            onClick={enterGuardianDemoMode}
            className="w-full py-3 rounded-full bg-[#E4F5EA] border border-[#BFE8CE] text-sm font-bold text-[#1E5C41] cursor-pointer"
          >
            Open Guardian Monitor (Demo Preview)
          </button>
        </div>

        <div className="pt-4 border-t border-[#EFE4EE] flex flex-wrap items-center justify-between gap-3 text-xs font-bold text-[#6E5F7E]">
          <button type="button" onClick={() => setScreen('login')} className="hover:text-[#6F53C4] cursor-pointer">
            Switch to User / Student Login
          </button>
          <button type="button" onClick={() => setScreen('admin_login')} className="hover:text-[#6F53C4] cursor-pointer">
            Admin Console
          </button>
        </div>
      </div>
    </div>
  );
};

export const GuardianDashboardScreen: React.FC = () => {
  const {
    monitoredWards,
    safePlaces,
    unsafeZones,
    quotaExceeded,
    claimGuardianInvite,
    revokeGuardianLink,
    acknowledgeWardAlert,
    refreshMonitoredWards,
    setGuardianSessionActive,
    setScreen,
    showToast,
    parentMessages,
    markParentMessageRead,
    markAllParentMessagesRead,
    familyChatMessages,
    sendFamilyChatMessage,
    markFamilyChatRead,
    deleteFamilyChatMessage,
    clearFamilyChatHistory,
  } = useApp();
  const [guardianChatDraft, setGuardianChatDraft] = useState('');

  useEffect(() => {
    markFamilyChatRead('parent');
  }, [familyChatMessages.length, markFamilyChatRead]);

  const activeWards = useMemo(
    () => monitoredWards.filter((w) => w.status === 'active'),
    [monitoredWards],
  );
  const [selectedId, setSelectedId] = useState<string>(activeWards[0]?.id || '');
  const [codeInput, setCodeInput] = useState('');
  const [linkFeedback, setLinkFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [copiedCoords, setCopiedCoords] = useState(false);

  const selected: GuardianLinkItem | undefined =
    activeWards.find((w) => w.id === selectedId) || activeWards[0];

  const handleLinkSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await claimGuardianInvite(codeInput);
    setLinkFeedback(res);
    if (res.ok) {
      setSelectedId(codeInput.trim().toUpperCase());
      setCodeInput('');
    }
  };

  const handleCopyCoords = async (lat: number, lng: number) => {
    try {
      await navigator.clipboard.writeText(`${lat.toFixed(5)}, ${lng.toFixed(5)}`);
      setCopiedCoords(true);
      showToast('Coordinates copied to clipboard.', 'success');
      window.setTimeout(() => setCopiedCoords(false), 2000);
    } catch {
      showToast('Could not copy coordinates.', 'warn');
    }
  };

  const statusTone = selected
    ? selected.shareAlerts && (selected.activeAlertStatus === 'active' || selected.activeAlertStatus === 'queued_offline')
      ? 'alert'
      : selected.activeJourneyStatus === 'escalated' || selected.activeJourneyStatus === 'checkin_overdue'
        ? 'warn'
        : selected.activeJourneyStatus === 'active'
          ? 'journey'
          : 'safe'
    : 'safe';

  const isLowBattery = Boolean(
    selected && selected.sharePhoneStatus && selected.batteryPercent <= 20 && !selected.batteryCharging,
  );
  const isStaleSync = Boolean(
    selected && Date.now() - new Date(selected.updatedAtIso).getTime() > 10 * 60 * 1000,
  );
  const isWardOffline = Boolean(
    selected && selected.sharePhoneStatus && (selected.networkStatus === 'offline' || isStaleSync),
  );
  const mapsUrl = selected
    ? `https://maps.google.com/?q=${selected.lastLat.toFixed(5)},${selected.lastLng.toFixed(5)}`
    : '#';

  return (
    <div className="space-y-6">
      <div className="rounded-[30px] border-2 border-white bg-gradient-to-r from-[#EAF9F1] via-[#F2F8FF] to-[#FFF6FA] p-5 sm:p-6 shadow-[0_14px_32px_-16px_rgba(78,186,136,0.22)] flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <GuardianCareIllustration className="w-24 h-20 hidden sm:block shrink-0" />
          <div>
            <p className="text-xs font-bold text-[#287D58]">
              Parent / Guardian Portal · Consent-Based Monitor
            </p>
            <h1 className="font-display text-3xl font-bold text-[#493B59] mt-0.5">
              Family Safety &amp; Phone Monitor
            </h1>
            <p className="text-sm text-[#6E5F7E] mt-1">
              Live view of explicitly shared location, phone status, active journeys, and emergency alerts.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button type="button" onClick={refreshMonitoredWards} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white border border-white shadow-sm font-bold text-[#493B59] hover:bg-[#F7F1FA] cursor-pointer">
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => {
              setGuardianSessionActive(false);
              setScreen('dashboard');
            }}
            className="px-4 py-2 rounded-full bg-white border border-white shadow-sm font-bold text-[#493B59] hover:bg-[#F7F1FA] cursor-pointer"
          >
            User View
          </button>
          <button type="button" onClick={() => setScreen('login')} className="px-5 py-2 rounded-full pastel-btn-primary font-display font-semibold cursor-pointer">
            Switch Account
          </button>
        </div>
      </div>

      {activeWards.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {activeWards.map((w) => (
            <button
              key={w.id}
              type="button"
              onClick={() => setSelectedId(w.id)}
              className={`px-4 py-2 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                selected?.id === w.id
                  ? 'border-[#8AD1AE] bg-[#E4F5EA] text-[#1E5C41]'
                  : 'border-[#EFE4EE] bg-white text-[#6E5F7E]'
              }`}
            >
              {w.wardDisplayName}
            </button>
          ))}
        </div>
      )}

      {!selected ? (
        <div className="pastel-card p-8 space-y-5 max-w-xl">
          <div className="flex items-center gap-3">
            <PastelIconOrb tone="mint" size="md">
              <Link2 className="w-5 h-5" />
            </PastelIconOrb>
            <h2 className="font-display text-xl font-semibold text-[#493B59]">No linked family member yet</h2>
          </div>
          <p className="text-sm text-[#6E5F7E]">
            Ask your family member to open <strong className="text-[#493B59]">Privacy Settings</strong> or <strong className="text-[#493B59]">Trusted Contacts</strong>, generate a pairing code, and enter it below.
          </p>
          <form onSubmit={handleLinkSubmit} className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              required
              value={codeInput}
              onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
              placeholder="Pairing code (e.g., SC-7K4M9P)"
              className="flex-1 pastel-input px-4 py-2.5 text-sm font-mono uppercase"
            />
            <button type="submit" className="px-6 py-2.5 rounded-full bg-gradient-to-r from-[#4CC292] to-[#2D8A64] text-white text-sm font-display font-semibold cursor-pointer">
              Link Member
            </button>
          </form>
          {linkFeedback && (
            <p className={`text-xs font-bold ${linkFeedback.ok ? 'text-[#287D58]' : 'text-[#9E6A1A]'}`}>
              {linkFeedback.message}
            </p>
          )}
        </div>
      ) : (
        <>
          <div
            className={`rounded-[30px] border-2 border-white p-5 flex flex-wrap items-center justify-between gap-4 shadow-[0_14px_30px_-14px_rgba(116,86,201,0.18)] ${
              statusTone === 'alert'
                ? 'bg-gradient-to-r from-[#FFE3DC] to-[#FDE8F2] text-[#7D271E]'
                : statusTone === 'warn'
                  ? 'bg-gradient-to-r from-[#FFF3DC] to-[#FFECE1] text-[#6B4B16]'
                  : statusTone === 'journey'
                    ? 'bg-gradient-to-r from-[#F0E8FF] to-[#E5F2FF] text-[#493B59]'
                    : 'bg-gradient-to-r from-[#E1F7EB] via-[#F2FBF7] to-[#E5F2FF] text-[#1E5C41]'
            }`}
          >
            <div className="flex items-start gap-3.5">
              <div className="mt-0.5 shrink-0">
                {statusTone === 'alert' ? (
                  <AlertOctagon className="w-6 h-6 text-[#E64560]" />
                ) : statusTone === 'warn' ? (
                  <ShieldAlert className="w-6 h-6 text-[#C2781A]" />
                ) : statusTone === 'journey' ? (
                  <Navigation className="w-6 h-6 text-[#6F53C4]" />
                ) : (
                  <CheckCircle2 className="w-6 h-6 text-[#2D8A64]" />
                )}
              </div>
              <div>
                <h2 className="font-display text-lg font-bold text-[#493B59]">
                  {selected.wardDisplayName} —{' '}
                  {statusTone === 'alert'
                    ? `Active Emergency Alert (${selected.activeAlertTrigger.replace('_', ' ') || 'SOS'})`
                    : statusTone === 'warn'
                      ? 'Missed Check-In / Escalated'
                      : statusTone === 'journey'
                        ? `En route to ${selected.activeJourneyDestination}`
                        : 'Status Safe · Standby'}
                </h2>
                <p className="text-xs opacity-85 mt-0.5 tabular-nums">
                  Pairing code <span className="font-mono font-bold">{selected.inviteCode}</span> · Last synced{' '}
                  {new Date(selected.updatedAtIso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {statusTone === 'alert' && selected.activeAlertStatus === 'active' && (
                <button
                  type="button"
                  onClick={() => acknowledgeWardAlert(selected.id)}
                  className="px-4 py-2 rounded-full pastel-btn-sos text-xs font-display font-semibold cursor-pointer"
                >
                  Acknowledge Alert
                </button>
              )}
              {selected.wardPhone && (
                <a
                  href={`tel:${selected.wardPhone.replace(/\s+/g, '')}`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white border border-[#EFE4EE] text-[#493B59] text-xs font-bold"
                >
                  <Phone className="w-3.5 h-3.5" />
                  Call {selected.wardDisplayName.split(' ')[0]}
                </a>
              )}
              <a
                href="tel:112"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#FFDFDA] text-[#A8273E] text-xs font-bold"
              >
                Call 112
              </a>
            </div>
          </div>

          {(isLowBattery || isWardOffline) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {isLowBattery && (
                <div className="rounded-3xl border border-[#F5B7AC] bg-[#FFDFDA] p-4 flex items-start gap-3 text-[#7D271E]">
                  <Battery className="w-5 h-5 shrink-0 mt-0.5" />
                  <div className="space-y-1 text-xs min-w-0">
                    <p className="font-display font-bold text-sm">Low Battery Warning ({selected.batteryPercent}%)</p>
                    <p>Phone is not charging. Last known location was recorded before battery drop.</p>
                    {selected.shareLocation && (
                      <div className="flex flex-wrap items-center gap-3 pt-1 font-mono text-[11px] tabular-nums">
                        <span>{selected.lastLat.toFixed(4)}, {selected.lastLng.toFixed(4)}</span>
                        <button type="button" onClick={() => handleCopyCoords(selected.lastLat, selected.lastLng)} className="underline font-bold cursor-pointer">Copy</button>
                        <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="underline font-bold inline-flex items-center gap-1">Maps <ExternalLink className="w-3 h-3" /></a>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {isWardOffline && (
                <div className="rounded-3xl border border-[#F3D5A3] bg-[#FFF1D9] p-4 flex items-start gap-3 text-[#6B4B16]">
                  <WifiOff className="w-5 h-5 shrink-0 mt-0.5" />
                  <div className="space-y-1 text-xs min-w-0">
                    <p className="font-display font-bold text-sm">
                      {selected.networkStatus === 'offline'
                        ? 'Offline Warning — Phone Unreachable'
                        : `Connection Stale — Last Seen ${formatRelativeTime(selected.updatedAtIso)}`}
                    </p>
                    <p>Showing the last location received before connection dropped.</p>
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-8 space-y-3">
              {selected.shareLocation ? (
                <div className="pastel-card overflow-hidden">
                  <div className="px-5 py-3.5 border-b border-[#EFE4EE] flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      {isWardOffline ? (
                        <AlertTriangle className="w-4 h-4 text-[#C2781A]" />
                      ) : (
                        <MapPin className="w-4 h-4 text-[#2D8A64]" />
                      )}
                      <span className="font-bold text-[#493B59]">
                        {isWardOffline ? 'Last Known: ' : ''}
                        {selected.lastLocationLabel}
                      </span>
                      <span className="text-[#8A7B99]">
                        ({selected.lastLocationSource === 'gps' ? 'Live GPS' : 'Demo Ref'} · ±{selected.lastAccuracyMeters}m)
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopyCoords(selected.lastLat, selected.lastLng)}
                      className="inline-flex items-center gap-1.5 text-[#6F53C4] font-bold hover:underline font-mono tabular-nums cursor-pointer"
                    >
                      {copiedCoords ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      {selected.lastLat.toFixed(4)}, {selected.lastLng.toFixed(4)}
                    </button>
                  </div>
                  <div className="p-3">
                    <SafetyMap
                      center={{ lat: selected.lastLat, lng: selected.lastLng }}
                      userLocation={{ lat: selected.lastLat, lng: selected.lastLng }}
                      safePlaces={safePlaces.filter((p) => p.verificationStatus === 'verified')}
                      unsafeZones={unsafeZones}
                      heightClass="h-[380px]"
                      quotaExceeded={quotaExceeded}
                    />
                  </div>
                </div>
              ) : (
                <div className="pastel-card p-10 text-center space-y-2 h-[320px] flex flex-col items-center justify-center">
                  <EyeOff className="w-8 h-8 text-[#8A7B99]" />
                  <h3 className="font-display text-lg font-semibold text-[#493B59]">Location sharing is paused</h3>
                  <p className="text-xs text-[#6E5F7E] max-w-sm">
                    {selected.wardDisplayName} has paused live GPS sharing in their Privacy Settings.
                  </p>
                </div>
              )}
            </div>

            <div className="lg:col-span-4 space-y-5">
              <div className="pastel-card p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-sm font-semibold inline-flex items-center gap-2 text-[#493B59]">
                    <Smartphone className="w-4 h-4 text-[#6F53C4]" />
                    Phone Monitor
                  </h2>
                  <span className="text-[11px] font-bold text-[#8A7B99]">
                    {selected.sharePhoneStatus ? 'Live' : 'Paused'}
                  </span>
                </div>

                {selected.sharePhoneStatus ? (
                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-[#6E5F7E]">
                          {selected.batteryCharging ? <BatteryCharging className="w-4 h-4 text-[#2D8A64]" /> : <Battery className="w-4 h-4 text-[#6F53C4]" />}
                          Battery
                        </span>
                        <span className="font-mono font-bold tabular-nums text-[#493B59]">
                          {selected.batteryPercent}% {selected.batteryCharging ? '· Charging' : ''}
                        </span>
                      </div>
                      <div className="w-full h-2.5 rounded-full bg-[#F1E9FF] overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            selected.batteryPercent <= 20 ? 'bg-[#E64560]' : 'bg-[#4CC292]'
                          }`}
                          style={{ width: `${Math.max(4, Math.min(100, selected.batteryPercent))}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs pt-2 border-t border-[#F3E8F1]">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[#6E5F7E]">
                        {selected.networkStatus === 'offline' ? <WifiOff className="w-4 h-4 text-[#C2781A]" /> : <Wifi className="w-4 h-4 text-[#2D8A64]" />}
                        Connection
                      </span>
                      <span className="font-bold capitalize text-[#493B59]">{selected.networkStatus.replace('_', ' ')}</span>
                    </div>

                    <div className="flex items-center justify-between text-xs pt-2 border-t border-[#F3E8F1]">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[#6E5F7E]">
                        {selected.voiceGuardActive ? <Mic className="w-4 h-4 text-[#E64560]" /> : <MicOff className="w-4 h-4 text-[#8A7B99]" />}
                        VoiceGuard Audio
                      </span>
                      <span className={`font-bold ${selected.voiceGuardActive ? 'text-[#E64560]' : 'text-[#8A7B99]'}`}>
                        {selected.voiceGuardActive ? 'Active on-device' : 'Standby'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-xs pt-2 border-t border-[#F3E8F1]">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[#6E5F7E]">
                        <Shield className="w-4 h-4 text-[#6F53C4]" />
                        Alerts Sharing
                      </span>
                      <span className="font-bold text-[#493B59]">{selected.shareAlerts ? 'Enabled' : 'Paused'}</span>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-[#6E5F7E]">Phone status sharing is paused by {selected.wardDisplayName}.</p>
                )}
              </div>

              {selected.shareLocation && (
                <div className="pastel-card p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-sm font-semibold inline-flex items-center gap-2 text-[#493B59]">
                      <Clock className="w-4 h-4 text-[#2D8A64]" />
                      Last Known Location
                    </h2>
                    <span className="text-[11px] text-[#8A7B99] tabular-nums">{formatRelativeTime(selected.updatedAtIso)}</span>
                  </div>
                  <div className="space-y-1 text-xs">
                    <p className="font-bold text-[#493B59]">{selected.lastLocationLabel}</p>
                    <p className="font-mono text-[#6E5F7E] tabular-nums">{selected.lastLat.toFixed(5)}, {selected.lastLng.toFixed(5)}</p>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button type="button" onClick={() => handleCopyCoords(selected.lastLat, selected.lastLng)} className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-[#EFE4EE] text-xs font-bold text-[#493B59] cursor-pointer">
                      {copiedCoords ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedCoords ? 'Copied' : 'Copy Coords'}
                    </button>
                    <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-gradient-to-r from-[#4CC292] to-[#2D8A64] text-white text-xs font-bold">
                      Open Maps <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              )}

              <div className="pastel-card p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-sm font-semibold text-[#493B59]">
                    Automated Alert Messages ({parentMessages.filter((m) => !m.readByParent).length} unread)
                  </h2>
                  {parentMessages.some((m) => !m.readByParent) && (
                    <button
                      type="button"
                      onClick={() => markAllParentMessagesRead(selected?.guardianName || 'Parent / Guardian')}
                      className="text-[11px] font-bold text-[#287D58] hover:underline cursor-pointer"
                    >
                      Mark All Read
                    </button>
                  )}
                </div>
                {parentMessages.length === 0 ? (
                  <p className="text-xs text-[#6E5F7E]">
                    No automated battery, location-loss, or 12h inactivity alerts received yet.
                  </p>
                ) : (
                  <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                    {parentMessages.slice(0, 6).map((m) => (
                      <div key={m.id} className="rounded-2xl border border-[#EFE4EE] bg-[#FFFCFE] p-3 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-bold text-[#493B59]">{m.title}</p>
                          {m.readByParent ? (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#E4F5EA] text-[#1E5C41]">
                              Read
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => markParentMessageRead(m.id, selected?.guardianName || 'Parent / Guardian')}
                              className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[#6F53C4] text-white cursor-pointer"
                            >
                              Mark as Read
                            </button>
                          )}
                        </div>
                        <p className="text-[11px] text-[#6E5F7E] leading-relaxed">{m.body}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="pastel-card p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-sm font-semibold text-[#493B59] flex items-center gap-2">
                    <MessageCircle className="w-4 h-4 text-[#287D58]" />
                    Chat with {selected.wardDisplayName}
                  </h2>
                  {familyChatMessages.length > 0 && (
                    <button
                      type="button"
                      onClick={clearFamilyChatHistory}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-[#E64560] hover:underline cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      Clear History
                    </button>
                  )}
                </div>
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1 rounded-2xl bg-[#FAF7FC] border border-[#EFE4EE] p-3">
                  {familyChatMessages.length === 0 ? (
                    <p className="text-[11px] text-[#8A7B99] text-center py-2">
                      No saved chat history.
                    </p>
                  ) : (
                    familyChatMessages.map((msg) => {
                      const isParent = msg.sender === 'parent';
                      return (
                        <div key={msg.id} className={`flex ${isParent ? 'justify-end' : 'justify-start'}`}>
                          <div
                            className={`max-w-[85%] rounded-2xl px-3 py-2 text-xs space-y-0.5 ${
                              isParent
                                ? 'bg-[#2D8A64] text-white'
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
                                  isParent ? 'text-white' : 'text-[#8A7B99]'
                                }`}
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                            {msg.vehiclePlate && (
                              <p className={`inline-block px-2 py-0.5 rounded font-mono text-[10px] font-bold ${isParent ? 'bg-white/20 text-white' : 'bg-[#F5EFFF] text-[#5B41A8]'}`}>
                                Plate: {msg.vehiclePlate}
                              </p>
                            )}
                            {msg.imageDataUrl && (
                              <img src={msg.imageDataUrl} alt="Travel photo from user" className="w-full max-w-[220px] max-h-40 object-cover rounded-xl border border-white/20" />
                            )}
                            {msg.audioDataUrl && (
                              <audio controls src={msg.audioDataUrl} className="h-8 w-full max-w-[220px]" />
                            )}
                            <p className={`text-[10px] ${isParent ? 'text-white/80' : 'text-[#8A7B99]'}`}>
                              {msg.senderName} · {new Date(msg.createdAtIso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              {isParent ? (msg.readByRecipient ? ' · Read' : ' · Sent') : ''}
                            </p>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {['Stay safe, I am watching', 'Call me when you reach'].map((quick) => (
                    <button
                      key={quick}
                      type="button"
                      onClick={() => sendFamilyChatMessage('parent', quick)}
                      className="px-2.5 py-1 rounded-full bg-[#E4F5EA] text-[#1E5C41] text-[10px] font-bold cursor-pointer"
                    >
                      {quick}
                    </button>
                  ))}
                </div>
                <form
                  className="flex gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!guardianChatDraft.trim()) return;
                    sendFamilyChatMessage('parent', guardianChatDraft);
                    setGuardianChatDraft('');
                  }}
                >
                  <input
                    type="text"
                    value={guardianChatDraft}
                    onChange={(e) => setGuardianChatDraft(e.target.value)}
                    placeholder="Reply to user..."
                    className="flex-1 min-w-0 pastel-input px-3 py-2 text-xs"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1 px-4 py-2 rounded-full bg-gradient-to-r from-[#4CC292] to-[#2D8A64] text-white text-xs font-display font-semibold cursor-pointer shrink-0"
                  >
                    <Send className="w-3 h-3" />
                    Send
                  </button>
                </form>
              </div>

              <div className="pastel-card p-5 space-y-3">
                <h2 className="font-display text-sm font-semibold text-[#493B59]">Link Another Member</h2>
                <form onSubmit={handleLinkSubmit} className="flex gap-2">
                  <input type="text" required value={codeInput} onChange={(e) => setCodeInput(e.target.value.toUpperCase())} placeholder="SC-XXXXXX" className="flex-1 min-w-0 pastel-input px-3 py-2 text-xs font-mono uppercase" />
                  <button type="submit" className="px-4 py-2 rounded-full bg-gradient-to-r from-[#4CC292] to-[#2D8A64] text-white text-xs font-display font-semibold cursor-pointer shrink-0">
                    Link
                  </button>
                </form>
                {linkFeedback && (
                  <p className={`text-[11px] font-bold ${linkFeedback.ok ? 'text-[#287D58]' : 'text-[#9E6A1A]'}`}>{linkFeedback.message}</p>
                )}
                <button type="button" onClick={() => revokeGuardianLink(selected.id)} className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#E64560] hover:underline pt-1 cursor-pointer">
                  <Trash2 className="w-3.5 h-3.5" />
                  Unlink {selected.wardDisplayName}
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export const GuardianAccessManager: React.FC = () => {
  const {
    wardGuardianLinks,
    createGuardianInvite,
    updateGuardianLinkConsent,
    revokeGuardianLink,
    syncStatusToGuardians,
    setScreen,
    showToast,
  } = useApp();
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const visibleLinks = wardGuardianLinks.filter((l) => l.status !== 'revoked');

  const copyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedId(code);
      showToast(`Pairing code ${code} copied.`, 'success');
      window.setTimeout(() => setCopiedId(null), 2000);
    } catch {
      showToast('Copy failed. Please copy the code manually.', 'warn');
    }
  };

  return (
    <div className="pastel-card p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h2 className="font-display text-base font-semibold inline-flex items-center gap-2 text-[#493B59]">
            <PastelIconOrb tone="mint" size="sm">
              <UserCheck className="w-4 h-4" />
            </PastelIconOrb>
            Parent / Guardian Access & Pairing
          </h2>
          <p className="text-xs text-[#6E5F7E] max-w-xl">
            Generate a pairing code to let a trusted parent or guardian monitor only the items you turn on below.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={syncStatusToGuardians} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white border border-[#EFE4EE] text-xs font-bold text-[#493B59] cursor-pointer">
            <RefreshCw className="w-3.5 h-3.5" />
            Sync Now
          </button>
          <button type="button" onClick={() => createGuardianInvite()} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gradient-to-r from-[#4CC292] to-[#2D8A64] text-white text-xs font-display font-semibold cursor-pointer">
            <KeyRound className="w-3.5 h-3.5" />
            Generate Code
          </button>
        </div>
      </div>

      {visibleLinks.length === 0 ? (
        <p className="text-xs text-[#6E5F7E]">No active or pending guardian links yet.</p>
      ) : (
        <div className="space-y-3">
          {visibleLinks.map((link) => (
            <div key={link.id} className="rounded-3xl border border-[#EFE4EE] bg-[#FFF8FC]/70 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-bold tracking-wider text-[#287D58]">{link.inviteCode}</span>
                    <button type="button" onClick={() => copyCode(link.inviteCode)} className="inline-flex items-center gap-1 text-[11px] font-bold text-[#6F53C4] hover:underline cursor-pointer">
                      {copiedId === link.inviteCode ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      {copiedId === link.inviteCode ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                  <p className="text-xs text-[#6E5F7E]">
                    {link.status === 'active'
                      ? `Linked to ${link.guardianName || link.guardianEmail || 'Guardian'}`
                      : 'Pending — share this code with your parent/guardian'}
                  </p>
                </div>

                <div className="flex items-center gap-3 text-xs">
                  <span className={`font-bold ${link.status === 'active' ? 'text-[#287D58]' : 'text-[#9E6A1A]'}`}>
                    {link.status === 'active' ? 'Active' : 'Pending'}
                  </span>
                  <button type="button" onClick={() => revokeGuardianLink(link.id)} className="font-bold text-[#E64560] hover:underline cursor-pointer">
                    Revoke
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-4 pt-2 border-t border-[#EFE4EE] text-xs font-semibold text-[#493B59]">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={link.shareLocation} onChange={(e) => updateGuardianLinkConsent(link.id, { shareLocation: e.target.checked })} className="accent-[#2D8A64]" />
                  <span>Live Location</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={link.sharePhoneStatus} onChange={(e) => updateGuardianLinkConsent(link.id, { sharePhoneStatus: e.target.checked })} className="accent-[#2D8A64]" />
                  <span>Battery & Phone Status</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={link.shareAlerts} onChange={(e) => updateGuardianLinkConsent(link.id, { shareAlerts: e.target.checked })} className="accent-[#2D8A64]" />
                  <span>SOS & Check-In Alerts</span>
                </label>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="pt-2 border-t border-[#F3E8F1] flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="inline-flex items-center gap-1.5 text-[#8A7B99]">
          <Eye className="w-3.5 h-3.5" />
          Private evidence & notes are never visible to guardians.
        </span>
        <button type="button" onClick={() => setScreen('guardian_dashboard')} className="text-[#287D58] font-bold hover:underline cursor-pointer">
          Preview Guardian View
        </button>
      </div>
    </div>
  );
};
