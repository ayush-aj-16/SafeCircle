/**
 * Coordinates for a safety location payload.
 */
export interface SosLocationInput {
  lat?: number | null;
  lng?: number | null;
  label?: string | null;
}

/**
 * Input options for building a standardized SOS alert payload.
 */
export interface BuildSosPayloadInput {
  userId?: string | null;
  location?: SosLocationInput | null;
  note?: string | null;
}

/**
 * Standardized SOS payload object with safe defaults and ISO timestamp.
 */
export interface SosPayload {
  userId: string;
  triggerType: 'manual_sos';
  status: 'active';
  location: {
    lat: number | null;
    lng: number | null;
    label: string;
    mapsUrl: string | null;
  };
  note: string;
  createdAtIso: string;
}

/**
 * Formats a date input into a concise relative time string such as
 * "Just now", "2m ago", "1h ago", or "3d ago".
 *
 * @param dateInput - Date instance, ISO string, or epoch timestamp in milliseconds.
 * @returns Human-readable relative time label.
 */
export function formatRelativeTime(dateInput: string | number | Date): string {
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
  const timestamp = date.getTime();
  if (Number.isNaN(timestamp)) {
    return 'Unknown time';
  }

  const diffSeconds = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (diffSeconds < 60) {
    return 'Just now';
  }

  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) {
    return `${diffMinutes}m ago`;
  }

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) {
    return `${diffHours}h ago`;
  }

  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}d ago`;
}

/**
 * Validates a 10-digit Indian mobile number after stripping spaces, dashes,
 * parentheses, and an optional leading +91, 91, or 0 prefix.
 *
 * @param phone - Raw phone number string entered by the user.
 * @returns True if the normalized number is a valid 10-digit Indian mobile number.
 */
export function isValidIndianPhone(phone: string): boolean {
  if (typeof phone !== 'string') {
    return false;
  }

  let normalized = phone.replace(/[\s\-()]/g, '').trim();
  if (normalized.startsWith('+91')) {
    normalized = normalized.slice(3);
  } else if (normalized.startsWith('91') && normalized.length === 12) {
    normalized = normalized.slice(2);
  } else if (normalized.startsWith('0') && normalized.length === 11) {
    normalized = normalized.slice(1);
  }

  return /^[6-9]\d{9}$/.test(normalized);
}

/**
 * Builds a clean, timestamped SOS alert payload with safe defaults for missing fields.
 *
 * @param params - User identifier, optional location coordinates/label, and optional note.
 * @returns Normalized SOS payload ready for dispatch or queueing.
 */
export function buildSosPayload({
  userId,
  location,
  note,
}: BuildSosPayloadInput): SosPayload {
  const lat =
    typeof location?.lat === 'number' && Number.isFinite(location.lat)
      ? location.lat
      : null;
  const lng =
    typeof location?.lng === 'number' && Number.isFinite(location.lng)
      ? location.lng
      : null;
  const label = location?.label?.trim() || 'Location unavailable';
  const mapsUrl =
    lat !== null && lng !== null
      ? `https://maps.google.com/?q=${lat.toFixed(5)},${lng.toFixed(5)}`
      : null;

  return {
    userId: userId?.trim() || 'anonymous',
    triggerType: 'manual_sos',
    status: 'active',
    location: {
      lat,
      lng,
      label,
      mapsUrl,
    },
    note: note?.trim() || 'Emergency SOS triggered by user.',
    createdAtIso: new Date().toISOString(),
  };
}

/**
 * Returns a readable network connection status label for SafeCircle UI indicators.
 *
 * @param isOnline - Current browser/app connectivity state.
 * @returns Human-readable connection status text.
 */
export function getConnectionLabel(isOnline: boolean): string {
  return isOnline
    ? 'Online — Live alerts active'
    : 'Offline — Alerts queued locally';
}
