import React from 'react';
import { Activity, AlertOctagon, ShieldCheck, Smartphone, Vibrate } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SENSITIVITY_META, SENSITIVITY_THRESHOLDS, type ShakeSensitivity } from '../lib/shakeEngine';
import { PastelIconOrb } from './PastelDecor';

interface ShakeSosCardProps {
  compact?: boolean;
}

export const ShakeSosCard: React.FC<ShakeSosCardProps> = ({ compact = false }) => {
  const { shakeSos, setShakeSosEnabled, updateShakeSosConfig, simulateShakePulse, triggerShakeTestCountdown } = useApp();

  const threshold = SENSITIVITY_THRESHOLDS[shakeSos.sensitivity];
  const forcePercent = Math.min(100, Math.round((shakeSos.currentForce / (threshold * 1.35)) * 100));
  const thresholdMarkerPercent = Math.min(100, Math.round((threshold / (threshold * 1.35)) * 100));

  const sensitivities: ShakeSensitivity[] = ['gentle', 'balanced', 'firm'];
  const shakeCounts: (2 | 3 | 4)[] = [2, 3, 4];
  const countdownOptions: (0 | 3 | 5)[] = [0, 3, 5];

  return (
    <section className="rounded-[30px] border-2 border-white bg-gradient-to-br from-[#F7F1FF] via-[#FFFFFF] to-[#FFF2F7] p-5 sm:p-6 space-y-5 shadow-[0_14px_34px_-16px_rgba(116,86,201,0.22)]">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <PastelIconOrb tone={shakeSos.enabled ? 'blush' : 'lavender'} size="sm">
            <Vibrate className={`w-4 h-4 ${shakeSos.enabled ? 'text-[#C83752]' : 'text-[#6F53C4]'}`} />
          </PastelIconOrb>
          <div>
            <h2 className="font-display text-lg font-semibold text-[#493B59] flex items-center gap-2">
              Shake-to-SOS
              {shakeSos.enabled && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#E4F5EA] border border-[#BFE8CE] px-2.5 py-0.5 text-[11px] font-bold text-[#1E5C41]">
                  <ShieldCheck className="w-3 h-3" />
                  Armed
                </span>
              )}
            </h2>
            <p className="text-xs text-[#6E5F7E] mt-0.5 leading-relaxed">
              Shake your phone briskly {shakeSos.requiredShakes} times within 2.4 seconds to trigger an emergency alert hands-free.
            </p>
          </div>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={shakeSos.enabled}
          onClick={() => setShakeSosEnabled(!shakeSos.enabled)}
          className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full border transition-colors cursor-pointer ${
            shakeSos.enabled
              ? 'bg-gradient-to-r from-[#FF6B81] to-[#E64560] border-[#CF2F4C]'
              : 'bg-[#EDE5F5] border-[#D8CCE8]'
          }`}
        >
          <span
            className={`inline-block h-6 w-6 rounded-full bg-white shadow-sm transition-transform ${
              shakeSos.enabled ? 'translate-x-7' : 'translate-x-1'
            }`}
          />
          <span className="sr-only">Toggle Shake-to-SOS</span>
        </button>
      </div>

      {/* Permission / Sensor note */}
      {!shakeSos.sensorSupported && (
        <div className="rounded-2xl border border-[#F3D5A3] bg-[#FFF8E8] px-4 py-2.5 text-xs text-[#6B4B16] flex items-start gap-2">
          <Smartphone className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            No motion sensor detected in this browser. You can still test the full shake gesture flow below or enable it on your phone.
          </span>
        </div>
      )}
      {shakeSos.permissionState === 'denied' && (
        <div className="rounded-2xl border border-[#F7B9AF] bg-[#FFDFDA] px-4 py-2.5 text-xs font-semibold text-[#7D271E]">
          Motion sensor access was denied. Allow Motion &amp; Orientation access in your browser settings to use Shake-to-SOS.
        </div>
      )}

      {/* Shake progress dots + live meter */}
      <div className="rounded-2xl bg-white/90 border border-[#EFE4EE] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#493B59]">
            <Activity className="w-3.5 h-3.5 text-[#6F53C4]" />
            Shake Gesture Progress
          </span>
          <span className="text-xs font-mono tabular-nums text-[#6E5F7E]">
            {shakeSos.activeShakes} / {shakeSos.requiredShakes} shakes · Force {shakeSos.currentForce.toFixed(1)} m/s²
          </span>
        </div>

        <div className="flex items-center gap-2">
          {Array.from({ length: shakeSos.requiredShakes }).map((_, idx) => {
            const filled = idx < shakeSos.activeShakes;
            return (
              <div
                key={idx}
                className={`h-3 flex-1 rounded-full transition-all duration-200 ${
                  filled
                    ? 'bg-gradient-to-r from-[#FF6B81] to-[#E64560] shadow-sm'
                    : 'bg-[#F2E9F7]'
                }`}
              />
            );
          })}
        </div>

        <div className="space-y-1">
          <div className="relative h-2.5 rounded-full bg-[#F3EBF8] overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-150 ${
                shakeSos.currentForce >= threshold
                  ? 'bg-gradient-to-r from-[#FF6B81] to-[#E64560]'
                  : 'bg-gradient-to-r from-[#9E84E8] to-[#6F53C4]'
              }`}
              style={{ width: `${forcePercent}%` }}
            />
            <span
              className="absolute top-0 bottom-0 w-0.5 bg-[#493B59]/70"
              style={{ left: `${thresholdMarkerPercent}%` }}
              title={`Trigger threshold: ${threshold} m/s²`}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] text-[#8A7B99] font-semibold tabular-nums">
            <span>Peak: {shakeSos.lastPeakForce.toFixed(1)} m/s²</span>
            <span>Threshold: {threshold} m/s²</span>
          </div>
        </div>
      </div>

      {!compact && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-2">
            <p className="text-xs font-bold text-[#6E5F7E]">Sensitivity</p>
            <div className="flex flex-col gap-1.5">
              {sensitivities.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => updateShakeSosConfig({ sensitivity: s })}
                  className={`text-left px-3.5 py-2 rounded-2xl border text-xs transition-all cursor-pointer ${
                    shakeSos.sensitivity === s
                      ? 'border-[#CDB7FA] bg-[#F1E9FF] text-[#5B41A8] font-bold shadow-sm'
                      : 'border-[#EFE4EE] bg-white text-[#6E5F7E] hover:bg-[#FCE8F0]/40'
                  }`}
                >
                  <div>{SENSITIVITY_META[s].label}</div>
                  <div className="text-[10px] font-normal opacity-80">{SENSITIVITY_META[s].desc}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-bold text-[#6E5F7E]">Shakes Required</p>
            <div className="grid grid-cols-3 sm:grid-cols-1 gap-1.5">
              {shakeCounts.map((count) => (
                <button
                  key={count}
                  type="button"
                  onClick={() => updateShakeSosConfig({ requiredShakes: count })}
                  className={`px-3.5 py-2.5 rounded-2xl border text-xs font-bold transition-all cursor-pointer ${
                    shakeSos.requiredShakes === count
                      ? 'border-[#CDB7FA] bg-[#F1E9FF] text-[#5B41A8] shadow-sm'
                      : 'border-[#EFE4EE] bg-white text-[#6E5F7E] hover:bg-[#FCE8F0]/40'
                  }`}
                >
                  {count} shakes
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-bold text-[#6E5F7E]">Safety Countdown</p>
            <div className="grid grid-cols-3 sm:grid-cols-1 gap-1.5">
              {countdownOptions.map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => updateShakeSosConfig({ countdownSeconds: sec })}
                  className={`px-3.5 py-2.5 rounded-2xl border text-xs font-bold transition-all cursor-pointer ${
                    shakeSos.countdownSeconds === sec
                      ? 'border-[#CDB7FA] bg-[#F1E9FF] text-[#5B41A8] shadow-sm'
                      : 'border-[#EFE4EE] bg-white text-[#6E5F7E] hover:bg-[#FCE8F0]/40'
                  }`}
                >
                  {sec === 0 ? 'Instant (0s)' : `${sec}s cancel`}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Interactive test actions */}
      <div className="flex flex-wrap items-center gap-2.5 pt-1">
        <button
          type="button"
          onClick={simulateShakePulse}
          className="inline-flex items-center gap-1.5 rounded-full bg-white hover:bg-[#F1E9FF] border border-[#DFD2F8] px-4 py-2 text-xs font-bold text-[#5B41A8] transition-colors cursor-pointer"
        >
          <Vibrate className="w-3.5 h-3.5" />
          Simulate 1 Shake ({shakeSos.activeShakes}/{shakeSos.requiredShakes})
        </button>
        <button
          type="button"
          onClick={triggerShakeTestCountdown}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#FFDFDA] hover:bg-[#FFD0C8] border border-[#F7B9AF] px-4 py-2 text-xs font-bold text-[#A8273E] transition-colors cursor-pointer"
        >
          <AlertOctagon className="w-3.5 h-3.5" />
          Test Shake SOS Drill
        </button>
        {shakeSos.lastTriggeredAtIso && (
          <span className="text-[11px] font-semibold text-[#8A7B99] ml-auto">
            Last triggered: {new Date(shakeSos.lastTriggeredAtIso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </span>
        )}
      </div>
    </section>
  );
};
