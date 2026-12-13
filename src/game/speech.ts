const VOICE_STORAGE_KEY = "nusakata.speech.indonesianVoice";
const COUNTING_ANSWER_STORAGE_KEY = "nusakata.counting.readAnswers";
const SPEECH_RATE_STORAGE_KEY = "nusakata.speech.rate";
const SPEECH_RATES = [0.68, 0.82, 1] as const;
export const BUNDLED_INDONESIAN_VOICE_URI = "bundled:andika-id";
const SPEECH_MANIFEST_URL = `${import.meta.env.BASE_URL}audio/manifest.json`;

export type SpeechRate = typeof SPEECH_RATES[number];

let activeAudio: HTMLAudioElement | null = null;
let audioManifest: Record<string, string | string[]> | null = null;
let manifestPromise: Promise<Record<string, string | string[]> | null> | null = null;
let activeAudioResolver: (() => void) | null = null;
let playbackId = 0;

function loadAudioManifest(): Promise<Record<string, string | string[]> | null> {
  manifestPromise ??= fetch(SPEECH_MANIFEST_URL)
    .then(async (response) => {
      if (!response.ok) return null;
      audioManifest = await response.json() as Record<string, string | string[]>;
      return audioManifest;
    })
    .catch(() => null);
  return manifestPromise;
}

// Load the lookup table before the learner taps Start, so the first audio.play()
// can run directly in the tap handler on mobile browsers.
void loadAudioManifest();

export function prepareIndonesianSpeech(): Promise<boolean> {
  return loadAudioManifest().then((manifest) => Boolean(manifest));
}

export function getIndonesianVoices(): SpeechSynthesisVoice[] {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return [];
  return window.speechSynthesis.getVoices()
    .filter((voice) => /^id(?:[-_]|$)/i.test(voice.lang))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function getPreferredIndonesianVoiceURI(): string {
  try {
    return localStorage.getItem(VOICE_STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
}

export function setPreferredIndonesianVoiceURI(voiceURI: string): void {
  try {
    if (voiceURI) localStorage.setItem(VOICE_STORAGE_KEY, voiceURI);
    else localStorage.removeItem(VOICE_STORAGE_KEY);
  } catch {
    // Voice selection still works for the current page if storage is unavailable.
  }
}

export function getSpeechRatePreference(): SpeechRate {
  try {
    const value = Number(localStorage.getItem(SPEECH_RATE_STORAGE_KEY));
    return SPEECH_RATES.includes(value as SpeechRate) ? value as SpeechRate : 0.82;
  } catch {
    return 0.82;
  }
}

export function setSpeechRatePreference(rate: SpeechRate): void {
  try {
    localStorage.setItem(SPEECH_RATE_STORAGE_KEY, String(rate));
  } catch {
    // Keep the speed selection available for this page session.
  }
}

export function getCountingAnswerReadPreference(): boolean {
  try {
    return localStorage.getItem(COUNTING_ANSWER_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

export function setCountingAnswerReadPreference(shouldRead: boolean): void {
  try {
    localStorage.setItem(COUNTING_ANSWER_STORAGE_KEY, shouldRead ? "1" : "0");
  } catch {
    // The selected option still remains active in the current page state.
  }
}

function getBundledAudioUrls(text: string): string[] | null {
  const entry = audioManifest?.[text];
  if (!entry) return null;
  return (Array.isArray(entry) ? entry : [entry]).map((file) => `${import.meta.env.BASE_URL}audio/${file}`);
}

export function stopIndonesianSpeech(): void {
  playbackId += 1;
  if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
  if (activeAudio) {
    activeAudio.pause();
    activeAudio.currentTime = 0;
    activeAudio = null;
  }
  activeAudioResolver?.();
  activeAudioResolver = null;
}

function speakWithSystemVoice(text: string, voice: SpeechSynthesisVoice): Promise<void> {
  const synthesis = window.speechSynthesis;
  return new Promise((resolve) => {
    const utterance = new SpeechSynthesisUtterance(text);
    let settled = false;
    const timeout = window.setTimeout(finish, 15000);
    function finish() {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeout);
      resolve();
    }
    utterance.voice = voice;
    utterance.lang = voice.lang || "id-ID";
    utterance.rate = getSpeechRatePreference();
    utterance.pitch = 1.08;
    utterance.onend = finish;
    utterance.onerror = finish;
    synthesis.speak(utterance);
  });
}

function playAudioFromUrl(url: string): Promise<boolean> {
  const audio = new Audio(url);
  audio.preload = "auto";
  audio.playbackRate = getSpeechRatePreference();
  activeAudio = audio;
  return new Promise<boolean>((resolve) => {
    let settled = false;
    const finish = (success: boolean) => {
      if (settled) return;
      settled = true;
      audio.removeEventListener("ended", onEnded);
      audio.removeEventListener("error", onError);
      if (activeAudio === audio) activeAudio = null;
      activeAudioResolver = null;
      resolve(success);
    };
    const onEnded = () => finish(true);
    const onError = () => finish(false);
    activeAudioResolver = () => finish(false);
    audio.addEventListener("ended", onEnded, { once: true });
    audio.addEventListener("error", onError, { once: true });
    // Call play immediately; mobile Safari and some Android browsers require
    // this call to happen in the same user gesture that started the question.
    try {
      audio.play().catch(onError);
    } catch {
      onError();
    }
  });
}

function speakWithBundledAudio(text: string, systemFallback?: SpeechSynthesisVoice): Promise<void> {
  stopIndonesianSpeech();
  const currentPlaybackId = playbackId;
  const urls = getBundledAudioUrls(text);
  if (!urls) {
    if (systemFallback) return speakWithSystemVoice(text, systemFallback);
    return Promise.resolve();
  }
  const speakNext = async (index: number): Promise<void> => {
    if (currentPlaybackId !== playbackId || index >= urls.length) return;
    const played = await playAudioFromUrl(urls[index]);
    if (currentPlaybackId !== playbackId) return;
    if (!played) {
      if (systemFallback) return speakWithSystemVoice(text, systemFallback);
      return;
    }
    if (index + 1 < urls.length) {
      await new Promise((resolve) => window.setTimeout(resolve, 100));
      return speakNext(index + 1);
    }
  };
  // Start the first clip synchronously before yielding to any promise.
  return speakNext(0);
}

export function speakIndonesian(text: string, muted = false): Promise<void> {
  if (muted || typeof window === "undefined") return Promise.resolve();
  const voices = getIndonesianVoices();
  const preferredURI = getPreferredIndonesianVoiceURI();
  if (preferredURI === BUNDLED_INDONESIAN_VOICE_URI || voices.length === 0) {
    const voice = voices.find((candidate) => candidate.voiceURI === preferredURI) ?? voices[0];
    return speakWithBundledAudio(text, voice);
  }
  const voice = voices.find((candidate) => candidate.voiceURI === preferredURI) ?? voices[0];
  stopIndonesianSpeech();
  return speakWithSystemVoice(text, voice);
}
