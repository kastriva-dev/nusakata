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
  spokenPrompt?: string;
  options: AnswerOption[];
  correct: number;
}

export interface ProgressData {
  version: 2;
  totalStars: number;
  completed: GameMode[];
  best: Partial<Record<GameMode, number>>;
  completedLevels: number[];
  completedMathLevels: number[];
}

export interface GameSnapshot {
  phase: GamePhase;
  mode: GameMode;
  level: number;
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
  missedQuestions: Question[];
  muted: boolean;
  progress: ProgressData;
}

const QUESTIONS_PER_LEVEL = 15;

export type GameAction =
  | { type: "show-modes" }
  | { type: "home" }
  | { type: "start"; level: number }
  | { type: "review-missed" }
  | { type: "answer"; index: number }
  | { type: "pause" }
  | { type: "resume" }
  | { type: "restart" }
  | { type: "toggle-mute" }
  | { type: "speak" }
  | { type: "speak-feedback" }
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
    color: "#FF795E",
  },
  sukukata: {
    title: "Pulau Suku Kata",
    short: "Suku Kata",
    description: "Rangkai ba, bu, bo",
    icon: "BA",
    color: "#A987EB",
  },
  kata: {
    title: "Pulau Kata",
    short: "Kata",
    description: "Baca kata, temukan gambar",
    icon: "📖",
    color: "#36C5D0",
  },
  hitung: {
    title: "Pulau Berhitung",
    short: "Berhitung",
    description: "Hitung benda dan jumlah",
    icon: "123",
    color: "#FFC943",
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
    { prompt: "Berapa hasilnya?", display: "2 + 1", visual: "🍊🍊  +  🍊", spoken: "Dua ditambah satu sama dengan tiga.", spokenPrompt: "Dua ditambah satu. Berapa hasilnya?", options: [text("2"), text("3"), text("4")], correct: 1 },
    { prompt: "Ada berapa balon?", display: "🎈 🎈 🎈 🎈", spoken: "Hitung balonnya. Ada empat balon.", options: [text("3"), text("4"), text("5")], correct: 1 },
    { prompt: "Berapa hasilnya?", display: "3 + 2", visual: "🔵🔵🔵  +  🔵🔵", spoken: "Tiga ditambah dua sama dengan lima.", spokenPrompt: "Tiga ditambah dua. Berapa hasilnya?", options: [text("4"), text("5"), text("6")], correct: 1 },
    { prompt: "Ada berapa bunga?", display: "🌼 🌼", spoken: "Hitung bunganya. Ada dua bunga.", options: [text("1"), text("2"), text("3")], correct: 1 },
    { prompt: "Berapa hasilnya?", display: "4 + 2", visual: "🟢🟢🟢🟢  +  🟢🟢", spoken: "Empat ditambah dua sama dengan enam.", spokenPrompt: "Empat ditambah dua. Berapa hasilnya?", options: [text("5"), text("6"), text("7")], correct: 1 },
    { prompt: "Ada berapa ikan?", display: "🐟 🐟 🐟 🐟 🐟 🐟", spoken: "Hitung ikannya. Ada enam ikan.", options: [text("5"), text("6"), text("7")], correct: 1 },
    { prompt: "Berapa hasilnya?", display: "1 + 3", visual: "🍓  +  🍓🍓🍓", spoken: "Satu ditambah tiga sama dengan empat.", spokenPrompt: "Satu ditambah tiga. Berapa hasilnya?", options: [text("3"), text("4"), text("5")], correct: 1 },
    { prompt: "Berapa hasilnya?", display: "5 + 2", visual: "⭐ ⭐ ⭐ ⭐ ⭐  +  ⭐ ⭐", spoken: "Lima ditambah dua sama dengan tujuh.", spokenPrompt: "Lima ditambah dua. Berapa hasilnya?", options: [text("6"), text("7"), text("8")], correct: 1 },
    { prompt: "Berapa hasil pengurangan ini?", display: "5 − 2", visual: "🍊🍊🍊🍊🍊  −  🍊🍊", spoken: "Lima dikurangi dua sama dengan tiga.", spokenPrompt: "Lima dikurangi dua. Berapa hasilnya?", options: [text("2"), text("3"), text("4")], correct: 1 },
    { prompt: "Berapa hasil pengurangan ini?", display: "4 − 1", visual: "🍎🍎🍎🍎  −  🍎", spoken: "Empat dikurangi satu sama dengan tiga.", spokenPrompt: "Empat dikurangi satu. Berapa hasilnya?", options: [text("3"), text("2"), text("4")], correct: 0 },
    { prompt: "Berapa hasil pengurangan ini?", display: "6 − 3", visual: "⭐ ⭐ ⭐ ⭐ ⭐ ⭐  −  ⭐ ⭐ ⭐", spoken: "Enam dikurangi tiga sama dengan tiga.", spokenPrompt: "Enam dikurangi tiga. Berapa hasilnya?", options: [text("4"), text("3"), text("2")], correct: 1 },
    { prompt: "Berapa hasil pengurangan ini?", display: "5 − 4", visual: "🎈🎈🎈🎈🎈  −  🎈🎈🎈🎈", spoken: "Lima dikurangi empat sama dengan satu.", spokenPrompt: "Lima dikurangi empat. Berapa hasilnya?", options: [text("0"), text("1"), text("2")], correct: 1 },
    { prompt: "Berapa hasil pengurangan ini?", display: "7 − 2", visual: "🐟🐟🐟🐟🐟🐟🐟  −  🐟🐟", spoken: "Tujuh dikurangi dua sama dengan lima.", spokenPrompt: "Tujuh dikurangi dua. Berapa hasilnya?", options: [text("4"), text("5"), text("6")], correct: 1 },
  ],
};

export interface Lesson {
  level: number;
  mode: GameMode;
  title: string;
  focus: string;
  questions: Question[];
}

const LETTERS = [
  ["A", "apel", "🍎"], ["B", "bola", "⚽"], ["C", "cicak", "🦎"], ["D", "dadu", "🎲"],
  ["E", "elang", "🦅"], ["F", "foto", "📷"], ["G", "gajah", "🐘"], ["H", "hujan", "🌧️"],
  ["I", "ikan", "🐟"], ["J", "jeruk", "🍊"], ["K", "kuda", "🐴"], ["L", "lampu", "💡"],
  ["M", "mata", "👀"], ["N", "nanas", "🍍"], ["O", "obat", "💊"], ["P", "padi", "🌾"],
  ["Q", "Qur'an", "📖"], ["R", "roti", "🍞"], ["S", "sapi", "🐄"], ["T", "topi", "🎩"],
  ["U", "ular", "🐍"], ["V", "vas", "🏺"], ["W", "wortel", "🥕"], ["X", "xilofon", "🎼"],
  ["Y", "yoyo", "🪀"], ["Z", "zebra", "🦓"],
] as const;

const letterLesson = (index: number): Lesson => {
  const [letter, word, emoji] = LETTERS[index];
  const upper = letter;
  const lower = letter.toLowerCase();
  const distractors = [LETTERS[(index + 1) % 26][0], LETTERS[(index + 5) % 26][0]];
  const lowerOptions = [distractors[0].toLowerCase(), lower, distractors[1].toLowerCase()];
  const upperOptions = [distractors[1], upper, distractors[0]];
  const pick = (labels: string[], answer: string) => ({ options: labels.map(text), correct: labels.indexOf(answer) });
  const questions: Question[] = [
    { prompt: "Nama huruf apakah ini?", display: upper, spoken: `Nama huruf apakah ini? ${upper}.`, ...pick([distractors[0], upper, distractors[1]], upper) },
    { prompt: "Cari pasangan huruf kecilnya!", display: upper, spoken: `Cari pasangan huruf kecilnya! Huruf besar ${upper}.`, ...pick([lowerOptions[0], lower, lowerOptions[2]], lower) },
    { prompt: "Cari pasangan huruf besarnya!", display: lower, spoken: `Cari pasangan huruf besarnya! Huruf kecil ${lower}.`, ...pick([upperOptions[0], upper, upperOptions[2]], upper) },
    { prompt: `Kata ${word.toUpperCase()} dimulai dengan huruf apa?`, display: word.toUpperCase(), visual: emoji, spoken: `Kata ${word.toUpperCase()} dimulai dengan huruf apa? ${word}.`, ...pick([distractors[1], upper, distractors[0]], upper) },
    { prompt: "Huruf apa yang kamu dengar?", display: `${upper}  ${lower}`, spoken: `Huruf apa yang kamu dengar? ${upper}, ${lower}.`, ...pick([distractors[0], upper, distractors[1]], upper) },
  ];
  return { level: index + 1, mode: "huruf", title: `Huruf ${upper}`, focus: `${upper} seperti ${word}`, questions };
};

const makeLesson = (level: number, mode: GameMode, title: string, focus: string, questions: Question[]): Lesson => ({ level, mode, title, focus, questions });
const chooseQuestions = (items: Question[]): Question[] => Array.from({ length: 5 }, (_, i) => items[i % items.length]);
const CONSONANTS = ["B", "C", "D", "F", "G", "H", "J", "K", "L", "M", "N", "P", "R", "S", "T", "V", "W", "Y", "Z"];
const consonantLesson = (level: number, consonant: string, index: number): Lesson => {
  const vowels = ["a", "i", "u", "e", "o"];
  const questions = vowels.map((vowel) => {
    const syllable = `${consonant}${vowel}`;
    const distractors = [CONSONANTS[(index + 1) % CONSONANTS.length], CONSONANTS[(index + 3) % CONSONANTS.length]];
    const labels = [`${distractors[0]}${vowel}`.toUpperCase(), syllable.toUpperCase(), `${distractors[1]}${vowel}`.toUpperCase()];
    return {
      prompt: "Dengarkan suku katanya, lalu pilih!", display: syllable.toUpperCase(),
      spoken: `Baca suku kata ${syllable}.`, options: labels.map(text), correct: 1,
    };
  });
  return makeLesson(level, "sukukata", `Suku kata ${consonant}`, vowels.map((vowel) => `${consonant}${vowel}`.toUpperCase()).join(" · "), questions);
};
export const LESSONS: Lesson[] = [
  ...LETTERS.map((_, index) => letterLesson(index)),
  makeLesson(27, "huruf", "Lima huruf vokal", "A, I, U, E, O", ["A", "I", "U", "E", "O"].map((letter, i, vowels) => ({
    prompt: "Pilih huruf vokal yang disebut!", display: letter, spoken: `Ini huruf vokal ${letter}.`,
    options: [text(letter), text(vowels[(i + 1) % vowels.length]), text(vowels[(i + 2) % vowels.length])], correct: 0,
  }))),
  ...CONSONANTS.map((consonant, index) => consonantLesson(index + 28, consonant, index)),
  makeLesson(47, "huruf", "Huruf Q dan X", "Q seperti Qur'an · X seperti xilofon", [
    { prompt: "Kata Qur'an dimulai dengan huruf apa?", display: "Q q", visual: "📖", spoken: "Qur'an dimulai dengan huruf Q.", options: [text("Q"), text("K"), text("O")], correct: 0 },
    { prompt: "Kata xilofon dimulai dengan huruf apa?", display: "X x", visual: "🎼", spoken: "Xilofon dimulai dengan huruf X.", options: [text("S"), text("X"), text("Z")], correct: 1 },
    { prompt: "Cari huruf kecil pasangan Q!", display: "Q", spoken: "Huruf besar Q. Cari huruf kecil q.", options: [text("p"), text("q"), text("g")], correct: 1 },
    { prompt: "Cari huruf kecil pasangan X!", display: "X", spoken: "Huruf besar X. Cari huruf kecil x.", options: [text("z"), text("k"), text("x")], correct: 2 },
    { prompt: "Huruf apa yang kamu dengar?", display: "Q  X", spoken: "Q, X. Dua huruf ini sering ada di kata serapan.", options: [text("Q"), text("X"), text("Z")], correct: 0 },
  ]),
  makeLesson(48, "sukukata", "Rangkai dua suku kata", "Baca suku kata, jadikan kata", [
    { prompt: "BA + JU menjadi kata apa?", display: "BA + JU", visual: "👕", spoken: "Ba, ju. Baju.", options: [text("BAJU"), text("JUBA"), text("BAJI")], correct: 0 },
    { prompt: "Baca dua suku kata ini!", display: "BO + LA", visual: "⚽", spoken: "Bo, la. Bola.", options: [text("BOLA"), text("LABO"), text("BALO")], correct: 0 },
    { prompt: "Baca dua suku kata ini!", display: "BU + KU", visual: "📚", spoken: "Bu, ku. Buku.", options: [text("KUBU"), text("BUKU"), text("BOKU")], correct: 1 },
    { prompt: "Baca dua suku kata ini!", display: "TO + PI", visual: "🎩", spoken: "To, pi. Topi.", options: [text("PITO"), text("TOPI"), text("TAPI")], correct: 1 },
    { prompt: "Baca dua suku kata ini!", display: "SA + PI", visual: "🐄", spoken: "Sa, pi. Sapi.", options: [text("SAPI"), text("PISA"), text("SOPA")], correct: 0 },
  ]),
  makeLesson(49, "kata", "Kata sehari-hari", "Baca kata sampai selesai", BANK.kata.slice(0, 5)),
  makeLesson(50, "kata", "Kata yang lebih panjang", "Baca perlahan dari awal", BANK.kata.slice(5, 8).concat(BANK.kata.slice(0, 2))),
  makeLesson(51, "kata", "Membaca frasa", "Gabungkan beberapa kata", [
    { prompt: "Baca frasa ini!", display: "IBU MEMBACA", spoken: "Ibu membaca.", options: [text("Ibu membaca"), text("Bola biru"), text("Adik tidur")], correct: 0 },
    { prompt: "Baca frasa ini!", display: "BOLA MERAH", spoken: "Bola merah.", options: [text("Buku baru"), text("Bola merah"), text("Ikan kecil")], correct: 1 },
    { prompt: "Baca frasa ini!", display: "ADIK TIDUR", spoken: "Adik tidur.", options: [text("Adik tidur"), text("Ibu makan"), text("Kuda lari")], correct: 0 },
    { prompt: "Baca frasa ini!", display: "BUKU BARU", spoken: "Buku baru.", options: [text("Baju biru"), text("Buku baru"), text("Bola besar")], correct: 1 },
    { prompt: "Baca frasa ini!", display: "KUCING LUCU", spoken: "Kucing lucu.", options: [text("Kucing lucu"), text("Kuda lari"), text("Kakak tidur")], correct: 0 },
  ]),
  makeLesson(52, "kata", "Membaca kalimat", "Ayo baca sampai titik!", [
    { prompt: "Baca kalimat ini!", display: "INI BOLA SAYA.", visual: "⚽", spoken: "Ini bola saya.", options: [text("Ini bola saya."), text("Ini buku baru."), text("Ibu baca buku.")], correct: 0 },
    { prompt: "Baca kalimat ini!", display: "IBU BACA BUKU.", visual: "📖", spoken: "Ibu baca buku.", options: [text("Ibu beli bola."), text("Ibu baca buku."), text("Adik minum susu.")], correct: 1 },
    { prompt: "Baca kalimat ini!", display: "ADIK MINUM SUSU.", visual: "🥛", spoken: "Adik minum susu.", options: [text("Adik makan roti."), text("Ibu minum air."), text("Adik minum susu.")], correct: 2 },
    { prompt: "Baca kalimat ini!", display: "SAPI MAKAN RUMPUT.", visual: "🐄", spoken: "Sapi makan rumput.", options: [text("Sapi makan rumput."), text("Kuda lari cepat."), text("Ikan ada di air.")], correct: 0 },
    { prompt: "Baca kalimat ini!", display: "KATA SUKA BELAJAR.", visual: "🦊", spoken: "Kata suka belajar.", options: [text("Kata suka bermain."), text("Kata suka belajar."), text("Kata membaca buku." )], correct: 1 },
  ]),
];

export const CURRICULUM_CHAPTERS = [
  { title: "Huruf A sampai Z", description: "Kenali nama dan pasangan huruf", lessons: LESSONS.slice(0, 26) },
  { title: "Lima Huruf Vokal", description: "A, I, U, E, dan O", lessons: LESSONS.slice(26, 27) },
  { title: "Suku Kata", description: "Latihan ba, bi, bu, dan seterusnya", lessons: LESSONS.slice(27, 46) },
  { title: "Huruf Q dan X", description: "Kenali huruf yang jarang digunakan", lessons: LESSONS.slice(46, 47) },
  { title: "Rangkai Dua Suku Kata", description: "Susun suku kata menjadi kata", lessons: LESSONS.slice(47, 48) },
  { title: "Kata", description: "Baca kata sehari-hari dan kata yang lebih panjang", lessons: LESSONS.slice(48, 50) },
  { title: "Frasa", description: "Gabungkan kata menjadi frasa", lessons: LESSONS.slice(50, 51) },
  { title: "Kalimat", description: "Baca kalimat sederhana sampai selesai", lessons: LESSONS.slice(51, 52) },
];

export const COUNTING_LEVEL = LESSONS.length + 1;
export const COUNTING_LESSONS: Lesson[] = [
  makeLesson(COUNTING_LEVEL, "hitung", "Menghitung Benda", "Kenali jumlah benda dari satu sampai enam", BANK.hitung.filter((question) => !question.display.includes("+") && !question.display.includes("−"))),
  makeLesson(COUNTING_LEVEL + 1, "hitung", "Penjumlahan", "Gabungkan dua kelompok benda", BANK.hitung.filter((question) => question.display.includes("+"))),
  makeLesson(COUNTING_LEVEL + 2, "hitung", "Pengurangan", "Kurangi benda, lalu hitung sisanya", BANK.hitung.filter((question) => question.display.includes("−"))),
];

export function getLesson(level: number): Lesson {
  const countingLesson = COUNTING_LESSONS.find((lesson) => lesson.level === level);
  if (countingLesson) return countingLesson;
  return LESSONS.find((lesson) => lesson.level === level) ?? LESSONS[0];
}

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
  level: 1,
  question: EMPTY_QUESTION,
  questionIndex: 0,
  totalQuestions: QUESTIONS_PER_LEVEL,
  hearts: 3,
  correctAnswers: 0,
  runStars: 0,
  streak: 0,
  selected: 1,
  feedback: "idle",
  answered: null,
  missedQuestions: [],
  muted: false,
  progress: { version: 2, totalStars: 0, completed: [], best: {}, completedLevels: [], completedMathLevels: [] },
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

export function makeRound(mode: GameMode, level?: number): Question[] {
  const random = mulberry32((Date.now() ^ mode.length * 7919) >>> 0);
  const isAlphabetLevel = mode === "huruf" && level !== undefined && level >= 1 && level <= LETTERS.length;
  let bank = level === undefined ? BANK[mode] : getLesson(level).questions;

  if (isAlphabetLevel) {
    const learnedLessons = shuffle(LESSONS.slice(0, level), random);
    const pools = learnedLessons.map((lesson) => ({ lesson, questions: shuffle(lesson.questions, random), cursor: 0 }));
    bank = [];
    while (bank.length < QUESTIONS_PER_LEVEL) {
      for (const pool of pools) {
        if (bank.length >= QUESTIONS_PER_LEVEL) break;
        if (pool.cursor >= pool.questions.length) {
          pool.questions = shuffle(pool.lesson.questions, random);
          pool.cursor = 0;
        }
        bank.push(pool.questions[pool.cursor++]);
      }
    }
  } else {
    const shuffledBank = shuffle(bank, random);
    bank = Array.from({ length: QUESTIONS_PER_LEVEL }, (_, index) => shuffledBank[index % shuffledBank.length]);
  }

  return shuffle(bank, random).map((q) => {
    const correctOption = q.options[q.correct];
    let optionBank = q.options;
    if (isAlphabetLevel && level !== undefined) {
      const isLowercaseAnswer = correctOption.label === correctOption.label.toLowerCase();
      const knownLetters = LETTERS.slice(0, level).map(([letter]) => isLowercaseAnswer ? letter.toLowerCase() : letter);
      const optionLetters = knownLetters.slice();
      for (let index = level; optionLetters.length < 3 && index < LETTERS.length; index++) {
        const [letter] = LETTERS[index];
        optionLetters.push(isLowercaseAnswer ? letter.toLowerCase() : letter);
      }
      optionBank = shuffle(optionLetters.filter((label) => label !== correctOption.label), random)
        .slice(0, 2)
        .concat(correctOption.label)
        .map(text);
    }
    const options = shuffle(optionBank, random);
    return {
      ...q,
      options,
      correct: options.findIndex((option) => option.label === correctOption.label && option.emoji === correctOption.emoji),
    };
  });
}

export function makeRoundFromQuestions(questions: Question[]): Question[] {
  const random = mulberry32((Date.now() ^ questions.length * 104729) >>> 0);
  return shuffle(questions, random).map((question) => {
    const correctOption = question.options[question.correct];
    const options = shuffle(question.options, random);
    return {
      ...question,
      options,
      correct: options.findIndex((option) => option.label === correctOption.label && option.emoji === correctOption.emoji),
    };
  });
}

export function readProgress(): ProgressData {
  const fallback = INITIAL_SNAPSHOT.progress;
  try {
    const raw = localStorage.getItem("nusakata.progress.v2") ?? localStorage.getItem("nusakata.progress.v1");
    if (!raw) return { ...fallback, completed: [], best: {}, completedLevels: [], completedMathLevels: [] };
    const parsed = JSON.parse(raw) as Partial<ProgressData>;
    const validModes = Array.isArray(parsed.completed)
      ? parsed.completed.filter((m): m is GameMode => typeof m === "string" && m in MODE_INFO)
      : [];
    const completedLevels = Array.isArray(parsed.completedLevels)
      ? [...new Set(parsed.completedLevels.filter((level): level is number => Number.isInteger(level) && level >= 1 && level <= LESSONS.length))]
      : [];
    const completedMathLevels = Array.isArray(parsed.completedMathLevels)
      ? [...new Set(parsed.completedMathLevels.filter((level): level is number => COUNTING_LESSONS.some((lesson) => lesson.level === level)))]
      : validModes.includes("hitung")
        ? COUNTING_LESSONS.map((lesson) => lesson.level)
        : [];
    return {
      version: 2,
      totalStars: typeof parsed.totalStars === "number" && Number.isFinite(parsed.totalStars)
        ? Math.max(0, Math.min(999999, Math.floor(parsed.totalStars))) : 0,
      completed: [...new Set(validModes)],
      best: parsed.best && typeof parsed.best === "object" ? parsed.best : {},
      completedLevels,
      completedMathLevels,
    };
  } catch {
    return { ...fallback, completed: [], best: {}, completedLevels: [], completedMathLevels: [] };
  }
}

export function writeProgress(progress: ProgressData): void {
  try {
    localStorage.setItem("nusakata.progress.v2", JSON.stringify(progress));
  } catch {
    // The current session still works if browser storage is blocked.
  }
}
