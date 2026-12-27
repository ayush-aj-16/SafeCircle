/**
 * Resolved GPS coordinate snapshot returned by {@link getCurrentCoordinates}.
 */
export interface CoordinatesResult {
  lat: number;
  lng: number;
  accuracyMeters: number | null;
  capturedAtIso: string;
}

/**
 * Friendly error codes produced by {@link getCurrentCoordinates}.
 */
export type GeolocationErrorCode =
  | 'UNSUPPORTED'
  | 'PERMISSION_DENIED'
  | 'POSITION_UNAVAILABLE'
  | 'TIMEOUT'
  | 'UNKNOWN';

/**
 * Typed error thrown by {@link getCurrentCoordinates} with a user-friendly message.
 */
export class GeolocationHelperError extends Error {
  public readonly code: GeolocationErrorCode;

  constructor(code: GeolocationErrorCode, message: string) {
    super(message);
    this.name = 'GeolocationHelperError';
    this.code = code;
  }
}

function mapGeolocationError(err: GeolocationPositionError): GeolocationHelperError {
  switch (err.code) {
    case 1:
      return new GeolocationHelperError(
        'PERMISSION_DENIED',
        'Location permission was denied. Please enable location access in your browser settings.',
      );
    case 2:
      return new GeolocationHelperError(
        'POSITION_UNAVAILABLE',
        'Your current location is unavailable right now. Please check GPS or network signal.',
      );
    case 3:
      return new GeolocationHelperError(
        'TIMEOUT',
        'Location request timed out. Please try again.',
      );
    default:
      return new GeolocationHelperError(
        'UNKNOWN',
        err.message || 'Unable to determine your current location.',
      );
  }
}

/**
 * Wraps `navigator.geolocation.getCurrentPosition` in a typed Promise with
 * friendly error handling for permission denied, timeout, and unavailable states.
 *
 * @param options - Optional browser `PositionOptions` overrides.
 * @returns Resolved {@link CoordinatesResult} containing latitude, longitude, accuracy, and ISO timestamp.
 * @throws {GeolocationHelperError} When geolocation is unsupported or fails.
 */
export function getCurrentCoordinates(options?: PositionOptions): Promise<CoordinatesResult> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(
        new GeolocationHelperError(
          'UNSUPPORTED',
          'Geolocation is not supported on this device or browser.',
        ),
      );
      return;
    }

    const resolvedOptions: PositionOptions = {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 15000,
      ...options,
    };

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracyMeters: Number.isFinite(position.coords.accuracy)
            ? Math.round(position.coords.accuracy)
            : null,
          capturedAtIso: new Date(position.timestamp || Date.now()).toISOString(),
        });
      },
      (error) => {
        reject(mapGeolocationError(error));
      },
      resolvedOptions,
    );
  });
}

/**
 * Formats latitude and longitude into a readable fixed-precision string.
 *
 * @param lat - Latitude in decimal degrees.
 * @param lng - Longitude in decimal degrees.
 * @param precision - Number of decimal places (defaults to 5).
 * @returns Formatted coordinate string (e.g. `"18.53080, 73.84750"`).
 */
export function formatCoordinates(lat: number, lng: number, precision = 5): string {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return 'Coordinates unavailable';
  }
  return `${lat.toFixed(precision)}, ${lng.toFixed(precision)}`;
}

/**
 * Builds a shareable Google Maps URL for the given latitude and longitude.
 *
 * @param lat - Latitude in decimal degrees.
 * @param lng - Longitude in decimal degrees.
 * @returns Google Maps link pointing to the coordinates, or an empty string if invalid.
 */
export function buildGoogleMapsUrl(lat: number, lng: number): string {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return '';
  }
  return `https://maps.google.com/?q=${lat.toFixed(5)},${lng.toFixed(5)}`;
}
