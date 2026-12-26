import React, { useCallback, useEffect, useState } from 'react';
import { Phone, PhoneOff, Volume2, MicOff, Shield, Grid, MessageSquare } from 'lucide-react';
import { audioEngine } from '../lib/audioEngine';
import { triggerHaptic } from '../lib/haptics';
import type { FakeCallConfig } from '../types/app';

interface FakeCallModalProps {
  config: FakeCallConfig;
  onDismiss: () => void;
  onAnswer: () => void;
}

const VOICE_SCRIPTS = [
  { label: "I'm outside", text: 'Hey, I am right outside the gate now. Walk towards the main road, I can see you.' },
  { label: 'On my way', text: 'Stay on the line with me. I am two minutes away and sharing my live location.' },
  { label: 'Police / Guard', text: 'Security is with me at the entrance. Keep talking until you reach the booth.' },
];

export const FakeCallModal: React.FC<FakeCallModalProps> = ({ config, onDismiss, onAnswer }) => {
  const [elapsed, setElapsed] = useState(0);
  const [muted, setMuted] = useState(false);
  const [speaker, setSpeaker] = useState(true);
  const [showKeypad, setShowKeypad] = useState(false);

  const speakCallerLine = useCallback((text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 0.98;
    u.pitch = 1.02;
    u.volume = speaker ? 1.0 : 0.45;
    window.speechSynthesis.speak(u);
  }, [speaker]);

  useEffect(() => {
    if (!config.active || !config.ringing) return;
    const stopRing = audioEngine.playFakeRingtone();
    const vibId = window.setInterval(() => triggerHaptic('warn', true), 1500);
    return () => {
      stopRing();
      window.clearInterval(vibId);
    };
  }, [config.active, config.ringing]);

  useEffect(() => {
    if (!config.active || !config.connected) {
      setElapsed(0);
      return;
    }
    speakCallerLine(VOICE_SCRIPTS[0].text);
    const id = window.setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => {
      window.clearInterval(id);
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [config.active, config.connected, speakCallerLine]);

  if (!config.active) return null;

  const mins = String(Math.floor(elapsed / 60)).padStart(2, '0');
  const secs = String(elapsed % 60).padStart(2, '0');

  return (
    <div className="fixed inset-0 z-50 bg-gradient-to-b from-[#171321] via-[#261E36] to-[#14111C] text-white flex flex-col items-center justify-between py-12 px-6 overflow-hidden">
      <div className="relative text-center space-y-2.5 pt-4">
        <p className="text-xs font-semibold tracking-wider uppercase text-white/70">
          {config.connected ? `Connected · ${mins}:${secs}` : 'Incoming Mobile Call…'}
        </p>
        <div className="relative w-28 h-28 mx-auto mt-4 flex items-center justify-center">
          {!config.connected && (
            <span className="absolute inset-0 rounded-full bg-white/15 animate-ping" aria-hidden="true" />
          )}
          <div className="relative w-28 h-28 rounded-full bg-gradient-to-br from-[#8E72E8] to-[#5B41A8] border-2 border-white/30 shadow-2xl flex items-center justify-center font-display text-4xl font-semibold text-white">
            {config.callerName.slice(0, 1).toUpperCase()}
          </div>
        </div>
        <h2 className="font-display text-3xl font-semibold mt-4 text-white">{config.callerName}</h2>
        <p className="text-sm text-white/70">{config.callerLabel}</p>
      </div>

      {config.connected ? (
        <div className="relative w-full max-w-xs space-y-6">
          <div className="flex flex-wrap justify-center gap-1.5">
            {VOICE_SCRIPTS.map((s) => (
              <button
                key={s.label}
                type="button"
                onClick={() => speakCallerLine(s.text)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-[11px] font-semibold text-white/90 cursor-pointer"
              >
                <MessageSquare className="w-3 h-3" />
                {s.label}
              </button>
            ))}
          </div>

          {showKeypad && (
            <div className="grid grid-cols-3 gap-2 text-center">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'].map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => triggerHaptic('tap', true)}
                  className="py-2 rounded-xl bg-white/10 hover:bg-white/20 font-mono text-sm font-bold cursor-pointer"
                >
                  {k}
                </button>
              ))}
            </div>
          )}

          <div className="grid grid-cols-4 gap-3 text-center text-[11px] font-semibold text-white/90">
            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              className="flex flex-col items-center gap-1.5 cursor-pointer"
            >
              <span
                className={`w-13 h-13 rounded-full flex items-center justify-center border transition-colors ${
                  muted
                    ? 'bg-white text-[#1D162B] border-white'
                    : 'bg-white/15 text-white border-white/20'
                }`}
              >
                <MicOff className="w-5 h-5" />
              </span>
              {muted ? 'Muted' : 'Mute'}
            </button>
            <button
              type="button"
              onClick={() => setSpeaker((s) => !s)}
              className="flex flex-col items-center gap-1.5 cursor-pointer"
            >
              <span
                className={`w-13 h-13 rounded-full flex items-center justify-center border transition-colors ${
                  speaker
                    ? 'bg-white text-[#1D162B] border-white'
                    : 'bg-white/15 text-white border-white/20'
                }`}
              >
                <Volume2 className="w-5 h-5" />
              </span>
              Speaker
            </button>
            <button
              type="button"
              onClick={() => setShowKeypad((k) => !k)}
              className="flex flex-col items-center gap-1.5 cursor-pointer"
            >
              <span
                className={`w-13 h-13 rounded-full flex items-center justify-center border transition-colors ${
                  showKeypad
                    ? 'bg-white text-[#1D162B] border-white'
                    : 'bg-white/15 text-white border-white/20'
                }`}
              >
                <Grid className="w-5 h-5" />
              </span>
              Keypad
            </button>
            <div className="flex flex-col items-center gap-1.5">
              <span className="w-13 h-13 rounded-full flex items-center justify-center bg-[#2D8A64]/40 border border-[#6CE0AC]/40 text-white">
                <Shield className="w-5 h-5" />
              </span>
              Safe Exit
            </div>
          </div>

          <div className="flex justify-center pt-2">
            <button
              type="button"
              onClick={onDismiss}
              className="w-16 h-16 rounded-full pastel-btn-sos flex items-center justify-center cursor-pointer"
              aria-label="End fake call"
            >
              <PhoneOff className="w-7 h-7" />
            </button>
          </div>
        </div>
      ) : (
        <div className="relative w-full max-w-xs flex items-center justify-between px-4 pb-4">
          <div className="flex flex-col items-center gap-2">
            <button
              type="button"
              onClick={onDismiss}
              className="w-16 h-16 rounded-full pastel-btn-sos flex items-center justify-center cursor-pointer"
              aria-label="Decline call"
            >
              <PhoneOff className="w-7 h-7" />
            </button>
            <span className="text-xs font-semibold text-white/90">Decline</span>
          </div>
          <div className="flex flex-col items-center gap-2">
            <button
              type="button"
              onClick={onAnswer}
              className="w-16 h-16 rounded-full bg-[#2D8A64] hover:bg-[#257453] text-white shadow-xl flex items-center justify-center cursor-pointer transition-transform active:scale-95"
              aria-label="Answer call"
            >
              <Phone className="w-7 h-7" />
            </button>
            <span className="text-xs font-semibold text-white/90">Accept</span>
          </div>
        </div>
      )}
    </div>
  );
};
