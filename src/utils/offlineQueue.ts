const OFFLINE_ALERTS_STORAGE_KEY = 'safecircle_offline_alerts_queue_v1';

/**
 * Supported alert kinds that can be queued locally while offline.
 */
export type QueuedAlertKind = 'sos' | 'safety_checkin' | 'voiceguard' | 'shake_sos';

/**
 * Location metadata attached to a queued offline alert.
 */
export interface QueuedAlertLocation {
  lat?: number | null;
  lng?: number | null;
  label?: string | null;
}

/**
 * Input payload accepted by {@link enqueueAlert}.
 */
export interface QueuedAlertInput {
  id?: string;
  kind?: QueuedAlertKind;
  userId?: string;
  note?: string;
  location?: QueuedAlertLocation | null;
  metadata?: Record<string, unknown>;
}

/**
 * Persisted offline alert record stored in `localStorage`.
 */
export interface QueuedAlert {
  id: string;
  kind: QueuedAlertKind;
  userId: string;
  note: string;
  location: {
    lat: number | null;
    lng: number | null;
    label: string;
  };
  metadata?: Record<string, unknown>;
  queuedAtIso: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isValidQueuedAlert(value: unknown): value is QueuedAlert {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === 'string' &&
    value.id.length > 0 &&
    typeof value.kind === 'string' &&
    typeof value.userId === 'string' &&
    typeof value.note === 'string' &&
    typeof value.queuedAtIso === 'string' &&
    isRecord(value.location)
  );
}

function persistQueue(alerts: QueuedAlert[]): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(OFFLINE_ALERTS_STORAGE_KEY, JSON.stringify(alerts));
  } catch {
    // Ignore storage quota or private-browsing write errors
  }
}

/**
 * Reads all queued offline SOS alerts and safety check-ins from `localStorage`.
 * Safely handles missing storage, malformed JSON, and unexpected data shapes.
 *
 * @returns Array of valid queued alert items in FIFO order.
 */
export function getQueuedAlerts(): QueuedAlert[] {
  if (typeof window === 'undefined' || !window.localStorage) {
    return [];
  }

  try {
    const raw = window.localStorage.getItem(OFFLINE_ALERTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidQueuedAlert);
  } catch {
    return [];
  }
}

/**
 * Appends a new SOS alert or safety check-in payload to the `localStorage` offline queue.
 *
 * @param payload - Alert details to queue while offline.
 * @returns The normalized {@link QueuedAlert} item that was persisted.
 */
export function enqueueAlert(payload: QueuedAlertInput): QueuedAlert {
  const lat =
    typeof payload.location?.lat === 'number' && Number.isFinite(payload.location.lat)
      ? payload.location.lat
      : null;
  const lng =
    typeof payload.location?.lng === 'number' && Number.isFinite(payload.location.lng)
      ? payload.location.lng
      : null;

  const entry: QueuedAlert = {
    id: payload.id?.trim() || `oq-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    kind: payload.kind ?? 'sos',
    userId: payload.userId?.trim() || 'anonymous',
    note: payload.note?.trim() || 'Queued offline alert.',
    location: {
      lat,
      lng,
      label: payload.location?.label?.trim() || 'Location unavailable',
    },
    ...(payload.metadata ? { metadata: payload.metadata } : {}),
    queuedAtIso: new Date().toISOString(),
  };

  const current = getQueuedAlerts();
  const next = [...current, entry];
  persistQueue(next);
  return entry;
}

/**
 * Removes a single queued alert by its `id` from `localStorage`.
 *
 * @param id - Unique identifier of the queued alert to remove.
 * @returns The remaining queued alerts after removal.
 */
export function removeQueuedAlert(id: string): QueuedAlert[] {
  const next = getQueuedAlerts().filter((item) => item.id !== id);
  persistQueue(next);
  return next;
}

/**
 * Clears all queued offline alerts from `localStorage`.
 */
export function clearQueuedAlerts(): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.removeItem(OFFLINE_ALERTS_STORAGE_KEY);
  } catch {
    // Ignore storage access errors
  }
}
