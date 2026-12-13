const VOICE_STORAGE_KEY = "nusakata.speech.indonesianVoice";
const COUNTING_ANSWER_STORAGE_KEY = "nusakata.counting.readAnswers";
const SPEECH_RATE_STORAGE_KEY = "nusakata.speech.rate";
const SPEECH_RATES = [0.68, 0.82, 1] as const;
export const BUNDLED_INDONESIAN_VOICE_URI = "bundled:andika-id";
const SPEECH_MANIFEST_URL = `${import.meta.env.BASE_URL}audio/manifest.json`;

export type SpeechRate = typeof SPEECH_RATES[number];

let activeAudio: HTMLAudioElement | null = null;
let manifestPromise: Promise<Record<string, string | string[]>> | null = null;
let activeAudioResolver: (() => void) | null = null;
let playbackId = 0;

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

async function getBundledAudioUrls(text: string): Promise<string[] | null> {
  manifestPromise ??= fetch(SPEECH_MANIFEST_URL)
    .then((response) => response.ok ? response.json() as Promise<Record<string, string | string[]>> : {})
    .catch(() => ({}));
  const manifest = await manifestPromise;
  const entry = manifest[text];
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

async function speakWithBundledAudio(text: string, systemFallback?: SpeechSynthesisVoice): Promise<void> {
  stopIndonesianSpeech();
  const currentPlaybackId = playbackId;
  const urls = await getBundledAudioUrls(text);
  if (currentPlaybackId !== playbackId) return;
  if (!urls) {
    if (systemFallback) return speakWithSystemVoice(text, systemFallback);
    return;
  }
  for (const url of urls) {
    if (currentPlaybackId !== playbackId) return;
    const audio = new Audio(url);
    audio.preload = "auto";
    audio.playbackRate = getSpeechRatePreference();
    activeAudio = audio;
    const played = await new Promise<boolean>((resolve) => {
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
      audio.play().catch(onError);
    });
    if (!played) {
      if (systemFallback && currentPlaybackId === playbackId) return speakWithSystemVoice(text, systemFallback);
      return;
    }
    if (urls.length > 1) await new Promise((resolve) => window.setTimeout(resolve, 100));
  }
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
