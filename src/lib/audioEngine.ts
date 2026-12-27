import type { PhoneResponseMode } from '../types/app';

const SOS_AUDIO_URL = '/assets/aistudio/lazychillzone-air-raid-siren-225303_3fa984fe.mp3';

class SafeCircleAudioEngine {
  private alarmAudio: HTMLAudioElement | null = null;
  private alarmCtx: AudioContext | null = null;
  private alarmInterval: number | null = null;
  private micStream: MediaStream | null = null;
  private micCtx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private monitorTimer: number | null = null;
  private vibrationTimer: number | null = null;

  private scheduleTimers: number[] = [];

  /**
   * Fallback synthesized Android OS Emergency Alert / SOS tone (used only if the MP3 fails to load).
   */
  private playAndroidSosCycle(ctx: AudioContext, peakGain: number): number {
    const pattern: [number, number][] = [
      [165, 95],
      [165, 95],
      [165, 250],
      [380, 130],
      [380, 130],
      [380, 250],
      [165, 95],
      [165, 95],
      [165, 720],
    ];

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1850;
    filter.Q.value = 0.7;
    filter.connect(ctx.destination);

    let offsetSec = 0.02;
    for (const [durMs, gapMs] of pattern) {
      const start = ctx.currentTime + offsetSec;
      const dur = durMs / 1000;
      const end = start + dur;

      const oscLow = ctx.createOscillator();
      const oscHigh = ctx.createOscillator();
      const env = ctx.createGain();

      oscLow.type = 'sine';
      oscHigh.type = 'sine';
      oscLow.frequency.setValueAtTime(853, start);
      oscHigh.frequency.setValueAtTime(960, start);

      const attack = 0.012;
      const release = 0.022;
      env.gain.setValueAtTime(0.0001, start);
      env.gain.linearRampToValueAtTime(peakGain, start + attack);
      env.gain.setValueAtTime(peakGain, Math.max(start + attack, end - release));
      env.gain.exponentialRampToValueAtTime(0.0001, end);

      oscLow.connect(env);
      oscHigh.connect(env);
      env.connect(filter);

      oscLow.start(start);
      oscHigh.start(start);
      oscLow.stop(end + 0.01);
      oscHigh.stop(end + 0.01);

      offsetSec += (durMs + gapMs) / 1000;
    }

    return Math.round(offsetSec * 1000);
  }

  public triggerPhoneResponse(mode: PhoneResponseMode, volume = 0.85): void {
    this.stopPhoneResponse();
    if (mode === 'silent') return;

    if (mode === 'vibration' || mode === 'both') {
      const sosVibe = [165, 95, 165, 95, 165, 250, 380, 130, 380, 130, 380, 250, 165, 95, 165, 95, 165];
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate(sosVibe);
        this.vibrationTimer = window.setInterval(() => {
          navigator.vibrate(sosVibe);
        }, 3800);
      }
    }

    if (mode === 'alarm' || mode === 'both') {
      this.playSosAudioFile(volume, true);
    }
  }

  public previewSosTone(volume = 0.85, onEnded?: () => void): void {
    this.stopPhoneResponse();
    this.playSosAudioFile(volume, false, onEnded);
  }

  private playSosAudioFile(volume: number, loop: boolean, onEnded?: () => void): void {
    try {
      const audio = new Audio(SOS_AUDIO_URL);
      audio.loop = loop;
      audio.volume = Math.max(0.05, Math.min(1, volume));
      audio.preload = 'auto';
      this.alarmAudio = audio;

      if (!loop && onEnded) {
        audio.onended = () => {
          if (this.alarmAudio === audio) {
            this.alarmAudio = null;
          }
          onEnded();
        };
      }

      const fallbackOnce = () => {
        if (this.alarmAudio !== audio) return;
        this.alarmAudio = null;
        const cycleMs = this.startSynthesizedFallback(volume, loop);
        if (!loop && onEnded) {
          const t = window.setTimeout(() => {
            this.stopPhoneResponse();
            onEnded();
          }, cycleMs + 80);
          this.scheduleTimers.push(t);
        }
      };

      audio.onerror = fallbackOnce;
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch((err: unknown) => {
          const name = err instanceof Error ? err.name : '';
          // Only fall back on source/decode errors, not autoplay policy blocks
          if (name === 'NotSupportedError' || name === 'AbortError') {
            fallbackOnce();
          } else if (!loop && onEnded) {
            onEnded();
          }
        });
      }
    } catch {
      const cycleMs = this.startSynthesizedFallback(volume, loop);
      if (!loop && onEnded) {
        const t = window.setTimeout(() => {
          this.stopPhoneResponse();
          onEnded();
        }, cycleMs + 80);
        this.scheduleTimers.push(t);
      }
    }
  }

  private startSynthesizedFallback(volume: number, loop: boolean): number {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      this.alarmCtx = ctx;
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => undefined);
      }

      const peakGain = Math.max(0.06, Math.min(0.42, volume * 0.24));
      const cycleMs = this.playAndroidSosCycle(ctx, peakGain);

      if (loop) {
        this.alarmInterval = window.setInterval(() => {
          if (!this.alarmCtx || this.alarmCtx.state === 'closed') return;
          this.playAndroidSosCycle(this.alarmCtx, peakGain);
        }, cycleMs);
      }

      return cycleMs;
    } catch {
      return 3600;
    }
  }

  public stopPhoneResponse(): void {
    if (this.alarmAudio) {
      this.alarmAudio.onended = null;
      this.alarmAudio.onerror = null;
      try {
        this.alarmAudio.pause();
        this.alarmAudio.currentTime = 0;
      } catch {
        // ignore audio reset issues
      }
      this.alarmAudio = null;
    }
    if (this.alarmInterval !== null) {
      window.clearInterval(this.alarmInterval);
      this.alarmInterval = null;
    }
    for (const id of this.scheduleTimers) {
      window.clearTimeout(id);
    }
    this.scheduleTimers = [];
    if (this.vibrationTimer !== null) {
      window.clearInterval(this.vibrationTimer);
      this.vibrationTimer = null;
    }
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate(0);
    }
    if (this.alarmCtx) {
      this.alarmCtx.close().catch(() => undefined);
      this.alarmCtx = null;
    }
  }

  public playFakeRingtone(): () => void {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const ring = () => {
        if (ctx.state === 'closed') return;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(523.25, ctx.currentTime);
        osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.18);
        gain.gain.setValueAtTime(0.16, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.7);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.72);
      };
      ring();
      const id = window.setInterval(ring, 1900);
      return () => {
        window.clearInterval(id);
        ctx.close().catch(() => undefined);
      };
    } catch {
      return () => undefined;
    }
  }

  /**
   * Starts on-device acoustic monitoring via Web Audio API.
   * All audio buffers stay strictly in memory on the device and are never uploaded.
   * Returns a heuristic spectral confidence estimate representing the browser prototype
   * of the TensorFlow Lite YAMNet/custom distress classifier described in /native/.
   */
  public async startVoiceGuard(
    threshold: number,
    onSample: (metrics: { rmsDb: number; highFreqRatio: number; peakLabel: string; confidence: number }) => void,
    onDistressTrigger: (detectedClass: string, confidence: number) => void,
  ): Promise<void> {
    this.stopVoiceGuard();
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error('Microphone capture is not supported in this browser.');
    }
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
    this.micStream = stream;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.micCtx = new AudioCtx();
    const src = this.micCtx.createMediaStreamSource(stream);
    this.analyser = this.micCtx.createAnalyser();
    this.analyser.fftSize = 1024;
    this.analyser.smoothingTimeConstant = 0.65;
    src.connect(this.analyser);

    const freqData = new Uint8Array(this.analyser.frequencyBinCount);
    const timeData = new Uint8Array(this.analyser.fftSize);
    let sustainedFrames = 0;

    this.monitorTimer = window.setInterval(() => {
      if (!this.analyser) return;
      this.analyser.getByteFrequencyData(freqData);
      this.analyser.getByteTimeDomainData(timeData);

      let sumSq = 0;
      for (let i = 0; i < timeData.length; i += 1) {
        const centered = (timeData[i] - 128) / 128;
        sumSq += centered * centered;
      }
      const rms = Math.sqrt(sumSq / timeData.length);
      const rmsDb = Math.max(0, Math.min(100, Math.round(rms * 190)));

      // Split low/mid vs upper spectral energy (heuristic for screams / glass breaking transients)
      const highStart = Math.floor(freqData.length * 0.35);
      let lowSum = 0;
      let highSum = 0;
      for (let i = 0; i < freqData.length; i += 1) {
        if (i < highStart) lowSum += freqData[i];
        else highSum += freqData[i];
      }
      const avgLow = lowSum / Math.max(1, highStart);
      const avgHigh = highSum / Math.max(1, freqData.length - highStart);
      const highFreqRatio = Number((avgHigh / Math.max(1, avgLow + avgHigh)).toFixed(2));

      let peakLabel = 'Ambient / Quiet';
      let confidence = 0.08;

      if (rms > 0.28 && highFreqRatio > 0.56) {
        peakLabel = 'Possible Glass Breaking / Sharp Impact';
        confidence = Math.min(0.95, 0.55 + rms * 0.9);
      } else if (rms > 0.2 && highFreqRatio > 0.42) {
        peakLabel = 'Possible Scream / High-Pitch Distress';
        confidence = Math.min(0.94, 0.45 + rms * 1.15);
      } else if (rms > 0.14) {
        peakLabel = 'Elevated Vocal Activity';
        confidence = Math.min(0.55, 0.2 + rms * 0.8);
      }

      onSample({ rmsDb, highFreqRatio, peakLabel, confidence: Number(confidence.toFixed(2)) });

      if (confidence >= threshold) {
        sustainedFrames += 1;
        if (sustainedFrames >= 3) {
          sustainedFrames = 0;
          onDistressTrigger(peakLabel, Number(confidence.toFixed(2)));
        }
      } else {
        sustainedFrames = Math.max(0, sustainedFrames - 1);
      }
    }, 240);
  }

  public playCountdownBeep(urgent = false): void {
    try {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = urgent ? 1100 : 880;
      gain.gain.setValueAtTime(0.001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.28, ctx.currentTime + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.17);
      window.setTimeout(() => {
        ctx.close().catch(() => undefined);
      }, 240);
    } catch {
      // Ignore audio block if autoplay restricted
    }
  }

  public stopVoiceGuard(): void {
    if (this.monitorTimer !== null) {
      window.clearInterval(this.monitorTimer);
      this.monitorTimer = null;
    }
    if (this.micStream) {
      this.micStream.getTracks().forEach((track) => track.stop());
      this.micStream = null;
    }
    if (this.micCtx) {
      this.micCtx.close().catch(() => undefined);
      this.micCtx = null;
    }
    this.analyser = null;
  }
}

export const audioEngine = new SafeCircleAudioEngine();
