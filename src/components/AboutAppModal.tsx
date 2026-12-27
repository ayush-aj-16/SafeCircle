import React from 'react';
import {
  AlertOctagon,
  Battery,
  Compass,
  Info,
  MessageCircle,
  Mic,
  Navigation,
  QrCode,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';

export const AboutAppModal: React.FC<{ open: boolean; onClose: () => void }> = ({ open, onClose }) => {
  if (!open) return null;

  const sections = [
    {
      icon: AlertOctagon,
      title: 'Emergency SOS, Live Media & Exit Routes',
      desc: 'One-tap SOS, Shake-to-SOS, and Voice-Activated SOS (with 5-second voice/tap confirmation). Automatically captures front & rear camera video, microphone audio, GPS, timestamp, and dark-area auto-flash, while suggesting the 3 safest nearby alternative exit routes.',
    },
    {
      icon: Navigation,
      title: 'SafeRoute, SafeCircle & SafeSpot',
      desc: 'Compares routes by safety score, lighting, activity, destination ETA, and network status ahead (Online / Available / Offline). SafeCircle tracks live journeys with check-ins and asks "Have you reached safely?" on arrival. SafeSpot locates nearby Hospitals, Medical/Pharmacies, Public Washrooms, and Police Stations.',
    },
    {
      icon: MessageCircle,
      title: 'Parent Chat, Recorded Audio & Priority Escalation',
      desc: 'Two-way User ↔ Parent chat with read receipts, deletable history, highlighted preloaded urgent location message, and pre-recorded emergency voice notes. If Priority #1 does not accept, alerts automatically escalate to Priority #2. Automatic alerts also fire at <10% battery, location loss, or 12h inactivity.',
    },
    {
      icon: Mic,
      title: 'VoiceGuard AI, Fake Call & Ambulance',
      desc: 'On-device acoustic distress detection (raw audio stays local), realistic Fake Incoming Call with spoken voice scripts and keypad, and an Ambulance (108 / 102) emergency request prompt.',
    },
    {
      icon: QrCode,
      title: 'Offline SOS Queue & Emergency ID QR',
      desc: 'Queues SOS alerts locally when offline with SMS drafts and auto-syncs on reconnect. Scannable Emergency ID QR shares address, parent phone, blood group, and medical notes if the user is unconscious.',
    },
    {
      icon: Users,
      title: 'Accessibility, Languages & Architecture',
      desc: 'Includes session-enabled Voice Touch Assist (speaks button names for low-vision/blind users), Context-Aware Audio Guidance, Haptic Feedback, English & Hindi (EN / हिं), Dark Mode, Gemini AI Safety Assistant, and Firebase Auth + Firestore security rules.',
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-sm p-4">
      <div className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-[30px] bg-white border border-[#EFE4EE] shadow-2xl p-6 sm:p-7 space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#F3EEFF] text-[#6F53C4] flex items-center justify-center shrink-0">
              <Info className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-[#6F53C4]">
                About the App
              </p>
              <h2 className="font-display text-2xl font-bold text-[#493B59]">
                SafeCircle — Smart Women Safety Ecosystem
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close About dialog"
            className="p-2 rounded-full bg-[#FAF7FC] hover:bg-[#F3EEFF] text-[#6E5F7E] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs sm:text-sm text-[#6E5F7E] leading-relaxed">
          SafeCircle is an end-to-end personal safety platform built with React, TypeScript, Express, Gemini AI, Google Maps, and Firebase—combining proactive commute planning, hands-free emergency response, family monitoring, and offline resilience.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {sections.map((s) => {
            const Icon = s.icon;
            return (
              <div key={s.title} className="rounded-2xl border border-[#EFE4EE] bg-[#FAF7FC] p-4 space-y-1.5">
                <p className="font-display text-xs font-bold text-[#493B59] flex items-center gap-2">
                  <Icon className="w-4 h-4 text-[#6F53C4] shrink-0" />
                  {s.title}
                </p>
                <p className="text-[11px] text-[#6E5F7E] leading-relaxed">{s.desc}</p>
              </div>
            );
          })}
        </div>

        <div className="rounded-2xl bg-[#EEFAF3] border border-[#C6EBD7] p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#1E5C41]">
          <span className="font-semibold inline-flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            Built for calm, dignified, accessible protection — online and offline.
          </span>
          <span className="inline-flex items-center gap-1 font-mono text-[11px]">
            <Battery className="w-3.5 h-3.5" />
            <Compass className="w-3.5 h-3.5" />
          </span>
        </div>
      </div>
    </div>
  );
};
