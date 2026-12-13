const VOICE_STORAGE_KEY = "nusakata.speech.indonesianVoice";
const COUNTING_ANSWER_STORAGE_KEY = "nusakata.counting.readAnswers";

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

export function speakIndonesian(text: string, muted = false): void {
  if (muted || typeof window === "undefined" || !("speechSynthesis" in window)) return;
  const voices = getIndonesianVoices();
  if (voices.length === 0) return;

  const preferredURI = getPreferredIndonesianVoiceURI();
  const voice = voices.find((candidate) => candidate.voiceURI === preferredURI) ?? voices[0];
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.voice = voice;
  utterance.lang = voice.lang || "id-ID";
  utterance.rate = 0.82;
  utterance.pitch = 1.08;
  window.speechSynthesis.speak(utterance);
}
