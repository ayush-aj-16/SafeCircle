export type HapticPattern = 'tap' | 'success' | 'warn' | 'sos';

const PATTERNS: Record<HapticPattern, number | number[]> = {
  tap: 15,
  success: [20, 40, 30],
  warn: [60, 40, 60],
  sos: [220, 90, 220, 90, 320],
};

export function isHapticsSupported(): boolean {
  return typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
}

export function triggerHaptic(pattern: HapticPattern = 'tap', enabled = true): boolean {
  if (!enabled || !isHapticsSupported()) return false;
  try {
    return navigator.vibrate(PATTERNS[pattern]);
  } catch {
    return false;
  }
}
