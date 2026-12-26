export interface SosCaptureStatus {
  rearActive: boolean;
  frontActive: boolean;
  micActive: boolean;
  recording: boolean;
  torchOn: boolean;
  torchSupported: boolean;
  darkSceneDetected: boolean;
  avgBrightness: number;
  error: string | null;
  recordedBlobUrl: string | null;
  durationSeconds: number;
}

export async function startCameraStream(
  facingMode: 'environment' | 'user',
  withAudio: boolean,
): Promise<MediaStream | null> {
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
    return null;
  }
  try {
    return await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: facingMode }, width: { ideal: 640 }, height: { ideal: 360 } },
      audio: withAudio,
    });
  } catch {
    if (withAudio) {
      // Retry video-only if mic permission was denied or busy
      try {
        return await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: facingMode }, width: { ideal: 640 }, height: { ideal: 360 } },
          audio: false,
        });
      } catch {
        return null;
      }
    }
    return null;
  }
}

export function measureVideoBrightness(video: HTMLVideoElement | null): number {
  if (!video || video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) {
    return 128;
  }
  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 18;
  const ctx = canvas.getContext('2d');
  if (!ctx) return 128;
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  let totalLuma = 0;
  const pixels = data.length / 4;
  for (let i = 0; i < data.length; i += 4) {
    totalLuma += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
  }
  return Math.round(totalLuma / Math.max(1, pixels));
}

export async function setStreamTorch(stream: MediaStream | null, enable: boolean): Promise<{ supported: boolean; active: boolean }> {
  if (!stream) return { supported: false, active: false };
  const videoTrack = stream.getVideoTracks()[0];
  if (!videoTrack) return { supported: false, active: false };
  const caps = (videoTrack.getCapabilities?.() || {}) as { torch?: boolean };
  if (!caps.torch) {
    return { supported: false, active: false };
  }
  try {
    await videoTrack.applyConstraints({
      advanced: [{ torch: enable } as MediaTrackConstraintSet],
    });
    return { supported: true, active: enable };
  } catch {
    return { supported: true, active: false };
  }
}

export function stopMediaStream(stream: MediaStream | null): void {
  if (!stream) return;
  stream.getTracks().forEach((track) => {
    try {
      track.stop();
    } catch {
      // ignore track stop error
    }
  });
}
