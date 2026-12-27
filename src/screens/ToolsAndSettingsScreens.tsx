import React, { useState } from 'react';
import {
  AlertTriangle,
  Battery,
  BatteryCharging,
  Check,
  Copy,
  ExternalLink,
  Lock,
  MapPin,
  MessageSquarePlus,
  Mic,
  MicOff,
  PhoneCall,
  QrCode,
  RefreshCw,
  Send,
  Share2,
  Shield,
  Star,
  Trash2,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { sendPasswordResetEmail, updateProfile as updateFirebaseAuthProfile } from 'firebase/auth';
import { auth } from '../firebase.js';
import { useApp } from '../context/AppContext';
import { triggerHaptic } from '../lib/haptics';
import { EmergencyQrModal, EmergencyQrScanView } from '../components/EmergencyQrModal';
import { MEDIA_ASSETS } from '../data/demoData';
import { PastelIconOrb } from '../components/PastelDecor';
import { GuardianAccessManager } from './GuardianScreens';
import type { EvidenceRecordItem, SafetyReportItem } from '../types/app';

export const IncidentReportScreen: React.FC = () => {
  const { submitSafetyReport, location, setScreen } = useApp();
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<SafetyReportItem['category']>('poor_lighting');
  const [severity, setSeverity] = useState<SafetyReportItem['severity']>('medium');
  const [locationLabel, setLocationLabel] = useState('South Crossing Footpath');
  const [description, setDescription] = useState('');
  const [anonymous, setAnonymous] = useState(true);

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-[#493B59]">Report Unsafe Location &amp; Harassment</h1>
        <p className="text-sm text-[#6E5F7E] mt-1">
          Reports enter admin moderation before affecting SafeRoute estimates, or file an anonymous official cybercrime/harassment complaint below.
        </p>
      </div>

      {/* Harassment & Cybercrime Official Complaint Portal */}
      <section className="rounded-[28px] border-2 border-[#F5B7AC] bg-gradient-to-r from-[#FFF4F2] via-[#FFF9FC] to-[#F3EEFF] overflow-hidden shadow-sm grid grid-cols-1 sm:grid-cols-12 items-stretch">
        <div className="sm:col-span-5 relative min-h-[160px] bg-[#FFE3DC]">
          <img
            src={MEDIA_ASSETS.voiceGuardConcept}
            alt="Harassment, stalking, and cybercrime support illustration"
            className="w-full h-full object-cover"
          />
          <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-[#C83752] text-white text-[10px] font-bold uppercase tracking-wide shadow">
            Harassment &amp; Abuse Help
          </span>
        </div>
        <div className="sm:col-span-7 p-5 space-y-3 flex flex-col justify-between">
          <div className="space-y-1.5">
            <h2 className="font-display text-lg font-bold text-[#493B59]">
              File Anonymous Harassment / Cybercrime Complaint
            </h2>
            <p className="text-xs text-[#6E5F7E] leading-relaxed">
              Facing online harassment, stalking, blackmail, morphing, or cyberbullying? Report directly and anonymously on the official Government of India Cybercrime Portal.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href="https://cybercrime.gov.in/crimereportanonymously"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full pastel-btn-sos text-xs font-display font-bold"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Open Cybercrime Complaint Portal
            </a>
          </div>
        </div>
      </section>

      <form
        className="pastel-card p-6 sm:p-7 space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          await submitSafetyReport({
            title: title.trim(),
            category,
            severity,
            locationLabel: locationLabel.trim(),
            description: description.trim(),
            lat: location.lat,
            lng: location.lng,
            anonymous,
          });
          setTitle('');
          setDescription('');
          setScreen('community');
        }}
      >
        <label className="block text-xs font-bold text-[#6E5F7E]">
          Short summary title
          <input
            required
            minLength={3}
            maxLength={120}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Streetlights out along service lane"
            className="mt-1.5 w-full pastel-input px-4 py-2.5 text-sm"
          />
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="block text-xs font-bold text-[#6E5F7E]">
            Category
            <select value={category} onChange={(e) => setCategory(e.target.value as SafetyReportItem['category'])} className="mt-1.5 w-full pastel-input px-3.5 py-2.5 text-sm">
              <option value="poor_lighting">Poor Lighting</option>
              <option value="isolated_area">Isolated Area</option>
              <option value="harassment">Harassment</option>
              <option value="suspicious_activity">Suspicious Activity</option>
              <option value="unsafe_transit">Unsafe Transit Stop</option>
              <option value="infrastructure">Infrastructure Damage</option>
            </select>
          </label>
          <label className="block text-xs font-bold text-[#6E5F7E]">
            Severity
            <select value={severity} onChange={(e) => setSeverity(e.target.value as SafetyReportItem['severity'])} className="mt-1.5 w-full pastel-input px-3.5 py-2.5 text-sm">
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </label>
        </div>
        <label className="block text-xs font-bold text-[#6E5F7E]">
          Location / landmark
          <input required minLength={2} maxLength={160} value={locationLabel} onChange={(e) => setLocationLabel(e.target.value)} className="mt-1.5 w-full pastel-input px-4 py-2.5 text-sm" />
        </label>
        <label className="block text-xs font-bold text-[#6E5F7E]">
          Details
          <textarea
            required
            minLength={5}
            maxLength={800}
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe time of day, visibility, and what others should watch for."
            className="mt-1.5 w-full pastel-input px-4 py-2.5 text-sm"
          />
        </label>
        <label className="flex items-center gap-2 text-xs text-[#6E5F7E] cursor-pointer">
          <input type="checkbox" checked={anonymous} onChange={(e) => setAnonymous(e.target.checked)} className="accent-[#6F53C4]" />
          Submit anonymously (hide my name from community feed)
        </label>
        <button type="submit" className="px-7 py-3 rounded-full pastel-btn-primary text-sm font-display font-semibold cursor-pointer">
          Submit Report for Review
        </button>
      </form>
    </div>
  );
};

export const EvidenceLockerScreen: React.FC = () => {
  const { evidence, addEvidenceRecord, toggleEvidenceShare, deleteEvidenceRecord, location } = useApp();
  const [label, setLabel] = useState('');
  const [mediaType, setMediaType] = useState<EvidenceRecordItem['mediaType']>('audio');

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-[#493B59]">Evidence Locker</h1>
        <p className="text-sm text-[#6E5F7E] mt-1">
          Stores user-authorized evidence metadata (timestamp, coordinates, hash preview, and sharing controls). Raw media stays on-device by default.
        </p>
      </div>

      <form
        className="pastel-card p-6 grid grid-cols-1 sm:grid-cols-3 gap-3"
        onSubmit={async (e) => {
          e.preventDefault();
          await addEvidenceRecord({
            label: label.trim() || 'Safety Record',
            mediaType,
            durationSeconds: mediaType === 'audio' ? 24 : 0,
            storageLocation: 'device_local_only',
            lat: location.lat,
            lng: location.lng,
            sharedWithContacts: false,
          });
          setLabel('');
        }}
      >
        <input required value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Record label (e.g., Bus Stop Audio)" className="pastel-input px-3.5 py-2.5 text-xs" />
        <select value={mediaType} onChange={(e) => setMediaType(e.target.value as EvidenceRecordItem['mediaType'])} className="pastel-input px-3.5 py-2.5 text-xs">
          <option value="audio">Audio Clip (Local Metadata)</option>
          <option value="video">Video Clip (Local Metadata)</option>
          <option value="photo">Photo (Local Metadata)</option>
          <option value="note">Incident Note</option>
        </select>
        <button type="submit" className="rounded-full pastel-btn-primary text-xs font-display font-semibold py-2.5 px-4 cursor-pointer">
          Log Evidence Entry
        </button>
      </form>

      <div className="pastel-card divide-y divide-[#F3E8F1]">
        {evidence.map((item) => (
          <div key={item.id} className="p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <PastelIconOrb tone="lavender" size="sm">
                <Lock className="w-4 h-4" />
              </PastelIconOrb>
              <div className="space-y-1">
                <p className="font-display text-sm font-semibold text-[#493B59]">{item.label}</p>
                <p className="text-xs text-[#8A7B99] font-mono tabular-nums">
                  {item.mediaType} · {item.storageLocation.replace(/_/g, ' ')} · SHA {item.sha256Preview} · {item.lat.toFixed(4)}, {item.lng.toFixed(4)}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => toggleEvidenceShare(item.id)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold border cursor-pointer ${
                  item.sharedWithContacts
                    ? 'border-[#BFE8CE] text-[#1E5C41] bg-[#E4F5EA]'
                    : 'border-[#EFE4EE] text-[#6E5F7E] bg-white'
                }`}
              >
                <Share2 className="w-3.5 h-3.5" />
                {item.sharedWithContacts ? 'Shared with Contacts' : 'Private'}
              </button>
              <button
                type="button"
                onClick={() => deleteEvidenceRecord(item.id)}
                className="p-2 rounded-full text-[#8A7B99] hover:text-[#E64560] hover:bg-[#FFDFDA] cursor-pointer"
                aria-label="Delete evidence entry"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

interface ChatMsg {
  role: 'user' | 'assistant';
  text: string;
}

export const AiAssistantScreen: React.FC = () => {
  const { location, operationalMode, activeJourney, voiceGuard, batteryPercent, language, showToast } = useApp();
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      role: 'assistant',
      text: 'Hello, I am the SafeCircle AI Safety Assistant. Ask me for calm step-by-step guidance, late-night commute planning tips, how to use VoiceGuard or Offline Mode, or de-escalation advice. In immediate danger, always call 112 / 911 first.',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const [autoSpeakReplies, setAutoSpeakReplies] = useState(true);
  const recognitionRef = React.useRef<{ stop: () => void } | null>(null);

  const speakBotReply = (text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = language === 'hi' ? 'hi-IN' : 'en-IN';
    u.rate = 1.0;
    window.speechSynthesis.speak(u);
  };

  const stopBotSpeech = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  };

  React.useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      stopBotSpeech();
    };
  }, []);

  const sendMessage = async (textOverride?: string) => {
    const query = (textOverride ?? input).trim();
    if (!query || loading) return;
    setError(null);
    const nextHistory: ChatMsg[] = [...messages, { role: 'user', text: query }];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);
    try {
      const res = await fetch('/api/ai/safety-assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: query,
          context: {
            locationLabel: `${location.source} (${location.lat.toFixed(4)}, ${location.lng.toFixed(4)})`,
            networkMode: operationalMode,
            activeJourney: Boolean(activeJourney),
            voiceGuardActive: voiceGuard.active,
            batteryPercent,
          },
          history: nextHistory.slice(-8),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Could not reach AI Safety Assistant.');
      }
      setMessages((prev) => [...prev, { role: 'assistant', text: data.reply }]);
      if (autoSpeakReplies) {
        speakBotReply(data.reply);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error calling AI assistant.');
    } finally {
      setLoading(false);
    }
  };

  const quickPrompts = [
    'How should I prepare for a late evening walk home?',
    'What works in SafeCircle if I lose internet and cellular service?',
    'Someone seems to be following me near a bus stop. What should I do?',
  ];

  const toggleVoiceInput = () => {
    if (listening && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      setListening(false);
      return;
    }
    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onerror: (() => void) | null;
        onend: (() => void) | null;
        start: () => void;
        stop: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onerror: (() => void) | null;
        onend: (() => void) | null;
        start: () => void;
        stop: () => void;
      };
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      showToast('Voice input is not supported in this browser.', 'warn');
      return;
    }
    const rec = new SpeechRec();
    rec.lang = language === 'hi' ? 'hi-IN' : 'en-IN';
    rec.interimResults = false;
    rec.onresult = (ev) => {
      const transcript = ev.results[0]?.[0]?.transcript?.trim();
      setListening(false);
      if (transcript) {
        sendMessage(transcript);
      }
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  };

  return (
    <div className="max-w-4xl space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold text-[#6F53C4]">Calm Safety Companion</p>
          <h1 className="font-display text-3xl font-bold text-[#493B59] mt-0.5">AI Safety Assistant</h1>
          <p className="text-sm text-[#6E5F7E] mt-1">
            Powered by server-side Gemini AI for calm emergency guidance and app help. Never claims alerts were sent on your behalf.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setAutoSpeakReplies((v) => {
              if (v) stopBotSpeech();
              return !v;
            });
          }}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full border text-xs font-bold cursor-pointer ${
            autoSpeakReplies
              ? 'bg-[#6F53C4] border-[#6F53C4] text-white'
              : 'bg-white border-[#EFE4EE] text-[#493B59]'
          }`}
        >
          {autoSpeakReplies ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          {autoSpeakReplies ? 'Voice Replies: ON' : 'Voice Replies: OFF'}
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {quickPrompts.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => sendMessage(p)}
            className="text-left text-xs font-semibold rounded-full border border-[#E6D9F6] bg-white px-4 py-2 text-[#493B59] hover:bg-[#F1E9FF] transition-colors cursor-pointer"
          >
            {p}
          </button>
        ))}
      </div>

      <div className="pastel-card flex flex-col min-h-[420px] overflow-hidden">
        <div className="flex-1 p-5 space-y-4 overflow-y-auto max-h-[480px] bg-gradient-to-b from-[#FFFBF8] via-[#FFF6FA]/70 to-[#F3EEFF]/60">
          {messages.map((m, idx) => (
            <div key={idx} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[85%] rounded-[22px] px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap shadow-sm space-y-1.5 ${
                  m.role === 'user'
                    ? 'bg-gradient-to-br from-[#C986D6] via-[#8B68E0] to-[#6D89E8] text-white'
                    : 'bg-white/95 text-[#493B59] border border-white'
                }`}
              >
                <p>{m.text}</p>
                {m.role === 'assistant' && (
                  <button
                    type="button"
                    onClick={() => speakBotReply(m.text)}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-[#6F53C4] hover:underline cursor-pointer"
                  >
                    <Volume2 className="w-3 h-3" />
                    Listen
                  </button>
                )}
              </div>
            </div>
          ))}
          {loading && <p className="text-xs font-semibold text-[#8A7B99]">Thinking gently...</p>}
          {error && (
            <div className="rounded-2xl border border-[#F5B7AC] bg-[#FFDFDA] p-3.5 text-xs font-semibold text-[#8A291F]">
              {error}
            </div>
          )}
        </div>

        <form
          className="border-t border-[#EFE4EE] bg-white p-3.5 flex items-center gap-2.5"
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
        >
          <button
            type="button"
            onClick={toggleVoiceInput}
            aria-label={listening ? 'Stop voice input' : 'Speak to AI Assistant'}
            className={`inline-flex items-center justify-center w-10 h-10 rounded-full border cursor-pointer shrink-0 transition-colors ${
              listening
                ? 'pastel-btn-sos border-transparent'
                : 'bg-[#FAF7FC] border-[#DFD2FA] text-[#5B41A8] hover:bg-[#F3EEFF]'
            }`}
          >
            {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={listening ? 'Listening… speak your question' : 'Ask for safety advice or tap mic to speak...'}
            className="flex-1 pastel-input rounded-full px-4 py-2.5 text-sm"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="inline-flex items-center gap-1.5 rounded-full pastel-btn-primary disabled:opacity-50 px-5 py-2.5 text-sm font-display font-semibold cursor-pointer"
          >
            <Send className="w-4 h-4" />
            Send
          </button>
        </form>
      </div>
    </div>
  );
};

export const EmergencyHistoryScreen: React.FC = () => {
  const { history } = useApp();
  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-[#493B59]">Emergency & Safety History</h1>
        <p className="text-sm text-[#6E5F7E] mt-1">
          Timeline of SOS alerts, VoiceGuard drills, completed journeys, incident reports, and delivery outcomes.
        </p>
      </div>
      <div className="pastel-card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#EFE4EE] bg-[#FAF6FF]/70 text-xs font-bold text-[#6E5F7E]">
            <tr>
              <th className="py-3.5 px-5">Event</th>
              <th className="py-3.5 px-4">Type</th>
              <th className="py-3.5 px-4">Delivery</th>
              <th className="py-3.5 px-4 text-right">Time</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F3E8F1]">
            {history.map((h) => (
              <tr key={h.id} className="hover:bg-[#FFF8FC]/80 transition-colors">
                <td className="py-3.5 px-5">
                  <p className="font-display font-semibold text-[#493B59]">{h.title}</p>
                  <p className="text-xs text-[#6E5F7E]">{h.locationSummary}</p>
                </td>
                <td className="py-3.5 px-4 text-xs font-semibold capitalize text-[#6E5F7E]">{h.eventType}</td>
                <td className="py-3.5 px-4 text-xs font-bold capitalize text-[#6F53C4]">
                  {h.deliveryStatus.replace(/_/g, ' ')}
                </td>
                <td className="py-3.5 px-4 text-xs text-[#8A7B99] text-right tabular-nums">
                  {new Date(h.createdAtIso).toLocaleString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const UserProfileScreen: React.FC = () => {
  const {
    profile,
    updateProfile,
    scheduleFakeCall,
    firebaseUser,
    signOutUser,
    shakeSos,
    setShakeSosEnabled,
    setScreen,
    contacts,
    hapticsEnabled,
    hapticsSupported,
    toggleHaptics,
    language,
    setLanguage,
    theme,
    toggleTheme,
    simpleMode,
    toggleSimpleMode,
    showToast,
  } = useApp();
  const [name, setName] = useState(profile.displayName);
  const [phone, setPhone] = useState(profile.phone);
  const [homeAddress, setHomeAddress] = useState(profile.homeAddress || '');
  const [safeWord, setSafeWord] = useState(profile.safeWord);
  const [bloodGroup, setBloodGroup] = useState(profile.bloodGroup);
  const [weightKg, setWeightKg] = useState(profile.weightKg || '');
  const [medicalNotes, setMedicalNotes] = useState(profile.medicalNotes);
  const [escalationMinutes, setEscalationMinutes] = useState(profile.escalationMinutes);
  const [customAvatar, setCustomAvatar] = useState<string>(() => {
    try {
      return localStorage.getItem('safecircle_custom_avatar_v1') || MEDIA_ASSETS.userAvatar;
    } catch {
      return MEDIA_ASSETS.userAvatar;
    }
  });
  const [fakeCaller, setFakeCaller] = useState('Mom');
  const [fakeDelay, setFakeDelay] = useState(5);
  const [qrOpen, setQrOpen] = useState(false);
  const [qrPreviewScan, setQrPreviewScan] = useState(false);

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        setCustomAvatar(reader.result);
        try {
          localStorage.setItem('safecircle_custom_avatar_v1', reader.result);
        } catch {
          // ignore storage quota
        }
        showToast('Profile photo updated.', 'success');
      }
    };
    reader.readAsDataURL(file);
  };

  const primaryContact = [...contacts].sort((a, b) => a.priority - b.priority)[0];
  const qrPayload = {
    name: name || profile.displayName,
    address: homeAddress || profile.homeAddress || 'Address not set',
    parentName: primaryContact ? `${primaryContact.name} (${primaryContact.relationship})` : 'Parent / Guardian',
    parentPhone: primaryContact?.phone || phone || '112',
    blood: bloodGroup || 'Not specified',
    weight: weightKg || profile.weightKg || 'Not specified',
    medical: medicalNotes || 'None listed',
  };

  if (qrPreviewScan) {
    return <EmergencyQrScanView payload={qrPayload} onExit={() => setQrPreviewScan(false)} />;
  }

  return (
    <div className="max-w-4xl space-y-6">
      <div className="rounded-[34px] border-2 border-white bg-gradient-to-r from-[#FFE5F1] via-[#FFF9F4] to-[#EFE8FF] shadow-[0_18px_40px_-16px_rgba(116,86,201,0.22)] p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="p-1 rounded-[26px] bg-gradient-to-br from-white via-[#FDE8F2] to-[#E1F7EB] shadow-md">
            <img
              src={customAvatar}
              alt={profile.displayName}
              referrerPolicy="no-referrer"
              className="w-20 h-20 rounded-[22px] object-cover"
            />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold text-[#493B59]">{profile.displayName}</h1>
            <p className="text-xs font-semibold text-[#6E5F7E] mt-0.5">
              {profile.email} · {profile.role} · {firebaseUser ? 'Firebase Authenticated' : 'Demo Profile'}
            </p>
            <div className="flex flex-wrap items-center gap-2 mt-2">
              <label className="px-3 py-1 rounded-full bg-white border border-[#EFE4EE] text-[11px] font-bold text-[#5B41A8] cursor-pointer hover:bg-[#F5EFFF]">
                Change Photo
                <input type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
              </label>
              {customAvatar !== MEDIA_ASSETS.userAvatar && (
                <button
                  type="button"
                  onClick={() => {
                    setCustomAvatar(MEDIA_ASSETS.userAvatar);
                    try {
                      localStorage.removeItem('safecircle_custom_avatar_v1');
                    } catch {
                      // ignore
                    }
                    showToast('Reset to default avatar.', 'info');
                  }}
                  className="text-[11px] font-bold text-[#6E5F7E] hover:underline cursor-pointer"
                >
                  Reset Photo
                </button>
              )}
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setQrOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white border border-[#D8C5FF] text-xs font-bold text-[#493B59] hover:bg-[#F5EFFF] cursor-pointer"
          >
            <QrCode className="w-3.5 h-3.5 text-[#6F53C4]" />
            Emergency ID QR
          </button>
          <button
            type="button"
            onClick={signOutUser}
            className="px-5 py-2 rounded-full bg-white border border-[#EFE4EE] text-xs font-bold text-[#493B59] hover:bg-[#FCE8F0] cursor-pointer"
          >
            Sign Out
          </button>
        </div>
      </div>

      <EmergencyQrModal
        open={qrOpen}
        onClose={() => setQrOpen(false)}
        payload={qrPayload}
        onPreviewScan={() => {
          setQrOpen(false);
          setQrPreviewScan(true);
        }}
      />

      <form
        className="pastel-card p-6 space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          await updateProfile({
            displayName: name,
            phone,
            homeAddress,
            safeWord,
            bloodGroup,
            weightKg,
            medicalNotes,
            escalationMinutes,
          });
          if (auth.currentUser && name.trim()) {
            await updateFirebaseAuthProfile(auth.currentUser, { displayName: name.trim() }).catch(() => undefined);
          }
        }}
      >
        <h2 className="font-display text-lg font-semibold text-[#493B59]">Emergency Profile & Preferences</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block text-xs font-bold text-[#6E5F7E]">
            Display Name
            <input value={name} onChange={(e) => setName(e.target.value)} className="mt-1.5 w-full pastel-input px-3.5 py-2.5 text-sm" />
          </label>
          <label className="block text-xs font-bold text-[#6E5F7E]">
            Phone
            <input value={phone} onChange={(e) => setPhone(e.target.value)} className="mt-1.5 w-full pastel-input px-3.5 py-2.5 text-sm" />
          </label>
          <label className="block text-xs font-bold text-[#6E5F7E]">
            Voice Command Safe Word
            <input value={safeWord} onChange={(e) => setSafeWord(e.target.value)} className="mt-1.5 w-full pastel-input px-3.5 py-2.5 text-sm" />
          </label>
          <label className="block text-xs font-bold text-[#6E5F7E]">
            Blood Group
            <input value={bloodGroup} onChange={(e) => setBloodGroup(e.target.value)} className="mt-1.5 w-full pastel-input px-3.5 py-2.5 text-sm" />
          </label>
          <label className="block text-xs font-bold text-[#6E5F7E]">
            Weight (for Emergency / Ambulance)
            <input
              value={weightKg}
              onChange={(e) => setWeightKg(e.target.value)}
              placeholder="e.g., 54 kg"
              className="mt-1.5 w-full pastel-input px-3.5 py-2.5 text-sm"
            />
          </label>
        </div>
        <label className="block text-xs font-bold text-[#6E5F7E]">
          Home / Emergency Address (for QR ID)
          <input
            value={homeAddress}
            onChange={(e) => setHomeAddress(e.target.value)}
            placeholder="Street, area, city"
            className="mt-1.5 w-full pastel-input px-3.5 py-2.5 text-sm"
          />
        </label>
        <label className="block text-xs font-bold text-[#6E5F7E]">
          Emergency Medical Notes
          <textarea rows={2} value={medicalNotes} onChange={(e) => setMedicalNotes(e.target.value)} className="mt-1.5 w-full pastel-input px-3.5 py-2.5 text-sm" />
        </label>
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#EFE4EE] bg-[#FAF6FF]/70 px-4 py-3">
          <label className="flex items-center gap-2.5 text-xs font-semibold text-[#493B59] cursor-pointer">
            <input
              type="checkbox"
              checked={shakeSos.enabled}
              onChange={(e) => setShakeSosEnabled(e.target.checked)}
              className="h-4 w-4 accent-[#6F53C4]"
            />
            <span>
              Enable Shake-to-SOS ({shakeSos.requiredShakes} {shakeSos.sensitivity} shakes ·{' '}
              {shakeSos.countdownSeconds === 0 ? 'instant' : `${shakeSos.countdownSeconds}s cancel`})
            </span>
          </label>
          <button
            type="button"
            onClick={() => setScreen('sos')}
            className="text-xs font-bold text-[#6F53C4] hover:underline cursor-pointer"
          >
            Calibrate &amp; Test
          </button>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#EFE4EE] bg-[#FAF6FF]/70 px-4 py-3">
          <label className="flex items-center gap-2.5 text-xs font-semibold text-[#493B59] cursor-pointer">
            <input
              type="checkbox"
              checked={hapticsEnabled}
              onChange={toggleHaptics}
              className="h-4 w-4 accent-[#6F53C4]"
            />
            <span>
              Enable Haptic Feedback (vibration on taps &amp; SOS alerts ·{' '}
              {hapticsSupported ? 'Supported on this device' : 'Desktop/browser fallback'})
            </span>
          </label>
          <button
            type="button"
            onClick={() => {
              const ok = triggerHaptic('sos', true);
              showToast(
                ok ? 'Triggered test SOS haptic vibration.' : 'Vibration API not supported in this browser.',
                ok ? 'success' : 'info',
              );
            }}
            className="text-xs font-bold text-[#6F53C4] hover:underline cursor-pointer"
          >
            Test Haptic
          </button>
        </div>
        <button type="submit" className="px-6 py-2.5 rounded-full pastel-btn-primary text-xs font-display font-semibold cursor-pointer">
          Save Changes
        </button>
      </form>

      <div className="pastel-card p-6 space-y-3">
        <h2 className="font-display text-base font-semibold text-[#493B59] flex items-center gap-2.5">
          <PastelIconOrb tone="blue" size="sm">
            <PhoneCall className="w-4 h-4" />
          </PastelIconOrb>
          Schedule Fake Incoming Call
        </h2>
        <div className="flex flex-wrap gap-2">
          {['Mom', 'Dad', 'Campus Security'].map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setFakeCaller(preset)}
              className={`px-3 py-1 rounded-full text-[11px] font-bold border cursor-pointer ${
                fakeCaller === preset
                  ? 'bg-[#F1E9FF] border-[#CDB7FA] text-[#5B41A8]'
                  : 'bg-white border-[#EFE4EE] text-[#6E5F7E]'
              }`}
            >
              {preset}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-3 items-center">
          <input value={fakeCaller} onChange={(e) => setFakeCaller(e.target.value)} placeholder="Caller name" className="pastel-input px-3.5 py-2 text-xs" />
          <input type="number" min={0} max={120} value={fakeDelay} onChange={(e) => setFakeDelay(Number(e.target.value))} className="w-24 pastel-input px-3.5 py-2 text-xs tabular-nums" />
          <span className="text-xs font-semibold text-[#6E5F7E]">sec delay</span>
          <button
            type="button"
            onClick={() => scheduleFakeCall(fakeCaller || 'Mom', 'Mobile · Safe Exit', fakeDelay)}
            className="px-5 py-2 rounded-full pastel-btn-primary text-xs font-display font-semibold cursor-pointer"
          >
            Schedule Fake Call
          </button>
          <button
            type="button"
            onClick={() => scheduleFakeCall(fakeCaller || 'Mom', 'Mobile · Safe Exit', 0)}
            className="px-4 py-2 rounded-full bg-white border border-[#EFE4EE] text-xs font-bold text-[#493B59] hover:bg-[#FAF7FC] cursor-pointer"
          >
            Call Now (0s)
          </button>
        </div>
      </div>

      {/* Account & App Customization */}
      <div className="pastel-card p-6 space-y-4">
        <h2 className="font-display text-base font-semibold text-[#493B59]">
          Account &amp; App Customization
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="rounded-2xl bg-[#FAF7FC] border border-[#EFE4EE] p-4 flex items-center justify-between gap-2">
            <div>
              <p className="font-bold text-[#493B59]">App Language</p>
              <p className="text-[#6E5F7E]">English / हिंदी</p>
            </div>
            <div className="inline-flex rounded-full bg-white border border-[#EFE4EE] p-0.5 font-bold">
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`px-3 py-1 rounded-full cursor-pointer ${language === 'en' ? 'bg-[#6F53C4] text-white' : 'text-[#6E5F7E]'}`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLanguage('hi')}
                className={`px-3 py-1 rounded-full cursor-pointer ${language === 'hi' ? 'bg-[#6F53C4] text-white' : 'text-[#6E5F7E]'}`}
              >
                हिं
              </button>
            </div>
          </div>

          <div className="rounded-2xl bg-[#FAF7FC] border border-[#EFE4EE] p-4 flex items-center justify-between gap-2">
            <div>
              <p className="font-bold text-[#493B59]">Appearance</p>
              <p className="text-[#6E5F7E]">Current: {theme === 'dark' ? 'Dark Mode' : 'Light Mode'}</p>
            </div>
            <button
              type="button"
              onClick={toggleTheme}
              className="px-4 py-1.5 rounded-full bg-white border border-[#EFE4EE] font-bold text-[#493B59] cursor-pointer"
            >
              Switch to {theme === 'dark' ? 'Light' : 'Dark'}
            </button>
          </div>

          <div className="rounded-2xl bg-[#FAF7FC] border border-[#EFE4EE] p-4 flex items-center justify-between gap-2">
            <div>
              <p className="font-bold text-[#493B59]">Simple Mode (Minimal View)</p>
              <p className="text-[#6E5F7E]">Large buttons for older women</p>
            </div>
            <input
              type="checkbox"
              checked={simpleMode}
              onChange={toggleSimpleMode}
              className="h-4 w-4 accent-[#6F53C4] cursor-pointer"
            />
          </div>

          <div className="rounded-2xl bg-[#FAF7FC] border border-[#EFE4EE] p-4 flex items-center justify-between gap-2">
            <div>
              <p className="font-bold text-[#493B59]">Check-In Escalation (min)</p>
              <p className="text-[#6E5F7E]">Missed check-in timeout</p>
            </div>
            <select
              value={escalationMinutes}
              onChange={(e) => {
                const mins = Number(e.target.value);
                setEscalationMinutes(mins);
                updateProfile({ escalationMinutes: mins });
              }}
              className="pastel-input px-3 py-1.5 font-bold"
            >
              {[5, 10, 15, 30].map((m) => (
                <option key={m} value={m}>{m} min</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Account Security & Password Management */}
      <div className="pastel-card p-6 space-y-3">
        <h2 className="font-display text-base font-semibold text-[#493B59]">
          Account Security &amp; Session
        </h2>
        <p className="text-xs text-[#6E5F7E]">
          Account ID: <span className="font-mono">{firebaseUser?.uid || profile.uid}</span> · Email:{' '}
          <span className="font-semibold">{firebaseUser?.email || profile.email}</span>
        </p>
        <div className="flex flex-wrap gap-2.5">
          {firebaseUser?.email && (
            <button
              type="button"
              onClick={async () => {
                try {
                  await sendPasswordResetEmail(auth, firebaseUser.email!);
                  showToast(`Password reset email sent to ${firebaseUser.email}.`, 'success');
                } catch {
                  showToast('Password reset is only available for Email/Password accounts.', 'info');
                }
              }}
              className="px-4 py-2 rounded-full bg-white border border-[#EFE4EE] text-xs font-bold text-[#5B41A8] hover:bg-[#F5EFFF] cursor-pointer"
            >
              Send Password Reset Email
            </button>
          )}
          <button
            type="button"
            onClick={() => setScreen('privacy')}
            className="px-4 py-2 rounded-full bg-white border border-[#EFE4EE] text-xs font-bold text-[#493B59] hover:bg-[#FAF7FC] cursor-pointer"
          >
            Privacy &amp; Permissions
          </button>
        </div>
      </div>
    </div>
  );
};

export const PrivacySettingsScreen: React.FC = () => {
  const {
    profile,
    updateProfile,
    simpleMode,
    toggleSimpleMode,
    appFeedback,
    submitAppFeedback,
    removeAppFeedback,
    firebaseUser,
  } = useApp();
  const [fbKind, setFbKind] = useState<'feedback' | 'complaint'>('feedback');
  const [fbCategory, setFbCategory] = useState<'safety_feature' | 'bug' | 'ui_ux' | 'performance' | 'other'>('safety_feature');
  const [fbRating, setFbRating] = useState(5);
  const [fbSubject, setFbSubject] = useState('');
  const [fbMessage, setFbMessage] = useState('');
  const [fbFilter, setFbFilter] = useState<'all' | 'complaint' | 'feedback'>('all');

  const toggles: { key: keyof typeof profile; title: string; desc: string }[] = [
    { key: 'locationConsentGranted', title: 'Foreground GPS Location Consent', desc: 'Required for SafeRoute scoring, SafeSpot distances, and active SOS coordinates.' },
    { key: 'backgroundLocationConsent', title: 'Background Location Consent', desc: 'Used only during active SafeCircle journeys on supported native Android builds.' },
    { key: 'micConsentGranted', title: 'On-Device Microphone Consent (VoiceGuard)', desc: 'Audio stays on device in memory by default. Never continuously uploaded.' },
    { key: 'nearbyAlertOptIn', title: 'Receive Anonymized 1 km Nearby Alerts', desc: 'Opt in to receive community distress notices within 1 km without seeing victim identity.' },
    { key: 'shareExactLocationOnlyWithContacts', title: 'Mask Exact Location from Public Network', desc: 'Unverified users see only approximate distance; exact GPS goes only to trusted contacts.' },
  ];

  const currentUid = firebaseUser?.uid || profile.uid;
  const visibleFeedback = appFeedback.filter((item) => fbFilter === 'all' || item.kind === fbFilter);
  const categoryLabels: Record<string, string> = {
    safety_feature: 'Safety Feature',
    bug: 'Bug / Issue',
    ui_ux: 'UI / Usability',
    performance: 'Performance / Offline',
    other: 'Other',
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-[#493B59]">Privacy & Permission Controls</h1>
        <p className="text-sm text-[#6E5F7E] mt-1">
          Explicit, revocable consent controls for location, microphone, and community safety visibility.
        </p>
      </div>
      <div className="pastel-card divide-y divide-[#F3E8F1]">
        <label className="p-5 flex items-start justify-between gap-4 cursor-pointer bg-[#FAF7FC]/70 rounded-t-[1.85rem]">
          <div>
            <p className="font-display text-sm font-semibold text-[#493B59]">Simple Mode (For Older Women · Minimal View)</p>
            <p className="text-xs text-[#6E5F7E] mt-1">
              Simplifies the home screen to large, easy-to-read SOS, Call Family, Hospital, and Police buttons with minimal clutter.
            </p>
          </div>
          <input
            type="checkbox"
            checked={simpleMode}
            onChange={toggleSimpleMode}
            className="mt-1 h-5 w-5 accent-[#6F53C4] shrink-0"
          />
        </label>
        {toggles.map((t) => (
          <label key={t.key} className="p-5 flex items-start justify-between gap-4 cursor-pointer">
            <div>
              <p className="font-display text-sm font-semibold text-[#493B59]">{t.title}</p>
              <p className="text-xs text-[#6E5F7E] mt-1">{t.desc}</p>
            </div>
            <input
              type="checkbox"
              checked={Boolean(profile[t.key])}
              onChange={(e) => updateProfile({ [t.key]: e.target.checked })}
              className="mt-1 h-4 w-4 accent-[#6F53C4] shrink-0"
            />
          </label>
        ))}
      </div>

      {/* User Feedback & App Complaints (Visible to All) */}
      <section className="pastel-card p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#493B59] flex items-center gap-2">
              <MessageSquarePlus className="w-5 h-5 text-[#6F53C4]" />
              User Feedback &amp; App Complaints
            </h2>
            <p className="text-xs text-[#6E5F7E] mt-0.5">
              Share app feedback or report an app complaint. All posts are visible to every SafeCircle user for transparency.
            </p>
          </div>
          <span className="px-3 py-1 rounded-full bg-[#F5EFFF] border border-[#DFD2FF] text-[11px] font-bold text-[#5B41A8]">
            Public · Visible to All ({appFeedback.length})
          </span>
        </div>

        <form
          className="rounded-3xl bg-[#FAF7FC] border border-[#EFE4EE] p-4 space-y-3"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!fbSubject.trim() || !fbMessage.trim()) return;
            await submitAppFeedback({
              kind: fbKind,
              category: fbCategory,
              rating: fbRating,
              subject: fbSubject.trim(),
              message: fbMessage.trim(),
            });
            setFbSubject('');
            setFbMessage('');
            setFbRating(5);
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-full bg-white border border-[#EFE4EE] p-1 gap-1">
              <button
                type="button"
                onClick={() => setFbKind('feedback')}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer transition ${
                  fbKind === 'feedback'
                    ? 'bg-[#6F53C4] text-white'
                    : 'text-[#6E5F7E] hover:text-[#493B59]'
                }`}
              >
                General Feedback
              </button>
              <button
                type="button"
                onClick={() => setFbKind('complaint')}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer transition ${
                  fbKind === 'complaint'
                    ? 'bg-[#E64560] text-white'
                    : 'text-[#6E5F7E] hover:text-[#493B59]'
                }`}
              >
                App Complaint
              </button>
            </div>

            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setFbRating(star)}
                  aria-label={`Rate app ${star} stars`}
                  className="p-1 cursor-pointer"
                >
                  <Star
                    className={`w-4 h-4 ${
                      star <= fbRating ? 'text-[#E59819] fill-[#E59819]' : 'text-[#D3C7DD]'
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <select
              value={fbCategory}
              onChange={(e) =>
                setFbCategory(e.target.value as 'safety_feature' | 'bug' | 'ui_ux' | 'performance' | 'other')
              }
              className="pastel-input px-3 py-2 text-xs"
            >
              <option value="safety_feature">Safety Feature</option>
              <option value="bug">Bug / Crash</option>
              <option value="ui_ux">UI / Usability</option>
              <option value="performance">Performance / Offline</option>
              <option value="other">Other</option>
            </select>
            <input
              required
              minLength={2}
              value={fbSubject}
              onChange={(e) => setFbSubject(e.target.value)}
              placeholder={fbKind === 'complaint' ? 'Complaint title (e.g. SOS button lag)...' : 'Feedback title...'}
              className="sm:col-span-2 pastel-input px-3.5 py-2 text-xs"
            />
          </div>

          <textarea
            required
            minLength={5}
            rows={3}
            value={fbMessage}
            onChange={(e) => setFbMessage(e.target.value)}
            placeholder={
              fbKind === 'complaint'
                ? 'Describe the app issue or complaint so all users and team can see it...'
                : 'Share what works well or what we should improve...'
            }
            className="w-full pastel-input px-3.5 py-2 text-xs resize-none"
          />

          <button
            type="submit"
            className={`w-full py-2.5 rounded-full text-xs font-display font-semibold cursor-pointer ${
              fbKind === 'complaint' ? 'pastel-btn-sos' : 'pastel-btn-primary'
            }`}
          >
            {fbKind === 'complaint' ? 'Post App Complaint (Visible to All)' : 'Submit Feedback (Visible to All)'}
          </button>
        </form>

        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-sm font-semibold text-[#493B59]">
              Public Feedback &amp; Complaints Feed
            </h3>
            <div className="flex gap-1.5 text-[11px] font-bold">
              {(['all', 'complaint', 'feedback'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFbFilter(f)}
                  className={`px-3 py-1 rounded-full border cursor-pointer ${
                    fbFilter === f
                      ? 'bg-[#6F53C4] text-white border-[#6F53C4]'
                      : 'bg-white text-[#6E5F7E] border-[#EFE4EE]'
                  }`}
                >
                  {f === 'all' ? 'All' : f === 'complaint' ? 'Complaints' : 'Feedback'}
                </button>
              ))}
            </div>
          </div>

          {visibleFeedback.length === 0 ? (
            <p className="text-xs text-[#6E5F7E] py-3">
              No public feedback or app complaints posted yet. Be the first to share!
            </p>
          ) : (
            <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
              {visibleFeedback.map((item) => (
                <div key={item.id} className="rounded-2xl border border-[#EFE4EE] bg-white p-4 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          item.kind === 'complaint'
                            ? 'bg-[#FFDFDA] text-[#9C3325]'
                            : 'bg-[#E4F5EA] text-[#1E5C41]'
                        }`}
                      >
                        {item.kind === 'complaint' ? 'App Complaint' : 'Feedback'}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-[#FAF7FC] border border-[#EFE4EE] text-[10px] font-semibold text-[#6E5F7E]">
                        {categoryLabels[item.category] || item.category}
                      </span>
                      <p className="text-xs font-bold text-[#493B59]">{item.subject}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-[#E59819]">
                        {'★'.repeat(item.rating)}{'☆'.repeat(5 - item.rating)}
                      </span>
                      {item.ownerId === currentUid && (
                        <button
                          type="button"
                          onClick={() => removeAppFeedback(item.id)}
                          className="p-1 rounded-full text-[#8A7B99] hover:text-[#E64560] cursor-pointer"
                          aria-label="Delete your feedback"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="text-xs text-[#6E5F7E] leading-relaxed">{item.message}</p>
                  <p className="text-[10px] text-[#8A7B99]">
                    Posted by {item.authorName} · {new Date(item.createdAtIso).toLocaleString()}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <GuardianAccessManager />
    </div>
  );
};

export const BatteryNetworkScreen: React.FC = () => {
  const {
    operationalMode,
    isOnline,
    simulateOffline,
    setSimulateOffline,
    simulateLowBattery,
    setSimulateLowBattery,
    simulateCriticalBattery,
    setSimulateCriticalBattery,
    lowBatteryWarningActive,
    offlineWarningActive,
    batteryPercent,
    batteryCharging,
    lastKnownLocation,
    refreshGpsLocation,
    profile,
    updateProfile,
    offlineQueue,
    retryOfflineQueue,
    removeFromOfflineQueue,
    showToast,
    triggerLocationLostDemo,
    triggerInactivity12hDemo,
  } = useApp();
  const [copiedLastLoc, setCopiedLastLoc] = useState(false);

  const copyLastLoc = async () => {
    try {
      await navigator.clipboard.writeText(`${lastKnownLocation.lat.toFixed(5)}, ${lastKnownLocation.lng.toFixed(5)}`);
      setCopiedLastLoc(true);
      showToast('Last known location copied.', 'success');
      window.setTimeout(() => setCopiedLastLoc(false), 2000);
    } catch {
      showToast('Could not copy coordinates.', 'warn');
    }
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-[#493B59]">Battery, Network & Offline Mode</h1>
        <p className="text-sm text-[#6E5F7E] mt-1">
          Test online, offline, and low-battery warnings. GPS works offline and your last known location is cached locally.
        </p>
      </div>

      {(lowBatteryWarningActive || offlineWarningActive) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {lowBatteryWarningActive && (
            <div className="rounded-3xl border border-[#F5B7AC] bg-[#FFDFDA] p-4 flex items-start gap-3 text-[#7D271E]">
              <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
              <div className="text-xs space-y-1">
                <p className="font-display font-bold text-sm">Low Battery Warning ({batteryPercent}%)</p>
                <p>
                  Low-power protection active. Last location ({lastKnownLocation.lat.toFixed(4)}, {lastKnownLocation.lng.toFixed(4)}) is cached.
                </p>
              </div>
            </div>
          )}
          {offlineWarningActive && (
            <div className="rounded-3xl border border-[#F3D5A3] bg-[#FFF1D9] p-4 flex items-start gap-3 text-[#6B4B16]">
              <WifiOff className="w-5 h-5 shrink-0 mt-0.5" />
              <div className="text-xs space-y-1">
                <p className="font-display font-bold text-sm">Offline Warning — No Internet</p>
                <p>
                  Alerts queue locally until reconnected. Last location ({lastKnownLocation.lat.toFixed(4)}, {lastKnownLocation.lng.toFixed(4)}) saved on device.
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-[28px] border-2 border-white bg-gradient-to-br from-[#EEFAF3] via-[#FFFFFF] to-[#E2F2FF] p-5 space-y-1 shadow-[0_10px_24px_-14px_rgba(78,186,136,0.28)]">
          <p className="text-xs font-bold text-[#287D58]">Operational Mode</p>
          <p className="font-display text-lg font-bold capitalize flex items-center gap-2 text-[#493B59]">
            {isOnline ? <Wifi className="w-4 h-4 text-[#2D8A64]" /> : <WifiOff className="w-4 h-4 text-[#C2781A]" />}
            {operationalMode.replace('_', ' ')}
          </p>
        </div>
        <div className="rounded-[28px] border-2 border-white bg-gradient-to-br from-[#F7F1FF] via-[#FFFFFF] to-[#FDE8F2] p-5 space-y-1 shadow-[0_10px_24px_-14px_rgba(143,108,224,0.28)]">
          <p className="text-xs font-bold text-[#6646BF]">Battery Status</p>
          <p className={`font-display text-lg font-bold tabular-nums flex items-center gap-2 ${lowBatteryWarningActive ? 'text-[#C83752]' : 'text-[#493B59]'}`}>
            {batteryCharging ? <BatteryCharging className="w-4 h-4 text-[#7456C9]" /> : <Battery className="w-4 h-4" />}
            {batteryPercent}% {batteryCharging ? '(Charging)' : lowBatteryWarningActive ? '(Low)' : ''}
          </p>
        </div>
        <div className="rounded-[28px] border-2 border-white bg-gradient-to-br from-[#FFFBF0] via-[#FFFFFF] to-[#FFE7DF] p-5 space-y-1 shadow-[0_10px_24px_-14px_rgba(232,175,78,0.28)]">
          <p className="text-xs font-bold text-[#9E6A1A]">Pending Offline Queue</p>
          <p className="font-display text-lg font-bold tabular-nums text-[#493B59]">{offlineQueue.length} item(s)</p>
        </div>
      </div>

      <div className="pastel-card p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-display text-base font-semibold inline-flex items-center gap-2 text-[#493B59]">
            <MapPin className="w-4 h-4 text-[#2D8A64]" />
            Last Known Location (Cached Offline)
          </h2>
          <p className="text-xs text-[#6E5F7E]">
            {lastKnownLocation.label} ·{' '}
            <span className="font-mono tabular-nums">
              {lastKnownLocation.lat.toFixed(5)}, {lastKnownLocation.lng.toFixed(5)}
            </span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          <button type="button" onClick={refreshGpsLocation} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white border border-[#EFE4EE] font-bold text-[#493B59] hover:bg-[#F7F1FA] cursor-pointer">
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh GPS
          </button>
          <button type="button" onClick={copyLastLoc} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white border border-[#EFE4EE] font-bold text-[#493B59] hover:bg-[#F7F1FA] cursor-pointer">
            {copiedLastLoc ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copiedLastLoc ? 'Copied' : 'Copy'}
          </button>
          <a
            href={`https://maps.google.com/?q=${lastKnownLocation.lat.toFixed(5)},${lastKnownLocation.lng.toFixed(5)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gradient-to-r from-[#4CC292] to-[#2D8A64] text-white font-bold"
          >
            Open Maps
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>

      <div className="pastel-card p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-semibold text-[#493B59]">Simulate Offline Condition</h2>
            <p className="text-xs text-[#6E5F7E] mt-0.5">
              Test local emergency storage and offline banners without disconnecting Wi-Fi.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSimulateOffline(!simulateOffline)}
            className={`px-5 py-2 rounded-full text-xs font-bold cursor-pointer border ${
              simulateOffline
                ? 'bg-[#FFF1D9] text-[#6B4B16] border-[#F3D5A3]'
                : 'bg-white border-[#EFE4EE] text-[#493B59]'
            }`}
          >
            {simulateOffline ? 'Exit Offline Simulation' : 'Simulate No Internet'}
          </button>
        </div>

        <div className="pt-4 border-t border-[#F3E8F1] flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-semibold text-[#493B59]">Simulate Low Battery (12%)</h2>
            <p className="text-xs text-[#6E5F7E] mt-0.5">
              Preview low-battery alerts and automatic last-location sync.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSimulateLowBattery(!simulateLowBattery)}
            className={`px-5 py-2 rounded-full text-xs font-bold cursor-pointer border ${
              simulateLowBattery
                ? 'pastel-btn-sos border-transparent'
                : 'bg-white border-[#EFE4EE] text-[#493B59]'
            }`}
          >
            {simulateLowBattery ? 'Restore Battery Level' : 'Simulate Low Battery'}
          </button>
        </div>

        <div className="pt-4 border-t border-[#F3E8F1] flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-semibold text-[#493B59]">Simulate Critical Battery (&lt; 10%)</h2>
            <p className="text-xs text-[#6E5F7E] mt-0.5">
              Drops simulated battery to 8% and automatically sends an alert message to Parent / Guardian.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSimulateCriticalBattery(!simulateCriticalBattery)}
            className={`px-5 py-2 rounded-full text-xs font-bold cursor-pointer border ${
              simulateCriticalBattery
                ? 'pastel-btn-sos border-transparent'
                : 'bg-white border-[#EFE4EE] text-[#493B59]'
            }`}
          >
            {simulateCriticalBattery ? 'Restore Battery (>10%)' : 'Simulate <10% Battery'}
          </button>
        </div>

        <div className="pt-4 border-t border-[#F3E8F1] flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-semibold text-[#493B59]">Test Parent Alert Triggers</h2>
            <p className="text-xs text-[#6E5F7E] mt-0.5">
              Trigger the location-unavailable or 12-hour inactivity parent alert messages for live demos.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={triggerLocationLostDemo}
              className="px-4 py-2 rounded-full bg-white border border-[#EFE4EE] text-xs font-bold text-[#493B59] hover:bg-[#FFF1D9] cursor-pointer"
            >
              Simulate Location Lost
            </button>
            <button
              type="button"
              onClick={triggerInactivity12hDemo}
              className="px-4 py-2 rounded-full bg-white border border-[#EFE4EE] text-xs font-bold text-[#493B59] hover:bg-[#F3EEFF] cursor-pointer"
            >
              Simulate 12h Inactivity
            </button>
          </div>
        </div>

        <div className="pt-4 border-t border-[#F3E8F1] space-y-2">
          <p className="text-xs font-bold text-[#6E5F7E]">Low-Battery Optimization Policy</p>
          <div className="grid grid-cols-3 gap-2 max-w-md">
            {(['auto', 'always', 'off'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => updateProfile({ lowBatteryMode: m })}
                className={`py-2 px-3 rounded-full border text-xs font-bold capitalize cursor-pointer ${
                  profile.lowBatteryMode === m
                    ? 'border-[#CDB7FA] bg-[#F1E9FF] text-[#5B41A8]'
                    : 'border-[#EFE4EE] bg-white text-[#6E5F7E]'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="pastel-card p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-base font-semibold text-[#493B59]">Local Retry Queue</h2>
          <button
            type="button"
            onClick={retryOfflineQueue}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full pastel-btn-primary text-xs font-display font-semibold cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Retry Sync Now
          </button>
        </div>
        {offlineQueue.length === 0 ? (
          <p className="text-xs font-semibold text-[#287D58] flex items-center gap-2">
            <Shield className="w-4 h-4" />
            All alerts synchronized. No pending offline events.
          </p>
        ) : (
          <div className="divide-y divide-[#F3E8F1]">
            {offlineQueue.map((item) => (
              <div key={item.localId} className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <p className="font-bold text-[#493B59] capitalize">{item.alert.triggerType.replace(/_/g, ' ')}</p>
                  <p className="text-[#6E5F7E] font-mono">
                    {item.alert.lat.toFixed(4)}, {item.alert.lng.toFixed(4)} · SMS prepared: {item.smsPrepared ? 'yes' : 'no'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => removeFromOfflineQueue(item.localId)}
                  className="text-[#E64560] font-bold hover:underline cursor-pointer"
                >
                  Discard
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
