import React from 'react';
import { AlertOctagon, CheckCircle2, Clock, Plus, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

interface EtaSafetyCheckModalProps {
  open: boolean;
  destinationLabel: string;
  remainingSeconds: number;
  totalSeconds: number;
  onConfirmSafe: () => void;
  onExtendTime: (extraMinutes: number) => void;
  onNeedHelp: () => void;
  onMinimize: () => void;
}

export const EtaSafetyCheckModal: React.FC<EtaSafetyCheckModalProps> = ({
  open,
  destinationLabel,
  remainingSeconds,
  totalSeconds,
  onConfirmSafe,
  onExtendTime,
  onNeedHelp,
  onMinimize,
}) => {
  const { t } = useApp();

  if (!open) return null;

  const progress = totalSeconds > 0 ? Math.max(0, Math.min(1, remainingSeconds / totalSeconds)) : 0;
  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);

  return (
    <div
      className="fixed inset-0 z-50 bg-[#493B59]/45 backdrop-blur-md flex items-center justify-center p-4"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="eta-safety-check-title"
    >
      <div className="relative w-full max-w-md rounded-[34px] border-2 border-white bg-gradient-to-b from-[#FFFFFF] via-[#FFF9F2] to-[#F4ECFF] dark:from-[#221c33] dark:via-[#261f38] dark:to-[#1d182b] dark:border-[#6F53C4]/40 p-6 sm:p-7 text-center shadow-[0_28px_64px_-18px_rgba(116,86,201,0.34)] space-y-5 overflow-hidden">
        <button
          type="button"
          onClick={onMinimize}
          aria-label={t('etaSafetyDismissNote')}
          className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/90 border border-[#EFE4EE] flex items-center justify-center text-[#6E5F7E] hover:text-[#493B59] hover:bg-[#FCE8F0] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF0D3] border border-[#F3D08E] px-3.5 py-1 text-[11px] font-bold text-[#7A5109]">
          <Clock className="w-3.5 h-3.5" />
          {t('etaReachedBadge')}
        </div>

        <div className="relative w-32 h-32 mx-auto flex items-center justify-center">
          <svg className="w-32 h-32 -rotate-90" viewBox="0 0 116 116" aria-hidden="true">
            <circle
              cx="58"
              cy="58"
              r={radius}
              fill="none"
              stroke="#F3E5C8"
              strokeWidth="9"
            />
            <circle
              cx="58"
              cy="58"
              r={radius}
              fill="none"
              stroke={remainingSeconds <= 15 ? '#E64560' : '#E59819'}
              strokeWidth="9"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              className="transition-[stroke-dashoffset] duration-700 ease-linear"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span
              className={`font-display text-4xl font-bold tabular-nums leading-none ${
                remainingSeconds <= 15 ? 'text-[#C83752]' : 'text-[#9C650C]'
              }`}
            >
              {remainingSeconds}
            </span>
            <span className="text-[11px] font-semibold text-[#8A7B99] mt-1">sec</span>
          </div>
        </div>

        <div className="space-y-1.5">
          <h2
            id="eta-safety-check-title"
            className="font-display text-2xl font-bold text-[#493B59]"
          >
            {t('etaSafetyModalTitle')}
          </h2>
          <p className="text-xs font-semibold text-[#6F53C4]">
            {destinationLabel}
          </p>
          <p className="text-xs text-[#6E5F7E] leading-relaxed">
            {t('etaSafetyModalSubtitle')}
          </p>
        </div>

        <div className="space-y-2.5 pt-1">
          <button
            type="button"
            onClick={onConfirmSafe}
            className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#4CC292] to-[#2D8A64] hover:brightness-105 text-white py-3.5 text-sm font-display font-semibold shadow-sm cursor-pointer transition"
          >
            <CheckCircle2 className="w-4 h-4" />
            {t('etaSafetyYesBtn')}
          </button>

          <button
            type="button"
            onClick={() => onExtendTime(5)}
            className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-white border-2 border-[#DFD2FA] hover:bg-[#F5EFFF] text-[#5B41A8] py-3 text-sm font-bold cursor-pointer transition"
          >
            <Plus className="w-4 h-4" />
            {t('etaSafetyExtendBtn')}
          </button>

          <button
            type="button"
            onClick={onNeedHelp}
            className="w-full inline-flex items-center justify-center gap-2 rounded-full pastel-btn-sos py-3.5 text-sm font-display font-semibold cursor-pointer"
          >
            <AlertOctagon className="w-4 h-4" />
            {t('etaSafetyHelpBtn')}
          </button>
        </div>

        <p className="text-[11px] text-[#8A7B99] leading-relaxed">
          {t('etaSafetyAutoAlertNote')}
        </p>
      </div>
    </div>
  );
};
