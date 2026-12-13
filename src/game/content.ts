export type GameMode = "huruf" | "sukukata" | "kata" | "hitung";
export type GamePhase = "title" | "modes" | "playing" | "paused" | "victory" | "gameover";

export interface AnswerOption {
  label: string;
  emoji?: string;
}

export interface Question {
  prompt: string;
  display: string;
  visual?: string;
  spoken: string;
  options: AnswerOption[];
  correct: number;
}

export interface ProgressData {
  version: 1;
  totalStars: number;
  completed: GameMode[];
  best: Partial<Record<GameMode, number>>;
}

export interface GameSnapshot {
  phase: GamePhase;
  mode: GameMode;
  question: Question;
  questionIndex: number;
  totalQuestions: number;
  hearts: number;
  correctAnswers: number;
  runStars: number;
  streak: number;
  selected: number;
  feedback: "idle" | "correct" | "wrong";
  answered: number | null;
  muted: boolean;
  progress: ProgressData;
}

export type GameAction =
  | { type: "show-modes" }
  | { type: "home" }
  | { type: "start"; mode: GameMode }
  | { type: "answer"; index: number }
  | { type: "pause" }
  | { type: "resume" }
  | { type: "restart" }
  | { type: "toggle-mute" }
  | { type: "speak" }
  | { type: "reset-progress" };

export const MODE_INFO: Record<GameMode, {
  title: string;
  short: string;
  description: string;
  icon: string;
  color: string;
}> = {
  huruf: {
    title: "Pulau Huruf",
    short: "Huruf",
    description: "Kenali A sampai Z",
    icon: "A a",
    color: "#ff7a59",
  },
  sukukata: {
    title: "Pulau Suku Kata",
    short: "Suku Kata",
    description: "Rangkai ba, bu, bo",
    icon: "BA",
    color: "#8b6ee8",
  },
  kata: {
    title: "Pulau Kata",
    short: "Kata",
    description: "Baca kata, temukan gambar",
    icon: "📖",
    color: "#27bfa6",
  },
  hitung: {
    title: "Pulau Berhitung",
    short: "Berhitung",
    description: "Hitung benda dan jumlah",
    icon: "123",
    color: "#f2b632",
  },
};

const text = (label: string): AnswerOption => ({ label });
const picture = (emoji: string, label: string): AnswerOption => ({ emoji, label });

const BANK: Record<GameMode, Question[]> = {
  huruf: [
    { prompt: "Huruf apa ini?", display: "B", spoken: "Huruf B", options: [text("A"), text("B"), text("D")], correct: 1 },
    { prompt: "Temukan huruf kecilnya!", display: "M", spoken: "Huruf M. Cari huruf kecil m.", options: [text("n"), text("m"), text("w")], correct: 1 },
    { prompt: "Huruf apa ini?", display: "S", spoken: "Huruf S", options: [text("C"), text("S"), text("G")], correct: 1 },
    { prompt: "Temukan huruf besarnya!", display: "a", spoken: "Huruf kecil a. Cari huruf besar A.", options: [text("A"), text("E"), text("O")], correct: 0 },
    { prompt: "Huruf apa ini?", display: "K", spoken: "Huruf K", options: [text("R"), text("K"), text("H")], correct: 1 },
    { prompt: "Temukan huruf kecilnya!", display: "P", spoken: "Huruf P. Cari huruf kecil p.", options: [text("b"), text("d"), text("p")], correct: 2 },
    { prompt: "Huruf apa ini?", display: "E", spoken: "Huruf E", options: [text("F"), text("E"), text("C")], correct: 1 },
    { prompt: "Temukan huruf besarnya!", display: "i", spoken: "Huruf kecil i. Cari huruf besar I.", options: [text("T"), text("L"), text("I")], correct: 2 },
  ],
  sukukata: [
    { prompt: "Apa suku kata pertamanya?", display: "BOLA", visual: "⚽", spoken: "Bola. Suku kata pertamanya bo.", options: [text("BA"), text("BO"), text("BU")], correct: 1 },
    { prompt: "Lengkapi kata ini!", display: "__KU", visual: "📚", spoken: "Buku. Suku kata apa yang hilang?", options: [text("BU"), text("BA"), text("BI")], correct: 0 },
    { prompt: "Apa suku kata pertamanya?", display: "SUSU", visual: "🥛", spoken: "Susu. Suku kata pertamanya su.", options: [text("SA"), text("SI"), text("SU")], correct: 2 },
    { prompt: "Lengkapi kata ini!", display: "__PI", visual: "🎩", spoken: "Topi. Suku kata apa yang hilang?", options: [text("TA"), text("TO"), text("TI")], correct: 1 },
    { prompt: "Apa suku kata pertamanya?", display: "KAKI", visual: "🦵", spoken: "Kaki. Suku kata pertamanya ka.", options: [text("KA"), text("KI"), text("KU")], correct: 0 },
    { prompt: "Lengkapi kata ini!", display: "__TI", visual: "🍞", spoken: "Roti. Suku kata apa yang hilang?", options: [text("RA"), text("RI"), text("RO")], correct: 2 },
    { prompt: "Apa suku kata pertamanya?", display: "MATA", visual: "👁️", spoken: "Mata. Suku kata pertamanya ma.", options: [text("MA"), text("ME"), text("MU")], correct: 0 },
    { prompt: "Lengkapi kata ini!", display: "__PI", visual: "🔥", spoken: "Api. Suku kata apa yang hilang?", options: [text("I"), text("A"), text("U")], correct: 1 },
  ],
  kata: [
    { prompt: "Baca kata. Pilih gambarnya!", display: "BUKU", spoken: "Buku. Pilih gambar buku.", options: [picture("🍎", "Apel"), picture("📚", "Buku"), picture("🐟", "Ikan")], correct: 1 },
    { prompt: "Baca kata. Pilih gambarnya!", display: "APEL", spoken: "Apel. Pilih gambar apel.", options: [picture("🍎", "Apel"), picture("🍞", "Roti"), picture("⚽", "Bola")], correct: 0 },
    { prompt: "Baca kata. Pilih gambarnya!", display: "IKAN", spoken: "Ikan. Pilih gambar ikan.", options: [picture("🐈", "Kucing"), picture("🐟", "Ikan"), picture("🐦", "Burung")], correct: 1 },
    { prompt: "Baca kata. Pilih gambarnya!", display: "BOLA", spoken: "Bola. Pilih gambar bola.", options: [picture("🎩", "Topi"), picture("🥛", "Susu"), picture("⚽", "Bola")], correct: 2 },
    { prompt: "Baca kata. Pilih gambarnya!", display: "SUSU", spoken: "Susu. Pilih gambar susu.", options: [picture("🥛", "Susu"), picture("☀️", "Matahari"), picture("📚", "Buku")], correct: 0 },
    { prompt: "Baca kata. Pilih gambarnya!", display: "TOPI", spoken: "Topi. Pilih gambar topi.", options: [picture("👟", "Sepatu"), picture("🎩", "Topi"), picture("🍎", "Apel")], correct: 1 },
    { prompt: "Baca kata. Pilih gambarnya!", display: "ROTI", spoken: "Roti. Pilih gambar roti.", options: [picture("🍞", "Roti"), picture("🐟", "Ikan"), picture("🥛", "Susu")], correct: 0 },
    { prompt: "Baca kata. Pilih gambarnya!", display: "MATAHARI", spoken: "Matahari. Pilih gambar matahari.", options: [picture("🌙", "Bulan"), picture("⭐", "Bintang"), picture("☀️", "Matahari")], correct: 2 },
  ],
  hitung: [
    { prompt: "Ada berapa apel?", display: "🍎 🍎 🍎", spoken: "Hitung apelnya. Satu, dua, tiga.", options: [text("2"), text("3"), text("4")], correct: 1 },
    { prompt: "Ada berapa bintang?", display: "⭐ ⭐ ⭐ ⭐ ⭐", spoken: "Hitung bintangnya. Ada lima bintang.", options: [text("4"), text("5"), text("6")], correct: 1 },
    { prompt: "Berapa hasilnya?", display: "2 + 1", visual: "🍊🍊  +  🍊", spoken: "Dua ditambah satu sama dengan tiga.", options: [text("2"), text("3"), text("4")], correct: 1 },
    { prompt: "Ada berapa balon?", display: "🎈 🎈 🎈 🎈", spoken: "Hitung balonnya. Ada empat balon.", options: [text("3"), text("4"), text("5")], correct: 1 },
    { prompt: "Berapa hasilnya?", display: "3 + 2", visual: "🔵🔵🔵  +  🔵🔵", spoken: "Tiga ditambah dua sama dengan lima.", options: [text("4"), text("5"), text("6")], correct: 1 },
    { prompt: "Ada berapa bunga?", display: "🌼 🌼", spoken: "Hitung bunganya. Ada dua bunga.", options: [text("1"), text("2"), text("3")], correct: 1 },
    { prompt: "Berapa hasilnya?", display: "4 + 2", visual: "🟢🟢🟢🟢  +  🟢🟢", spoken: "Empat ditambah dua sama dengan enam.", options: [text("5"), text("6"), text("7")], correct: 1 },
    { prompt: "Ada berapa ikan?", display: "🐟 🐟 🐟 🐟 🐟 🐟", spoken: "Hitung ikannya. Ada enam ikan.", options: [text("5"), text("6"), text("7")], correct: 1 },
  ],
};

const EMPTY_QUESTION: Question = {
  prompt: "Ayo belajar membaca!",
  display: "A B C",
  spoken: "Ayo belajar membaca bersama Kata.",
  options: [text("A"), text("B"), text("C")],
  correct: 1,
};

export const INITIAL_SNAPSHOT: GameSnapshot = {
  phase: "title",
  mode: "huruf",
  question: EMPTY_QUESTION,
  questionIndex: 0,
  totalQuestions: 5,
  hearts: 3,
  correctAnswers: 0,
  runStars: 0,
  streak: 0,
  selected: 1,
  feedback: "idle",
  answered: null,
  muted: false,
  progress: { version: 1, totalStars: 0, completed: [], best: {} },
};

function mulberry32(seed: number): () => number {
  return () => {
    let t = seed += 0x6d2b79f5;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(items: T[], random: () => number): T[] {
  const result = items.slice();
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function makeRound(mode: GameMode): Question[] {
  const random = mulberry32((Date.now() ^ mode.length * 7919) >>> 0);
  return shuffle(BANK[mode], random).slice(0, 5).map((q) => {
    const correctOption = q.options[q.correct];
    const options = shuffle(q.options, random);
    return { ...q, options, correct: options.indexOf(correctOption) };
  });
}

export function readProgress(): ProgressData {
  const fallback = INITIAL_SNAPSHOT.progress;
  try {
    const raw = localStorage.getItem("nusakata.progress.v1");
    if (!raw) return { ...fallback, completed: [], best: {} };
    const parsed = JSON.parse(raw) as Partial<ProgressData>;
    const validModes = Array.isArray(parsed.completed)
      ? parsed.completed.filter((m): m is GameMode => typeof m === "string" && m in MODE_INFO)
      : [];
    return {
      version: 1,
      totalStars: typeof parsed.totalStars === "number" && Number.isFinite(parsed.totalStars)
        ? Math.max(0, Math.min(999999, Math.floor(parsed.totalStars))) : 0,
      completed: [...new Set(validModes)],
      best: parsed.best && typeof parsed.best === "object" ? parsed.best : {},
    };
  } catch {
    return { ...fallback, completed: [], best: {} };
  }
}

export function writeProgress(progress: ProgressData): void {
  try {
    localStorage.setItem("nusakata.progress.v1", JSON.stringify(progress));
  } catch {
    // The current session still works if browser storage is blocked.
  }
}
