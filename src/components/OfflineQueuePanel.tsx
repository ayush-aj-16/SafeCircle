import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  MapPin,
  RefreshCw,
  Trash2,
  WifiOff,
} from 'lucide-react';
import {
  clearQueuedAlerts,
  getQueuedAlerts,
  removeQueuedAlert,
  type QueuedAlert,
  type QueuedAlertKind,
} from '../utils/offlineQueue';
import { formatRelativeTime, getConnectionLabel } from '../utils/safetyHelpers';

export interface OfflineQueuePanelProps {
  /** Optional external callback when the user clicks Refresh / Sync. */
  onRefresh?: (alerts: QueuedAlert[]) => void;
  /** Optional custom heading title. */
  title?: string;
}

const KIND_LABELS: Record<QueuedAlertKind, string> = {
  sos: 'Manual SOS',
  safety_checkin: 'Safety Check-In',
  voiceguard: 'VoiceGuard AI',
  shake_sos: 'Shake SOS',
};

const KIND_BADGE_STYLES: Record<QueuedAlertKind, string> = {
  sos: 'bg-[#FFDFDA] text-[#9C3325] border-[#F5B7AC]',
  safety_checkin: 'bg-[#E4F5EA] text-[#1E5C41] border-[#8AD1AE]',
  voiceguard: 'bg-[#F5EFFF] text-[#5B41A8] border-[#DFD2FF]',
  shake_sos: 'bg-[#FFF1D9] text-[#6B4B16] border-[#F3D5A3]',
};

/**
 * Self-contained panel for inspecting and managing offline-queued SOS alerts
 * and safety check-ins stored via `offlineQueue.ts`.
 */
export const OfflineQueuePanel: React.FC<OfflineQueuePanelProps> = ({
  onRefresh,
  title = 'Offline Alert Queue',
}) => {
  const [alerts, setAlerts] = useState<QueuedAlert[]>(() => getQueuedAlerts());
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  const syncFromStorage = useCallback(() => {
    const latest = getQueuedAlerts();
    setAlerts(latest);
    if (latest.length === 0) {
      setConfirmClearAll(false);
    }
    onRefresh?.(latest);
  }, [onRefresh]);

  useEffect(() => {
    syncFromStorage();

    const handleOnline = () => {
      setIsOnline(true);
      syncFromStorage();
    };
    const handleOffline = () => {
      setIsOnline(false);
      syncFromStorage();
    };
    const handleStorage = () => {
      syncFromStorage();
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('storage', handleStorage);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('storage', handleStorage);
    };
  }, [syncFromStorage]);

  const handleRemove = (id: string) => {
    const remaining = removeQueuedAlert(id);
    setAlerts(remaining);
    if (remaining.length === 0) {
      setConfirmClearAll(false);
    }
  };

  const handleConfirmClearAll = () => {
    clearQueuedAlerts();
    setAlerts([]);
    setConfirmClearAll(false);
  };

  return (
    <section
      aria-label={title}
      className="pastel-card p-5 sm:p-6 space-y-4 border border-[#EFE4EE]"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-base sm:text-lg font-bold text-[#493B59] flex items-center gap-2">
              <WifiOff className="w-4 h-4 text-[#C2781A]" />
              {title} ({alerts.length})
            </h2>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                isOnline
                  ? 'bg-[#E4F5EA] text-[#1E5C41] border-[#8AD1AE]'
                  : 'bg-[#FFF1D9] text-[#6B4B16] border-[#F3D5A3]'
              }`}
            >
              {getConnectionLabel(isOnline)}
            </span>
          </div>
          <p className="text-xs text-[#6E5F7E]">
            SOS alerts and check-ins saved locally while offline, ready for sync or review.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={syncFromStorage}
            aria-label="Refresh offline alert queue"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white border border-[#EFE4EE] text-xs font-bold text-[#493B59] hover:bg-[#FAF7FC] cursor-pointer transition"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>

          {alerts.length > 0 && !confirmClearAll && (
            <button
              type="button"
              onClick={() => setConfirmClearAll(true)}
              aria-label="Clear all queued offline alerts"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#FFDFDA] border border-[#F5B7AC] text-xs font-bold text-[#9C3325] hover:brightness-97 cursor-pointer transition"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear All
            </button>
          )}

          {alerts.length > 0 && confirmClearAll && (
            <div className="inline-flex items-center gap-1.5 bg-[#FFF5F0] border border-[#F5B7AC] rounded-full p-1">
              <button
                type="button"
                onClick={handleConfirmClearAll}
                aria-label="Confirm clearing all queued alerts"
                className="px-3 py-1 rounded-full bg-[#E64560] text-white text-[11px] font-bold cursor-pointer"
              >
                Confirm Clear All
              </button>
              <button
                type="button"
                onClick={() => setConfirmClearAll(false)}
                aria-label="Cancel clearing all queued alerts"
                className="px-3 py-1 rounded-full bg-white text-[#6E5F7E] text-[11px] font-bold border border-[#EFE4EE] cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Empty State or Queue List */}
      {alerts.length === 0 ? (
        <div className="rounded-3xl bg-[#FAF7FC] border border-[#EFE4EE] p-8 text-center space-y-2">
          <div className="mx-auto w-11 h-11 rounded-2xl bg-[#E4F5EA] border border-[#8AD1AE] flex items-center justify-center text-[#2D8A64]">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <p className="font-display text-sm font-semibold text-[#493B59]">
            Offline queue is empty
          </p>
          <p className="text-xs text-[#6E5F7E] max-w-md mx-auto">
            No pending offline SOS alerts or safety check-ins are waiting in local storage.
          </p>
        </div>
      ) : (
        <ul className="space-y-3" aria-label="Queued offline alerts">
          {alerts.map((alert) => {
            const hasCoords =
              typeof alert.location.lat === 'number' &&
              typeof alert.location.lng === 'number';
            const mapsUrl = hasCoords
              ? `https://maps.google.com/?q=${alert.location.lat!.toFixed(5)},${alert.location.lng!.toFixed(5)}`
              : null;

            return (
              <li
                key={alert.id}
                className="rounded-2xl border border-[#EFE4EE] bg-white p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                        KIND_BADGE_STYLES[alert.kind]
                      }`}
                    >
                      {KIND_LABELS[alert.kind]}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#FFF8EB] text-[#6B4B16] border border-[#F3D5A3]">
                      Queued Offline
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] text-[#8A7B99]">
                      <Clock className="w-3 h-3" />
                      {formatRelativeTime(alert.queuedAtIso)}
                    </span>
                  </div>

                  <p className="text-xs text-[#493B59] leading-relaxed font-medium">
                    {alert.note}
                  </p>

                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#6E5F7E]">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-[#2D8A64]" />
                      {alert.location.label}
                    </span>
                    {hasCoords && (
                      <span className="font-mono tabular-nums text-[#8A7B99]">
                        ({alert.location.lat!.toFixed(5)}, {alert.location.lng!.toFixed(5)})
                      </span>
                    )}
                    {mapsUrl && (
                      <a
                        href={mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Open queued alert location in Google Maps for ${alert.location.label}`}
                        className="inline-flex items-center gap-1 font-bold text-[#6F53C4] hover:underline"
                      >
                        Open Maps
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleRemove(alert.id)}
                  aria-label={`Remove queued ${KIND_LABELS[alert.kind]} alert from ${formatRelativeTime(alert.queuedAtIso)}`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-[#EFE4EE] bg-[#FAF7FC] text-xs font-bold text-[#8A7B99] hover:text-[#E64560] hover:bg-[#FFDFDA] hover:border-[#F5B7AC] cursor-pointer transition shrink-0 self-start"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Remove
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
};

export default OfflineQueuePanel;
