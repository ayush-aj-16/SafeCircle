import React from 'react';
import { AlertOctagon, Smartphone, X } from 'lucide-react';

interface ShakeSosModalProps {
  active: boolean;
  remainingSeconds: number;
  totalSeconds: number;
  onCancel: () => void;
  onSendNow: () => void;
}

export const ShakeSosModal: React.FC<ShakeSosModalProps> = ({
  active,
  remainingSeconds,
  totalSeconds,
  onCancel,
  onSendNow,
}) => {
  if (!active) return null;

  const progress = totalSeconds > 0 ? Math.max(0, Math.min(1, remainingSeconds / totalSeconds)) : 0;
  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);

  return (
    <div
      className="fixed inset-0 z-50 bg-[#493B59]/45 backdrop-blur-md flex items-center justify-center p-4"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="shake-sos-modal-title"
    >
      <div className="relative w-full max-w-sm rounded-[34px] border-2 border-white bg-gradient-to-b from-[#FFFFFF] via-[#FFF7FA] to-[#F4ECFF] p-7 text-center shadow-[0_28px_64px_-18px_rgba(116,86,201,0.34)] space-y-5 overflow-hidden">

        <button
          type="button"
          onClick={onCancel}
          aria-label="Cancel shake SOS countdown"
          className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/90 border border-[#EFE4EE] flex items-center justify-center text-[#6E5F7E] hover:text-[#493B59] hover:bg-[#FCE8F0] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FFDFDA] border border-[#F7B9AF] px-3.5 py-1 text-[11px] font-bold text-[#B82C46]">
          <Smartphone className="w-3.5 h-3.5" />
          Shake Gesture Detected
        </div>

        <div className="relative w-36 h-36 mx-auto flex items-center justify-center">
          <svg className="w-36 h-36 -rotate-90" viewBox="0 0 136 136" aria-hidden="true">
            <circle
              cx="68"
              cy="68"
              r={radius}
              fill="none"
              stroke="#F7D5DC"
              strokeWidth="10"
            />
            <circle
              cx="68"
              cy="68"
              r={radius}
              fill="none"
              stroke="#E64560"
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              className="transition-[stroke-dashoffset] duration-700 ease-linear"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-display text-5xl font-bold text-[#C83752] tabular-nums leading-none">
              {remainingSeconds}
            </span>
            <span className="text-[11px] font-semibold text-[#8A7B99] mt-1">seconds</span>
          </div>
        </div>

        <div className="space-y-1.5">
          <h2 id="shake-sos-modal-title" className="font-display text-2xl font-bold text-[#493B59]">
            Sending SOS Alert
          </h2>
          <p className="text-xs text-[#6E5F7E] leading-relaxed">
            If your phone was dropped or shaken by accident, tap Cancel before the timer reaches zero.
          </p>
        </div>

        <div className="space-y-2.5 pt-1">
          <button
            type="button"
            onClick={onSendNow}
            className="w-full inline-flex items-center justify-center gap-2 rounded-full pastel-btn-sos py-3.5 text-sm font-display font-semibold cursor-pointer"
          >
            <AlertOctagon className="w-4 h-4" />
            Send SOS Now
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="w-full rounded-full bg-white border-2 border-[#E9DCE8] hover:bg-[#F7F1FA] py-3 text-sm font-bold text-[#493B59] transition-colors cursor-pointer"
          >
            Cancel (Accidental Shake)
          </button>
        </div>
      </div>
    </div>
  );
};
