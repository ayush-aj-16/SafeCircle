/**
 * SAFECIRCLE React Native + TensorFlow Lite VoiceGuard Integration Blueprint
 *
 * Designed for physical Android/iOS companion builds (outside the Vite web preview).
 * - Uses on-device quantized TFLite audio classification (e.g., YAMNet / distress-tuned model).
 * - Raw PCM frames stay in RAM ring-buffers and are discarded after inference.
 * - Requires explicit RECORD_AUDIO consent before activation.
 */

export interface VoiceGuardConfig {
  threshold: number; // 0.0 - 1.0
  alertRadiusMeters: number; // default 1000m
  phoneResponse: 'vibration' | 'alarm' | 'both' | 'silent';
  monitoredClasses: string[];
}

export interface DistressDetectionEvent {
  detectedClass: string;
  confidence: number;
  timestampIso: string;
  rawAudioUploaded: false;
}

export const DEFAULT_VOICEGUARD_CONFIG: VoiceGuardConfig = {
  threshold: 0.72,
  alertRadiusMeters: 1000,
  phoneResponse: 'both',
  monitoredClasses: ['Screaming', 'Cries for help', 'Distress vocalization', 'Glass breaking'],
};

export function evaluateWindow(
  scores: Record<string, number>,
  config: VoiceGuardConfig = DEFAULT_VOICEGUARD_CONFIG,
): DistressDetectionEvent | null {
  for (const label of config.monitoredClasses) {
    const score = scores[label] ?? 0;
    if (score >= config.threshold) {
      return {
        detectedClass: label,
        confidence: Number(score.toFixed(3)),
        timestampIso: new Date().toISOString(),
        rawAudioUploaded: false,
      };
    }
  }
  return null;
}
