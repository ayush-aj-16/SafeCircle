export type ShakeSensitivity = 'gentle' | 'balanced' | 'firm';
export type ShakePermissionState = 'prompt' | 'granted' | 'denied' | 'unsupported';

export interface ShakeSosConfig {
  sensitivity: ShakeSensitivity;
  requiredShakes: 2 | 3 | 4;
  countdownSeconds: 0 | 3 | 5;
}

export interface ShakeTelemetry {
  currentForce: number;
  lastPeakForce: number;
  activeShakes: number;
  windowProgress: number;
}

export const SHAKE_STORAGE_KEY = 'safecircle_shake_sos_config_v1';

export const DEFAULT_SHAKE_CONFIG: ShakeSosConfig = {
  sensitivity: 'balanced',
  requiredShakes: 3,
  countdownSeconds: 3,
};

export const SENSITIVITY_THRESHOLDS: Record<ShakeSensitivity, number> = {
  gentle: 12.5,
  balanced: 17.5,
  firm: 23.5,
};

export const SENSITIVITY_META: Record<ShakeSensitivity, { label: string; desc: string }> = {
  gentle: { label: 'Gentle', desc: 'Lower force (easier one-hand shake)' },
  balanced: { label: 'Balanced', desc: 'Recommended for daily commutes' },
  firm: { label: 'Firm', desc: 'Stronger shake (reduces pocket false triggers)' },
};

const MIN_PEAK_GAP_MS = 230;
const SHAKE_WINDOW_MS = 2400;
const COOLDOWN_MS = 10000;

export function loadShakeConfig(): ShakeSosConfig {
  try {
    const raw = localStorage.getItem(SHAKE_STORAGE_KEY);
    if (!raw) return DEFAULT_SHAKE_CONFIG;
    const parsed = JSON.parse(raw) as Partial<ShakeSosConfig>;
    const sensitivity: ShakeSensitivity =
      parsed.sensitivity === 'gentle' || parsed.sensitivity === 'balanced' || parsed.sensitivity === 'firm'
        ? parsed.sensitivity
        : DEFAULT_SHAKE_CONFIG.sensitivity;
    const requiredShakes: 2 | 3 | 4 =
      parsed.requiredShakes === 2 || parsed.requiredShakes === 3 || parsed.requiredShakes === 4
        ? parsed.requiredShakes
        : DEFAULT_SHAKE_CONFIG.requiredShakes;
    const countdownSeconds: 0 | 3 | 5 =
      parsed.countdownSeconds === 0 || parsed.countdownSeconds === 3 || parsed.countdownSeconds === 5
        ? parsed.countdownSeconds
        : DEFAULT_SHAKE_CONFIG.countdownSeconds;
    return { sensitivity, requiredShakes, countdownSeconds };
  } catch {
    return DEFAULT_SHAKE_CONFIG;
  }
}

export function saveShakeConfig(config: ShakeSosConfig): void {
  try {
    localStorage.setItem(SHAKE_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // ignore storage quota errors
  }
}

export function isDeviceMotionSupported(): boolean {
  return typeof window !== 'undefined' && 'DeviceMotionEvent' in window;
}

export function needsMotionPermissionPrompt(): boolean {
  if (typeof window === 'undefined' || !('DeviceMotionEvent' in window)) return false;
  const dme = window.DeviceMotionEvent as unknown as {
    requestPermission?: () => Promise<'granted' | 'denied'>;
  };
  return typeof dme.requestPermission === 'function';
}

export async function requestMotionPermission(): Promise<ShakePermissionState> {
  if (!isDeviceMotionSupported()) return 'unsupported';
  const dme = window.DeviceMotionEvent as unknown as {
    requestPermission?: () => Promise<'granted' | 'denied'>;
  };
  if (typeof dme.requestPermission !== 'function') {
    return 'granted';
  }
  try {
    const result = await dme.requestPermission();
    return result === 'granted' ? 'granted' : 'denied';
  } catch {
    return 'denied';
  }
}

export class ShakeDetector {
  private shakeTimestamps: number[] = [];
  private lastPeakAt = 0;
  private lastTriggerAt = 0;
  private lastX: number | null = null;
  private lastY: number | null = null;
  private lastZ: number | null = null;
  private peakForce = 0;

  public reset(): void {
    this.shakeTimestamps = [];
    this.lastPeakAt = 0;
    this.lastX = null;
    this.lastY = null;
    this.lastZ = null;
    this.peakForce = 0;
  }

  public getActiveShakes(now = Date.now()): number {
    this.shakeTimestamps = this.shakeTimestamps.filter((ts) => now - ts <= SHAKE_WINDOW_MS);
    return this.shakeTimestamps.length;
  }

  /**
   * Computes motion delta force (m/s^2) from a DeviceMotionEvent.
   * Prefers gravity-compensated `acceleration`, falling back to axis deltas on
   * `accelerationIncludingGravity` so stationary gravity never causes false alarms.
   */
  public extractForce(event: DeviceMotionEvent): number {
    const linear = event.acceleration;
    if (linear && (linear.x !== null || linear.y !== null || linear.z !== null)) {
      const mag = Math.sqrt((linear.x || 0) ** 2 + (linear.y || 0) ** 2 + (linear.z || 0) ** 2);
      return Number(mag.toFixed(1));
    }

    const withGravity = event.accelerationIncludingGravity;
    if (!withGravity) return 0;
    const x = withGravity.x || 0;
    const y = withGravity.y || 0;
    const z = withGravity.z || 0;

    if (this.lastX === null || this.lastY === null || this.lastZ === null) {
      this.lastX = x;
      this.lastY = y;
      this.lastZ = z;
      return 0;
    }

    const dx = x - this.lastX;
    const dy = y - this.lastY;
    const dz = z - this.lastZ;
    this.lastX = x;
    this.lastY = y;
    this.lastZ = z;

    const deltaMag = Math.sqrt(dx * dx + dy * dy + dz * dz);
    return Number(deltaMag.toFixed(1));
  }

  /**
   * Registers a measured force value and reports whether the configured
   * multi-shake gesture completed.
   */
  public registerForce(
    force: number,
    config: ShakeSosConfig,
    now = Date.now(),
  ): { triggered: boolean; telemetry: ShakeTelemetry } {
    this.peakForce = Math.max(this.peakForce * 0.96, force);
    this.shakeTimestamps = this.shakeTimestamps.filter((ts) => now - ts <= SHAKE_WINDOW_MS);

    const threshold = SENSITIVITY_THRESHOLDS[config.sensitivity];
    const inCooldown = now - this.lastTriggerAt < COOLDOWN_MS;
    const canCountPeak = now - this.lastPeakAt >= MIN_PEAK_GAP_MS;

    let triggered = false;
    if (!inCooldown && canCountPeak && force >= threshold) {
      this.lastPeakAt = now;
      this.shakeTimestamps.push(now);
      if (this.shakeTimestamps.length >= config.requiredShakes) {
        triggered = true;
        this.lastTriggerAt = now;
        this.shakeTimestamps = [];
      }
    }

    const activeShakes = this.shakeTimestamps.length;
    const newest = this.shakeTimestamps[this.shakeTimestamps.length - 1];
    const windowProgress = newest ? Math.max(0, 1 - (now - newest) / SHAKE_WINDOW_MS) : 0;

    return {
      triggered,
      telemetry: {
        currentForce: Number(force.toFixed(1)),
        lastPeakForce: Number(this.peakForce.toFixed(1)),
        activeShakes,
        windowProgress,
      },
    };
  }

  /**
   * Simulates a single deliberate shake above the current sensitivity threshold.
   */
  public simulatePulse(config: ShakeSosConfig, now = Date.now()): { triggered: boolean; telemetry: ShakeTelemetry } {
    const simulatedForce = SENSITIVITY_THRESHOLDS[config.sensitivity] + 3.2;
    this.lastPeakAt = 0; // allow rapid taps when testing on desktop
    this.lastTriggerAt = 0;
    return this.registerForce(simulatedForce, config, now);
  }
}
