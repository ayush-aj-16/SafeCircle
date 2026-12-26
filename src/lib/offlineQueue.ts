import type { EmergencyAlertItem } from '../types/app';

const QUEUE_KEY = 'safecircle_offline_emergency_queue_v1';

export interface QueuedEmergencyEvent {
  localId: string;
  alert: EmergencyAlertItem;
  queuedAtIso: string;
  retryCount: number;
  smsPrepared: boolean;
  bluetoothRelayAttempted: boolean;
  lastError?: string;
}

export function loadOfflineQueue(): QueuedEmergencyEvent[] {
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveOfflineQueue(items: QueuedEmergencyEvent[]): void {
  try {
    localStorage.setItem(QUEUE_KEY, JSON.stringify(items.slice(0, 50)));
  } catch {
    // Storage quota or private mode
  }
}

export function enqueueOfflineEmergency(
  alert: EmergencyAlertItem,
  smsPrepared: boolean,
  bluetoothRelayAttempted: boolean,
): QueuedEmergencyEvent[] {
  const current = loadOfflineQueue();
  const next: QueuedEmergencyEvent[] = [
    {
      localId: `offline-${Date.now()}`,
      alert,
      queuedAtIso: new Date().toISOString(),
      retryCount: 0,
      smsPrepared,
      bluetoothRelayAttempted,
    },
    ...current,
  ];
  saveOfflineQueue(next);
  return next;
}

export function removeOfflineEmergency(localId: string): QueuedEmergencyEvent[] {
  const next = loadOfflineQueue().filter((item) => item.localId !== localId);
  saveOfflineQueue(next);
  return next;
}

export function buildSmsFallbackHref(
  phones: string[],
  lat: number,
  lng: number,
  triggerLabel: string,
): string {
  const recipients = phones.map((p) => p.replace(/[^\d+]/g, '')).filter(Boolean).join(',');
  const mapLink = `https://maps.google.com/?q=${lat.toFixed(5)},${lng.toFixed(5)}`;
  const body = encodeURIComponent(
    `SAFECIRCLE EMERGENCY (${triggerLabel}). Last GPS: ${lat.toFixed(5)}, ${lng.toFixed(5)}. Map: ${mapLink}`,
  );
  return `sms:${recipients}?body=${body}`;
}
