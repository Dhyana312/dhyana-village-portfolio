/**
 * Audio engine combining the loading chime WAV, forest ambience background MP3,
 * popup chime WAV, and gentle synthesized footsteps & creature chirps.
 */
class CozySoundEngine {
  private ctx: AudioContext | null = null;
  private bus: AudioNode | null = null;
  private loadingAudio: HTMLAudioElement | null = null;
  private forestAudio: HTMLAudioElement | null = null;
  private popupAudio: HTMLAudioElement | null = null;
  private enabled = true;
  private isCurrentlyLoading = false;
  private loadingSoundPlayed = false;
  private forestUnlocked = false;
  private awaitingGesture = false;
  private unlockListenersAttached = false;
  private gestureListeners = new Set<(awaiting: boolean) => void>();
  private stepToggle = 0;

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
      this.loadingAudio = audio;
    }
    return this.loadingAudio;
  }

  private ensureForestAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined') return null;
    if (!this.forestAudio) {
      const audio = new Audio('/sounds/forest-ambience.mp3');
      audio.loop = true;
      audio.volume = 0.45;
      audio.preload = 'auto';
      this.forestAudio = audio;
    }
    return this.forestAudio;
  }

  private ensurePopupAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined') return null;
    if (!this.popupAudio) {
      const audio = new Audio('/sounds/popup-chime.wav');
      audio.volume = 0.52;
      audio.preload = 'auto';
      this.popupAudio = audio;
    }
    return this.popupAudio;
  }

  /** Silently prime forestAudio inside a user gesture so finishLoadingSound can play it immediately later. */
  private primeAudioElement(audio: HTMLAudioElement | null): void {
    if (!audio || !audio.paused) return;
    const prevMuted = audio.muted;
    audio.muted = true;
    void audio
      .play()
      .then(() => {
        audio.pause();
        audio.currentTime = 0;
        audio.muted = prevMuted;
      })
      .catch(() => {
        audio.muted = prevMuted;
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

    if (this.isCurrentlyLoading) {
      if (!this.loadingSoundPlayed) {
        this.playLoadingAudioElement();
      }
      // Prime forest & popup audio inside this same click so trail music starts seamlessly after load
      if (!this.forestUnlocked) {
        this.primeAudioElement(this.ensureForestAudio());
        this.primeAudioElement(this.ensurePopupAudio());
        this.forestUnlocked = true;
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
    window.removeEventListener('mousedown', this.unlockAndPlayFromGesture, { capture: true });
    window.removeEventListener('click', this.unlockAndPlayFromGesture, { capture: true });
    window.removeEventListener('touchstart', this.unlockAndPlayFromGesture, { capture: true });
    window.removeEventListener('keydown', this.unlockAndPlayFromGesture, { capture: true });
    window.removeEventListener('wheel', this.unlockAndPlayFromGesture, { capture: true });
  }

  private playLoadingAudioElement(): void {
    const loading = this.ensureLoadingAudio();
    if (!loading || !this.enabled || this.loadingSoundPlayed) return;
    this.loadingSoundPlayed = true;
    loading.currentTime = 0;
    void loading
      .play()
      .then(() => {
        this.setAwaitingGesture(false);
      })
      .catch(() => {
        this.loadingSoundPlayed = false;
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
      this.forestUnlocked = true;
      this.setAwaitingGesture(false);
      this.detachUnlockListeners();
      return;
    }

    forest.muted = false;
    void forest
      .play()
      .then(() => {
        this.forestUnlocked = true;
        this.setAwaitingGesture(false);
        this.detachUnlockListeners();
      })
      .catch(() => {
        if (this.enabled) {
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
      this.ensurePopupAudio();
      if (this.isCurrentlyLoading) {
        this.playLoadingAudioElement();
      } else {
        this.playForestAudioElement();
      }
    } else {
      this.setAwaitingGesture(false);
      this.detachUnlockListeners();
      this.forestAudio?.pause();
      this.loadingAudio?.pause();
      this.popupAudio?.pause();
    }
  }

  public teardown(): void {
    this.isCurrentlyLoading = false;
    this.loadingSoundPlayed = false;
    this.setAwaitingGesture(false);
    this.detachUnlockListeners();
    this.forestAudio?.pause();
    this.loadingAudio?.pause();
    this.popupAudio?.pause();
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

  public playPopupChime(): void {
    if (!this.enabled) return;
    const popup = this.ensurePopupAudio();
    if (!popup) return;
    popup.currentTime = 0;
    void popup.play().catch(() => {
      // Fallback chime if audio play is interrupted
    });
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
