/**
 * Audio engine combining the loading chime WAV, forest ambience background MP3,
 * and smooth, light Web Audio chimes & gentle footsteps.
 */
class CozySoundEngine {
  private ctx: AudioContext | null = null;
  private bus: AudioNode | null = null;
  private loadingAudio: HTMLAudioElement | null = null;
  private forestAudio: HTMLAudioElement | null = null;
  private enabled = true;
  private isCurrentlyLoading = false;
  private loadingSoundDelivered = false;
  private pendingLoadingChime = false;
  private forestUnlocked = false;
  private loadingPlayInFlight = false;
  private forestPlayInFlight = false;
  private fadeFrameId: number | null = null;
  private awaitingGesture = false;
  private unlockListenersAttached = false;
  private gestureListeners = new Set<(awaiting: boolean) => void>();
  private stepToggle = 0;

  constructor() {
    if (typeof window !== 'undefined') {
      // Begin downloading & buffering both tracks immediately at boot so reload playback has zero cold fetch delay.
      this.ensureLoadingAudio();
      this.ensureForestAudio();
    }
  }

  private setAwaitingGesture(next: boolean): void {
    if (this.awaitingGesture === next) return;
    this.awaitingGesture = next;
    for (const cb of this.gestureListeners) {
      cb(next);
    }
  }

  public subscribeAwaitingGesture(cb: (awaiting: boolean) => void): () => void {
    this.gestureListeners.add(cb);
    cb(this.awaitingGesture);
    return () => {
      this.gestureListeners.delete(cb);
    };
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

  private ensureLoadingAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined') return null;
    if (!this.loadingAudio) {
      const audio = new Audio('/sounds/loading-chime.wav');
      audio.volume = 0.55;
      audio.preload = 'auto';
      audio.load();
      this.loadingAudio = audio;
    }
    return this.loadingAudio;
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

  /**
   * Keep forestAudio silently running while loading chime plays after a user gesture,
   * so finishLoadingSound unmutes and fades in instantaneously with zero browser re-block or delay.
   */
  private unlockForestSilently(audio: HTMLAudioElement | null): void {
    if (!audio || !audio.paused || this.forestPlayInFlight) return;
    this.forestPlayInFlight = true;
    this.cancelForestFade();
    audio.muted = true;
    audio.volume = 0;
    void audio
      .play()
      .then(() => {
        this.forestPlayInFlight = false;
        this.forestUnlocked = true;
        if (!this.isCurrentlyLoading && this.enabled) {
          if (audio.readyState >= 1) audio.currentTime = 0;
          audio.muted = false;
          this.fadeForestVolume(0.42, 420);
        }
      })
      .catch(() => {
        this.forestPlayInFlight = false;
        audio.muted = false;
        audio.volume = 0.42;
      });
  }

  public unlockAndPlayFromGesture = (ev?: Event): void => {
    if (
      ev?.target instanceof Element &&
      ev.target.closest('[data-sound-toggle="true"]')
    ) {
      return;
    }

    if (!this.enabled) {
      this.setAwaitingGesture(false);
      this.detachUnlockListeners();
      return;
    }

    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }

    if (!this.loadingSoundDelivered && (this.isCurrentlyLoading || this.pendingLoadingChime)) {
      this.playLoadingAudioElement();
    }

    if (this.isCurrentlyLoading) {
      if (!this.forestUnlocked) {
        this.unlockForestSilently(this.ensureForestAudio());
      }
      return;
    }

    this.playForestAudioElement();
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

  private playLoadingAudioElement(): void {
    const loading = this.ensureLoadingAudio();
    if (!loading || !this.enabled || this.loadingSoundDelivered || this.loadingPlayInFlight) {
      return;
    }
    this.loadingPlayInFlight = true;
    this.loadingSoundDelivered = true;
    this.pendingLoadingChime = false;
    if (loading.readyState >= 1) {
      loading.currentTime = 0;
    }
    void loading
      .play()
      .then(() => {
        this.loadingPlayInFlight = false;
        this.setAwaitingGesture(false);
        if (!this.isCurrentlyLoading && this.forestUnlocked) {
          this.detachUnlockListeners();
        }
      })
      .catch(() => {
        this.loadingPlayInFlight = false;
        this.loadingSoundDelivered = false;
        this.pendingLoadingChime = true;
        if (this.enabled) {
          this.setAwaitingGesture(true);
          this.attachUnlockListeners();
        }
      });
  }

  private playForestAudioElement(): void {
    const forest = this.ensureForestAudio();
    if (!forest || !this.enabled) return;
    if (!forest.paused) {
      if (forest.muted) {
        if (forest.readyState >= 1) forest.currentTime = 0;
        forest.muted = false;
        this.fadeForestVolume(0.42, 420);
      } else if (forest.volume < 0.4) {
        this.fadeForestVolume(0.42, 350);
      }
      this.forestUnlocked = true;
      if (this.loadingSoundDelivered) {
        this.setAwaitingGesture(false);
        this.detachUnlockListeners();
      }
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
        this.forestUnlocked = true;
        this.fadeForestVolume(0.42, 420);
        this.setAwaitingGesture(false);
        if (this.loadingSoundDelivered) {
          this.detachUnlockListeners();
        }
      })
      .catch(() => {
        this.forestPlayInFlight = false;
        if (this.enabled) {
          forest.volume = 0.42;
          this.setAwaitingGesture(true);
          this.attachUnlockListeners();
        }
      });
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public startLoadingSound(): void {
    this.isCurrentlyLoading = true;
    this.loadingSoundDelivered = false;
    this.pendingLoadingChime = true;
    if (!this.enabled) return;
    this.playLoadingAudioElement();
  }

  public finishLoadingSound(): void {
    this.isCurrentlyLoading = false;
    if (!this.enabled) return;
    this.playForestAudioElement();
  }

  public setEnabled(next: boolean): void {
    this.enabled = next;

    if (next) {
      if (this.isCurrentlyLoading) {
        this.playLoadingAudioElement();
      } else {
        if (this.pendingLoadingChime && !this.loadingSoundDelivered) {
          this.playLoadingAudioElement();
        }
        this.playForestAudioElement();
      }
    } else {
      this.cancelForestFade();
      this.loadingPlayInFlight = false;
      this.forestPlayInFlight = false;
      this.setAwaitingGesture(false);
      this.detachUnlockListeners();
      this.forestAudio?.pause();
      this.loadingAudio?.pause();
    }
  }

  public teardown(): void {
    this.cancelForestFade();
    this.isCurrentlyLoading = false;
    this.loadingSoundDelivered = false;
    this.pendingLoadingChime = false;
    this.forestUnlocked = false;
    this.loadingPlayInFlight = false;
    this.forestPlayInFlight = false;
    this.setAwaitingGesture(false);
    this.detachUnlockListeners();
    this.forestAudio?.pause();
    this.loadingAudio?.pause();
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
