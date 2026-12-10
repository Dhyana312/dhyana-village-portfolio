/**
 * Audio engine for continuous forest ambience background MP3
 * and smooth, light Web Audio chimes & gentle footsteps.
 */
class CozySoundEngine {
  private ctx: AudioContext | null = null;
  private bus: AudioNode | null = null;
  private forestAudio: HTMLAudioElement | null = null;
  private enabled = true;
  private ambienceRequested = false;
  private forestPlayInFlight = false;
  private fadeFrameId: number | null = null;
  private unlockListenersAttached = false;
  private stepToggle = 0;

  constructor() {
    if (typeof window !== 'undefined') {
      // Begin downloading & buffering forest ambience immediately at boot for minimal latency.
      this.ensureForestAudio();
    }
  }

  private ensureAudioGraph(): { ctx: AudioContext; bus: AudioNode } | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      const lowpass = this.ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = 920;
      lowpass.Q.value = 0.65;
      lowpass.connect(this.ctx.destination);
      this.bus = lowpass;
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {
        // Ignore until user gesture resumes AudioContext
      });
    }

    return this.bus ? { ctx: this.ctx, bus: this.bus } : null;
  }

  private ensureForestAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined') return null;
    if (!this.forestAudio) {
      const audio = new Audio('/sounds/forest-ambience.mp3');
      audio.loop = true;
      audio.volume = 0.42;
      audio.preload = 'auto';
      audio.load();
      this.forestAudio = audio;
    }
    return this.forestAudio;
  }

  private cancelForestFade(): void {
    if (this.fadeFrameId !== null && typeof window !== 'undefined') {
      window.cancelAnimationFrame(this.fadeFrameId);
      this.fadeFrameId = null;
    }
  }

  private fadeForestVolume(targetVolume: number, durationMs: number): void {
    const forest = this.forestAudio;
    if (!forest || typeof window === 'undefined') return;
    this.cancelForestFade();
    const clampedTarget = Math.max(0, Math.min(1, targetVolume));
    if (durationMs <= 0) {
      forest.volume = clampedTarget;
      return;
    }
    const startVolume = forest.volume;
    const startTime = performance.now();
    const step = (now: number) => {
      if (!this.forestAudio || !this.enabled) {
        this.fadeFrameId = null;
        return;
      }
      const progress = Math.min(1, (now - startTime) / durationMs);
      this.forestAudio.volume = startVolume + (clampedTarget - startVolume) * progress;
      if (progress < 1) {
        this.fadeFrameId = window.requestAnimationFrame(step);
      } else {
        this.fadeFrameId = null;
      }
    };
    this.fadeFrameId = window.requestAnimationFrame(step);
  }

  public unlockAndPlayFromGesture = (ev?: Event): void => {
    if (
      ev?.target instanceof Element &&
      ev.target.closest('[data-sound-toggle="true"]')
    ) {
      return;
    }

    if (!this.enabled) {
      this.detachUnlockListeners();
      return;
    }

    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }

    if (this.ambienceRequested) {
      this.playForestAudioElement();
    }
  };

  private attachUnlockListeners(): void {
    if (typeof window === 'undefined' || this.unlockListenersAttached) return;
    this.unlockListenersAttached = true;
    window.addEventListener('pointerdown', this.unlockAndPlayFromGesture, {
      capture: true,
      passive: true,
    });
    window.addEventListener('pointerup', this.unlockAndPlayFromGesture, {
      capture: true,
      passive: true,
    });
    window.addEventListener('mousedown', this.unlockAndPlayFromGesture, {
      capture: true,
      passive: true,
    });
    window.addEventListener('click', this.unlockAndPlayFromGesture, {
      capture: true,
      passive: true,
    });
    window.addEventListener('touchstart', this.unlockAndPlayFromGesture, {
      capture: true,
      passive: true,
    });
    window.addEventListener('touchend', this.unlockAndPlayFromGesture, {
      capture: true,
      passive: true,
    });
    window.addEventListener('keydown', this.unlockAndPlayFromGesture, {
      capture: true,
      passive: true,
    });
    window.addEventListener('wheel', this.unlockAndPlayFromGesture, {
      capture: true,
      passive: true,
    });
  }

  private detachUnlockListeners(): void {
    if (typeof window === 'undefined' || !this.unlockListenersAttached) return;
    this.unlockListenersAttached = false;
    window.removeEventListener('pointerdown', this.unlockAndPlayFromGesture, { capture: true });
    window.removeEventListener('pointerup', this.unlockAndPlayFromGesture, { capture: true });
    window.removeEventListener('mousedown', this.unlockAndPlayFromGesture, { capture: true });
    window.removeEventListener('click', this.unlockAndPlayFromGesture, { capture: true });
    window.removeEventListener('touchstart', this.unlockAndPlayFromGesture, { capture: true });
    window.removeEventListener('touchend', this.unlockAndPlayFromGesture, { capture: true });
    window.removeEventListener('keydown', this.unlockAndPlayFromGesture, { capture: true });
    window.removeEventListener('wheel', this.unlockAndPlayFromGesture, { capture: true });
  }

  private playForestAudioElement(): void {
    const forest = this.ensureForestAudio();
    if (!forest || !this.enabled) return;
    if (!forest.paused) {
      if (forest.muted) {
        forest.muted = false;
      }
      if (forest.volume < 0.4) {
        this.fadeForestVolume(0.42, 350);
      }
      this.detachUnlockListeners();
      return;
    }

    if (this.forestPlayInFlight) return;
    this.forestPlayInFlight = true;
    forest.muted = false;
    forest.volume = 0.04;
    void forest
      .play()
      .then(() => {
        this.forestPlayInFlight = false;
        this.fadeForestVolume(0.42, 420);
        this.detachUnlockListeners();
      })
      .catch(() => {
        this.forestPlayInFlight = false;
        if (this.enabled) {
          forest.volume = 0.42;
          this.attachUnlockListeners();
        }
      });
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public startAmbience(): void {
    this.ambienceRequested = true;
    if (!this.enabled) return;
    this.playForestAudioElement();
  }

  public setEnabled(next: boolean): void {
    this.enabled = next;

    if (next) {
      this.ambienceRequested = true;
      this.playForestAudioElement();
    } else {
      this.cancelForestFade();
      this.forestPlayInFlight = false;
      this.detachUnlockListeners();
      this.forestAudio?.pause();
    }
  }

  public teardown(): void {
    this.cancelForestFade();
    this.ambienceRequested = false;
    this.forestPlayInFlight = false;
    this.detachUnlockListeners();
    this.forestAudio?.pause();
  }

  private playWarmVoice(
    freq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    attack = 0.02
  ) {
    if (!this.enabled) return;
    const graph = this.ensureAudioGraph();
    if (!graph) return;
    const { ctx, bus } = graph;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(bus);
    osc.start(now);
    osc.stop(now + duration + 0.05);
  }

  /** Smooth, light pastel two-note chime when opening any cottage or card popup. */
  public playPopupChime(): void {
    if (!this.enabled) return;
    this.playWarmVoice(587.33, 0.22, 'sine', 0.048, 0.025);
    window.setTimeout(() => {
      this.playWarmVoice(783.99, 0.3, 'sine', 0.04, 0.03);
    }, 65);
  }

  public playStep(): void {
    this.stepToggle = (this.stepToggle + 1) % 2;
    const pitch = 190 + this.stepToggle * 24;
    this.playWarmVoice(pitch, 0.075, 'triangle', 0.028, 0.01);
  }

  public playHouseChime(): void {
    this.playPopupChime();
  }

  public playStarCollect(): void {
    this.playPopupChime();
  }

  public playCuteChirp(): void {
    this.playWarmVoice(440.0, 0.14, 'sine', 0.038, 0.015);
    window.setTimeout(() => {
      this.playWarmVoice(523.25, 0.18, 'sine', 0.035, 0.015);
    }, 70);
  }
}

export const soundEngine = new CozySoundEngine();
