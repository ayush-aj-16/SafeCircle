import React, { useEffect, useState } from 'react';
import { Phone, PhoneOff, Volume2, MicOff, Shield } from 'lucide-react';
import { audioEngine } from '../lib/audioEngine';
import type { FakeCallConfig } from '../types/app';

interface FakeCallModalProps {
  config: FakeCallConfig;
  onDismiss: () => void;
  onAnswer: () => void;
}

export const FakeCallModal: React.FC<FakeCallModalProps> = ({ config, onDismiss, onAnswer }) => {
  const [elapsed, setElapsed] = useState(0);
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    if (!config.active || !config.ringing) return;
    const stopRing = audioEngine.playFakeRingtone();
    return () => stopRing();
  }, [config.active, config.ringing]);

  useEffect(() => {
    if (!config.active || !config.connected) {
      setElapsed(0);
      return;
    }
    const id = window.setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [config.active, config.connected]);

  if (!config.active) return null;

  const mins = String(Math.floor(elapsed / 60)).padStart(2, '0');
  const secs = String(elapsed % 60).padStart(2, '0');

  return (
    <div className="fixed inset-0 z-50 bg-gradient-to-b from-[#695682] via-[#806A96] to-[#5F5278] text-white flex flex-col items-center justify-between py-14 px-6 overflow-hidden">

      <div className="relative text-center space-y-2.5">
        <p className="text-xs font-semibold tracking-wide text-white/75">
          {config.connected ? `Connected · ${mins}:${secs}` : 'Incoming Mobile Call'}
        </p>
        <div className="w-28 h-28 rounded-full mx-auto mt-4 bg-white/15 border-2 border-white/30 shadow-xl flex items-center justify-center font-display text-4xl font-semibold text-white">
          {config.callerName.slice(0, 1).toUpperCase()}
        </div>
        <h2 className="font-display text-3xl font-semibold mt-4 text-white">{config.callerName}</h2>
        <p className="text-sm text-white/75">{config.callerLabel}</p>
      </div>

      {config.connected ? (
        <div className="relative w-full max-w-xs space-y-8">
          <div className="grid grid-cols-3 gap-4 text-center text-xs font-semibold text-white/90">
            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              className="flex flex-col items-center gap-2 cursor-pointer"
            >
              <span
                className={`w-14 h-14 rounded-full flex items-center justify-center border transition-colors ${
                  muted
                    ? 'bg-white text-[#2E2438] border-white'
                    : 'bg-white/15 text-white border-white/25'
                }`}
              >
                <MicOff className="w-5 h-5" />
              </span>
              {muted ? 'Muted' : 'Mute'}
            </button>
            <div className="flex flex-col items-center gap-2">
              <span className="w-14 h-14 rounded-full flex items-center justify-center bg-white/15 border border-white/25 text-white">
                <Volume2 className="w-5 h-5" />
              </span>
              Speaker
            </div>
            <div className="flex flex-col items-center gap-2">
              <span className="w-14 h-14 rounded-full flex items-center justify-center bg-[#2D8A64]/35 border border-[#6CE0AC]/40 text-white">
                <Shield className="w-5 h-5" />
              </span>
              Safe Exit
            </div>
          </div>
          <div className="flex justify-center">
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
        <div className="relative w-full max-w-xs flex items-center justify-between px-4">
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
