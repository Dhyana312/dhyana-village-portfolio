export type CharacterVoiceId =
  | 'dhyana'
  | 'skills'
  | 'experience'
  | 'projects'
  | 'education'
  | 'connect'
  | 'cat'
  | 'rabbit'
  | 'butterfly';

export interface NarrationState {
  isSpeaking: boolean;
  speaker: string;
  caption: string;
  voiceId: CharacterVoiceId | null;
}

const VOICE_PROFILES: Record<
  CharacterVoiceId,
  { speaker: string; pitch: number; rate: number }
> = {
  dhyana: { speaker: 'Dhyana', pitch: 1.14, rate: 0.96 },
  skills: { speaker: 'Flora (Skills Keeper)', pitch: 1.22, rate: 0.98 },
  experience: { speaker: 'Rowan (Workshop Mentor)', pitch: 0.9, rate: 0.95 },
  projects: { speaker: 'Leo (Village Builder)', pitch: 0.98, rate: 1.0 },
  education: { speaker: 'Eleanor (Librarian)', pitch: 1.05, rate: 0.94 },
  connect: { speaker: 'Pip (Village Postmaster)', pitch: 1.18, rate: 1.0 },
  cat: { speaker: 'Village Kitty', pitch: 1.48, rate: 1.08 },
  rabbit: { speaker: 'Meadow Bunny', pitch: 1.38, rate: 1.1 },
  butterfly: { speaker: 'Flutter Sprite', pitch: 1.45, rate: 1.05 },
};

export const WELCOME_STORY_TEXT =
  "Hello! My name is Dhyana. Welcome to my interactive portfolio village — let's go to my village trail and explore my story, skills, and creations together!";

type Listener = (state: NarrationState) => void;

class VoiceNarrator {
  private enabled = true;
  private state: NarrationState = {
    isSpeaking: false,
    speaker: 'Dhyana',
    caption: WELCOME_STORY_TEXT,
    voiceId: null,
  };
  private listeners = new Set<Listener>();
  private clearTimer: number | null = null;
  private boundGestureRetry: ((ev: Event) => void) | null = null;
  private pendingOnGesture: { text: string; voiceId: CharacterVoiceId } | null = null;

  private notify() {
    for (const listener of this.listeners) {
      listener(this.state);
    }
  }

  private clearTimerHandle() {
    if (this.clearTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.clearTimer);
      this.clearTimer = null;
    }
  }

  private pickVoice(voiceId: CharacterVoiceId): SpeechSynthesisVoice | null {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
    const voices = window.speechSynthesis.getVoices();
    if (!voices.length) return null;

    const english = voices.filter((v) => v.lang.toLowerCase().startsWith('en'));
    const pool = english.length ? english : voices;
    const wantWarmFemale =
      voiceId === 'dhyana' ||
      voiceId === 'skills' ||
      voiceId === 'education' ||
      voiceId === 'butterfly' ||
      voiceId === 'cat';

    if (wantWarmFemale) {
      const preferred = pool.find((v) =>
        /zira|aria|jenny|samantha|victoria|karen|female|natural/i.test(v.name)
      );
      if (preferred) return preferred;
    } else {
      const preferredMale = pool.find((v) =>
        /david|mark|guy|daniel|alex|thomas|male/i.test(v.name)
      );
      if (preferredMale) return preferredMale;
    }
    return pool[0] ?? null;
  }

  private attachGestureRetry() {
    if (typeof window === 'undefined' || this.boundGestureRetry) return;
    const retry = (ev: Event) => {
      if (
        ev.target instanceof Element &&
        ev.target.closest('[data-sound-toggle="true"]')
      ) {
        return;
      }
      this.detachGestureRetry();
      if (this.pendingOnGesture && this.enabled) {
        const next = this.pendingOnGesture;
        this.pendingOnGesture = null;
        this.speak(next.text, next.voiceId, { queueGestureIfBlocked: false });
      }
    };
    this.boundGestureRetry = retry;
    window.addEventListener('pointerdown', retry, { capture: true, passive: true });
    window.addEventListener('keydown', retry, { capture: true, passive: true });
  }

  private detachGestureRetry() {
    if (typeof window === 'undefined' || !this.boundGestureRetry) return;
    window.removeEventListener('pointerdown', this.boundGestureRetry, { capture: true });
    window.removeEventListener('keydown', this.boundGestureRetry, { capture: true });
    this.boundGestureRetry = null;
  }

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.pendingOnGesture = null;
      this.stop();
    }
  }

  public stop(): void {
    this.clearTimerHandle();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore browser speech errors cleanly
      }
    }
    if (this.state.isSpeaking) {
      this.state = { ...this.state, isSpeaking: false };
      this.notify();
    }
  }

  public speak(
    text: string,
    voiceId: CharacterVoiceId = 'dhyana',
    options?: { queueGestureIfBlocked?: boolean; autoClearMs?: number }
  ): void {
    const profile = VOICE_PROFILES[voiceId];
    this.clearTimerHandle();
    if (!options?.queueGestureIfBlocked) {
      this.pendingOnGesture = null;
      this.detachGestureRetry();
    }

    // Always update visible caption immediately even if speech is muted or unsupported
    this.state = {
      isSpeaking: this.enabled,
      speaker: profile.speaker,
      caption: text,
      voiceId,
    };
    this.notify();

    const fallbackDuration =
      options?.autoClearMs ?? Math.min(8500, Math.max(3200, text.length * 65));

    if (!this.enabled || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      this.state = { ...this.state, isSpeaking: false };
      this.notify();
      return;
    }

    try {
      const synth = window.speechSynthesis;
      synth.cancel();

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.pitch = profile.pitch;
      utterance.rate = profile.rate;
      utterance.volume = 0.88;
      const chosenVoice = this.pickVoice(voiceId);
      if (chosenVoice) {
        utterance.voice = chosenVoice;
      }

      let started = false;
      utterance.onstart = () => {
        started = true;
        this.pendingOnGesture = null;
      };
      utterance.onend = () => {
        this.clearTimerHandle();
        this.state = { ...this.state, isSpeaking: false };
        this.notify();
      };
      utterance.onerror = () => {
        this.clearTimerHandle();
        if (!started && options?.queueGestureIfBlocked) {
          this.pendingOnGesture = { text, voiceId };
          this.attachGestureRetry();
        }
        this.state = { ...this.state, isSpeaking: false };
        this.notify();
      };

      synth.speak(utterance);

      // If browser blocks autoplay speech until user interacts, queue cleanly on first click/tap
      window.setTimeout(() => {
        if (!started && !synth.speaking && options?.queueGestureIfBlocked && this.enabled) {
          this.pendingOnGesture = { text, voiceId };
          this.attachGestureRetry();
        }
      }, 280);

      this.clearTimer = window.setTimeout(() => {
        this.state = { ...this.state, isSpeaking: false };
        this.notify();
      }, fallbackDuration);
    } catch {
      this.state = { ...this.state, isSpeaking: false };
      this.notify();
    }
  }
}

export const voiceNarrator = new VoiceNarrator();
