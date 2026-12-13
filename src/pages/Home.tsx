import { useEffect, useRef, useState } from 'react'
import {
  ArrowRight,
  ArrowLeft,
  BookOpen,
  Calculator,
  Check,
  ChevronDown,
  Heart,
  Download,
  Keyboard,
  Lock,
  Map,
  MousePointer2,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Star,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import { startGame, stopGame, sendGameAction } from '@/game/boot'
import { COUNTING_LESSONS, CURRICULUM_CHAPTERS, getLesson, INITIAL_SNAPSHOT, LESSONS, MODE_INFO, type GameSnapshot } from '@/game/content'
import { BUNDLED_INDONESIAN_VOICE_URI, getCountingAnswerReadPreference, getIndonesianVoices, getPreferredIndonesianVoiceURI, getSpeechRatePreference, prepareIndonesianSpeech, setCountingAnswerReadPreference, setPreferredIndonesianVoiceURI, setSpeechRatePreference, speakIndonesian, type SpeechRate } from '@/game/speech'

function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`brand ${compact ? 'brand--compact' : ''}`}>
      <img className="brand__logo" src="/assets/branding/logo/nusakata-logo.svg" alt="NusaKata — Belajar Sambil Bermain" />
      <span className="brand__edition">by Kastriva</span>
    </div>
  )
}

function Hearts({ count }: { count: number }) {
  return (
    <div className="hearts" aria-label={`${count} hati tersisa`}>
      {[0, 1, 2].map((heart) => (
        <Heart key={heart} size={22} className={heart < count ? 'heart heart--full' : 'heart heart--empty'} fill="currentColor" />
      ))}
    </div>
  )
}

function SoundButton({ muted }: { muted: boolean }) {
  return (
    <button className="icon-button glass" onClick={() => sendGameAction({ type: 'toggle-mute' })} aria-label={muted ? 'Nyalakan suara' : 'Matikan suara'} title={muted ? 'Nyalakan suara' : 'Matikan suara'}>
      {muted ? <VolumeX size={22} /> : <Volume2 size={22} />}
    </button>
  )
}

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export default function Home() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [game, setGame] = useState<GameSnapshot>(INITIAL_SNAPSHOT)
  const [helpOpen, setHelpOpen] = useState(false)
  const [indonesianVoices, setIndonesianVoices] = useState<SpeechSynthesisVoice[]>([])
  const [selectedVoiceURI, setSelectedVoiceURI] = useState('')
  const [speechRate, setSpeechRate] = useState<SpeechRate>(getSpeechRatePreference)
  const [speechAssetsReady, setSpeechAssetsReady] = useState(false)
  const [speechAssetsAvailable, setSpeechAssetsAvailable] = useState(false)
  const [countingReadsAnswer, setCountingReadsAnswer] = useState(getCountingAnswerReadPreference)
  const [openChapters, setOpenChapters] = useState<number[]>([])
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null)
  const [appInstalled, setAppInstalled] = useState(false)

  useEffect(() => {
    const refreshVoices = () => {
      const voices = getIndonesianVoices()
      setIndonesianVoices(voices)
      const preferred = getPreferredIndonesianVoiceURI()
      const selected = voices.find((voice) => voice.voiceURI === preferred)
      const selectedURI = preferred === BUNDLED_INDONESIAN_VOICE_URI
        ? BUNDLED_INDONESIAN_VOICE_URI
        : selected?.voiceURI ?? BUNDLED_INDONESIAN_VOICE_URI
      setSelectedVoiceURI(selectedURI)
      if (selectedURI !== preferred) setPreferredIndonesianVoiceURI(selectedURI)
    }

    refreshVoices()
    void prepareIndonesianSpeech().then((available) => {
      setSpeechAssetsAvailable(available)
      setSpeechAssetsReady(true)
    })
    const synthesis = 'speechSynthesis' in window ? window.speechSynthesis : null
    const refreshVoicesOnReturn = () => {
      if (!document.hidden) refreshVoices()
    }
    synthesis?.addEventListener('voiceschanged', refreshVoices)
    window.addEventListener('focus', refreshVoices)
    window.addEventListener('pageshow', refreshVoices)
    document.addEventListener('visibilitychange', refreshVoicesOnReturn)
    const retryTimer = window.setTimeout(refreshVoices, 1000)
    return () => {
      synthesis?.removeEventListener('voiceschanged', refreshVoices)
      window.removeEventListener('focus', refreshVoices)
      window.removeEventListener('pageshow', refreshVoices)
      document.removeEventListener('visibilitychange', refreshVoicesOnReturn)
      window.clearTimeout(retryTimer)
    }
  }, [])

  useEffect(() => {
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches || Boolean((navigator as Navigator & { standalone?: boolean }).standalone)
    setAppInstalled(isStandalone)

    const onInstallAvailable = (event: Event) => {
      event.preventDefault()
      setInstallPrompt(event as InstallPromptEvent)
    }
    const onInstalled = () => {
      setAppInstalled(true)
      setInstallPrompt(null)
    }

    window.addEventListener('beforeinstallprompt', onInstallAvailable)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onInstallAvailable)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    startGame(canvas, setGame)
    return () => stopGame()
  }, [])

  const start = (level: number) => {
    setHelpOpen(false)
    sendGameAction({ type: 'start', level })
  }

  const installApp = async () => {
    if (!installPrompt) return
    await installPrompt.prompt()
    const choice = await installPrompt.userChoice
    if (choice.outcome === 'accepted') setAppInstalled(true)
    setInstallPrompt(null)
  }

  const isAppleMobile = /iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)

  const resetProgress = () => {
    if (window.confirm('Hapus semua bintang dan kemajuan belajar di browser ini?')) {
      sendGameAction({ type: 'reset-progress' })
    }
  }

  const info = MODE_INFO[game.mode]
  const lesson = getLesson(game.level)
  const nextLevel = Math.min(game.progress.completedLevels.length + 1, LESSONS.length)
  const nextCountingLesson = COUNTING_LESSONS.find((countingLesson) => countingLesson.level === game.level + 1)

  useEffect(() => {
    if (game.phase !== 'modes') return
    const currentChapter = CURRICULUM_CHAPTERS.findIndex((chapter) => chapter.lessons.some((chapterLesson) => chapterLesson.level === nextLevel))
    if (currentChapter >= 0) setOpenChapters([currentChapter])
  }, [game.phase, nextLevel])

  const toggleChapter = (chapterIndex: number) => {
    setOpenChapters((opened) => opened.includes(chapterIndex)
      ? opened.filter((index) => index !== chapterIndex)
      : [...opened, chapterIndex])
  }
  const isPlaying = game.phase === 'playing'
  const showWorldUI = isPlaying || game.phase === 'paused'

  return (
    <div id="game-root" className={`phase-${game.phase}`}>
      <canvas id="game-canvas" ref={canvasRef} aria-label="Dunia permainan NusaKata 3D" />
      <div className="soft-vignette" aria-hidden="true" />

      <header className="topbar">
        <div className="topbar__brand-group">
          {game.phase !== 'title' && (
            <button className={`back-button glass ${game.phase === 'modes' ? 'back-button--labeled' : ''}`} onClick={() => sendGameAction({ type: 'home' })} aria-label="Kembali ke halaman awal" title="Kembali ke halaman awal">
              <ArrowLeft size={19} /><span>Kembali</span>
            </button>
          )}
          {game.phase === 'title' ? <Brand /> : (
            <button className="brand-button" onClick={() => sendGameAction({ type: 'home' })} aria-label="Kembali ke beranda">
              <Brand compact />
            </button>
          )}
        </div>

        {showWorldUI && (
          <div className="mission-status glass">
            <div className="mission-status__line">
              <span style={{ color: info.color }}>{game.mode === 'hitung' ? lesson.title : `Level ${game.level}: ${lesson.title}`}</span>
              <span>Soal {game.questionIndex + 1}/{game.totalQuestions}</span>
            </div>
            <div className="progress-track" aria-label={`Kemajuan ${game.questionIndex + 1} dari ${game.totalQuestions}`}>
              {Array.from({ length: game.totalQuestions }, (_, index) => (
                <span key={index} className={index < game.questionIndex ? 'done' : index === game.questionIndex ? 'current' : ''} />
              ))}
            </div>
          </div>
        )}

        <div className="topbar__actions">
          {game.phase === 'title' && (
            <div className="total-stars glass" title="Bintang yang telah kamu kumpulkan">
              <img src="/assets/branding/rewards/star-badge.svg" alt="" /> <strong>{game.progress.totalStars}</strong>
            </div>
          )}
          {game.phase !== 'title' && (
            <div
              className="speech-status glass speech-status--ready"
              role="status"
              title={selectedVoiceURI === BUNDLED_INDONESIAN_VOICE_URI ? 'Suara Indonesia Andika tersimpan di game · tidak perlu memasang TTS' : `Suara Indonesia aktif: ${indonesianVoices.find((voice) => voice.voiceURI === selectedVoiceURI)?.name ?? 'tersedia'}`}
            >
              <Volume2 size={15} />
              <span>{selectedVoiceURI === BUNDLED_INDONESIAN_VOICE_URI ? 'Suara ID · Offline' : `Suara ID · ${indonesianVoices.find((voice) => voice.voiceURI === selectedVoiceURI)?.name ?? 'Siap'}`}</span>
            </div>
          )}
          {showWorldUI && <Hearts count={game.hearts} />}
          <SoundButton muted={game.muted} />
          {isPlaying && (
            <button className="icon-button glass" onClick={() => sendGameAction({ type: 'pause' })} aria-label="Jeda permainan" title="Jeda (Esc)">
              <Pause size={22} />
            </button>
          )}
        </div>
      </header>

      {game.phase === 'title' && (
        <main className="title-screen">
          <section className="hero-card">
            <div className="eyebrow"><Sparkles size={16} /> PETUALANGAN BACA &amp; HITUNG</div>
            <h1>Membaca jadi<br /><span>petualangan!</span></h1>
            <p className="hero-copy">Terbang ke pulau huruf, bertemu Kata si rubah, dan kumpulkan bintang sambil belajar.</p>
            <div className="feature-row" aria-label="Fitur permainan">
              <span>✦ Dunia 3D</span>
              <span>🔊 Panduan suara</span>
              <span>🎒 Kelas 1 SD</span>
            </div>
            <div className="speech-settings">
              <label htmlFor="indonesian-voice">Suara pembaca · Bahasa Indonesia</label>
              <div className="speech-settings__stack">
                <div className="speech-settings__controls">
                  <select
                    id="indonesian-voice"
                    value={selectedVoiceURI}
                    onChange={(event) => {
                      const voiceURI = event.target.value
                      setSelectedVoiceURI(voiceURI)
                      setPreferredIndonesianVoiceURI(voiceURI)
                      speakIndonesian('Halo! Ayo belajar membaca bersama NusaKata.', game.muted)
                    }}
                  >
                    <option value={BUNDLED_INDONESIAN_VOICE_URI}>Suara Andika · bawaan game &amp; offline</option>
                    {indonesianVoices.map((voice) => (
                      <option key={voice.voiceURI} value={voice.voiceURI}>{voice.name} · {voice.lang}</option>
                    ))}
                  </select>
                  <button type="button" className="speech-preview" onClick={() => speakIndonesian('Halo! Ayo belajar membaca bersama NusaKata.', game.muted)} disabled={game.muted || !speechAssetsReady} aria-label="Dengarkan contoh suara">
                    <Volume2 size={18} /> Coba
                  </button>
                </div>
                <label className="speech-speed-control" htmlFor="speech-speed">
                  <span>Kecepatan suara</span>
                  <select id="speech-speed" value={speechRate} onChange={(event) => {
                    const rate = Number(event.target.value) as SpeechRate
                    setSpeechRate(rate)
                    setSpeechRatePreference(rate)
                  }}>
                    <option value={0.68}>Pelan</option>
                    <option value={0.82}>Sedang</option>
                    <option value={1}>Lebih cepat</option>
                  </select>
                </label>
                <span className="speech-muted-hint">
                  {!speechAssetsReady
                    ? 'Menyiapkan audio Bahasa Indonesia…'
                    : speechAssetsAvailable
                      ? 'Suara Andika sudah tersimpan di game, gratis, dan dapat dipakai tanpa memasang TTS. Pilih suara perangkat jika ingin menggunakannya.'
                      : 'Audio bawaan belum termuat. Muat ulang halaman saat tersambung ke internet, lalu coba lagi.'}
                </span>
                {game.muted && <span className="speech-muted-hint">Suara sedang dimatikan. Nyalakan ikon speaker di pojok layar untuk mendengar.</span>}
              </div>
            </div>
            <button className="primary-button hero-button" onClick={() => sendGameAction({ type: 'show-modes' })} disabled={!speechAssetsReady}>
              {speechAssetsReady ? 'Mulai Petualangan' : 'Menyiapkan suara…'} <img className="menu-icon-start" src="/assets/branding/icons/menu-play.svg" alt="" />
            </button>
            <button className="text-button" onClick={() => setHelpOpen(true)}>
              <img className="menu-icon-small" src="/assets/branding/icons/menu-help.svg" alt="" /> Cara bermain
            </button>
            {!appInstalled && installPrompt && (
              <button className="install-app-button" onClick={() => void installApp()}>
                <Download size={16} /> Pasang aplikasi di perangkat
              </button>
            )}
            {!appInstalled && !installPrompt && isAppleMobile && (
              <p className="install-app-hint"><Download size={14} /> Di Safari: tekan <b>Bagikan</b>, lalu <b>Tambahkan ke Layar Utama</b>.</p>
            )}
            <p className="local-note">Progres tersimpan otomatis di perangkat ini.</p>
            <a className="kastriva-link" href="https://kastriva.web.id" target="_blank" rel="noopener noreferrer">Kunjungi kastriva.web.id <ArrowRight size={14} /></a>
          </section>
          <div className="character-caption" aria-hidden="true">
            <img src="/assets/branding/mascot/kata-wave.png" alt="" />
            <span>Halo! Aku <strong>Nusa</strong> 👋<small>Ayo belajar bersama!</small></span>
          </div>
        </main>
      )}

      {game.phase === 'modes' && (
        <main className="mode-screen">
          <section className="mode-panel">
            <div className="section-heading">
              <span className="section-kicker"><Map size={17} /> JALUR BELAJAR MEMBACA</span>
              <h1>Langkah demi langkah</h1>
              <p>Kenali semua huruf, latih suku kata satu per satu, lalu baca kata, frasa, dan kalimat. Selesaikan level untuk membuka pelajaran berikutnya.</p>
            </div>
            <div className="curriculum-progress" aria-label={`${game.progress.completedLevels.length} dari ${LESSONS.length} level selesai`}>
              <div><strong>{game.progress.completedLevels.length} dari {LESSONS.length} level selesai</strong><span>{game.progress.totalStars} bintang terkumpul</span></div>
              <div className="curriculum-progress__track"><span style={{ width: `${game.progress.completedLevels.length / LESSONS.length * 100}%` }} /></div>
              <button className="primary-button curriculum-continue" onClick={() => start(nextLevel)}>Lanjut Level {nextLevel}<ArrowRight size={20} /></button>
            </div>
            <section className="counting-island-panel" aria-label="Tahapan Pulau Berhitung">
              <div className="counting-stage-heading">
                <span className="counting-shortcut__icon"><Calculator size={22} /></span>
                <span className="counting-shortcut__copy"><strong>Pulau Berhitung</strong><small>Belajar berurutan: hitung, tambah, lalu kurangi</small></span>
              </div>
              <div className="counting-stage-grid">
                {COUNTING_LESSONS.map((countingLesson, index) => {
                  const completed = game.progress.completedMathLevels.includes(countingLesson.level)
                  const unlocked = index === 0 || game.progress.completedMathLevels.includes(COUNTING_LESSONS[index - 1].level)
                  return (
                    <button
                      key={countingLesson.level}
                      className={`counting-stage ${completed ? 'counting-stage--complete' : ''} ${unlocked ? '' : 'counting-stage--locked'}`}
                      onClick={() => unlocked && start(countingLesson.level)}
                      disabled={!unlocked}
                      aria-label={unlocked ? `${completed ? 'Ulangi' : 'Mulai'} tahap ${index + 1}: ${countingLesson.title}` : `${countingLesson.title}, selesaikan tahap sebelumnya lebih dulu`}
                    >
                      <span className="counting-stage__number">{completed ? <Check size={14} /> : String(index + 1).padStart(2, '0')}</span>
                      <strong>{countingLesson.title}</strong>
                      <small>{countingLesson.focus}</small>
                      <span className="counting-stage__action">{completed ? 'Ulangi' : unlocked ? 'Mulai' : 'Terkunci'} <ArrowRight size={14} /></span>
                    </button>
                  )
                })}
              </div>
              <fieldset className="counting-speech-choice">
                <legend>Pelafalan jawaban soal berhitung</legend>
                <label>
                  <input type="radio" name="counting-answer-speech" checked={!countingReadsAnswer} onChange={() => {
                    setCountingReadsAnswer(false)
                    setCountingAnswerReadPreference(false)
                  }} />
                  Jangan bacakan jawaban
                </label>
                <label>
                  <input type="radio" name="counting-answer-speech" checked={countingReadsAnswer} onChange={() => {
                    setCountingReadsAnswer(true)
                    setCountingAnswerReadPreference(true)
                  }} />
                  Bacakan jawaban
                </label>
              </fieldset>
            </section>
            <h2 className="curriculum-chapter"><BookOpen size={18} /> Jalur membaca <small>8 bab · 52 level</small></h2>
            <div className="curriculum-chapters">
              {CURRICULUM_CHAPTERS.map((chapter, chapterIndex) => {
                const isOpen = openChapters.includes(chapterIndex)
                const completedCount = chapter.lessons.filter((chapterLesson) => game.progress.completedLevels.includes(chapterLesson.level)).length
                const firstLevel = chapter.lessons[0]?.level
                const unlocked = firstLevel === 1 || game.progress.completedLevels.includes(firstLevel - 1)
                return (
                  <section className={`curriculum-section ${unlocked ? '' : 'curriculum-section--locked'}`} key={chapter.title}>
                    <button
                      className="curriculum-section__toggle"
                      onClick={() => toggleChapter(chapterIndex)}
                      aria-expanded={isOpen}
                      aria-controls={`curriculum-chapter-${chapterIndex}`}
                    >
                      <span className="curriculum-section__number">{String(chapterIndex + 1).padStart(2, '0')}</span>
                      <span className="curriculum-section__copy"><strong>{chapter.title}</strong><small>{chapter.description}</small></span>
                      <span className="curriculum-section__progress">{completedCount}/{chapter.lessons.length} selesai</span>
                      <ChevronDown className={isOpen ? 'curriculum-section__chevron curriculum-section__chevron--open' : 'curriculum-section__chevron'} size={19} />
                    </button>
                    {isOpen && (
                      <div className="mode-grid curriculum-grid" id={`curriculum-chapter-${chapterIndex}`}>
                        {chapter.lessons.map((chapterLesson) => {
                          const modeInfo = MODE_INFO[chapterLesson.mode]
                          const completed = game.progress.completedLevels.includes(chapterLesson.level)
                          const lessonUnlocked = chapterLesson.level === 1 || game.progress.completedLevels.includes(chapterLesson.level - 1)
                          return (
                            <button
                              key={chapterLesson.level}
                              className={`mode-card mode-card--${chapterLesson.mode} curriculum-card ${lessonUnlocked ? '' : 'curriculum-card--locked'}`}
                              style={{ '--mode-color': modeInfo.color } as React.CSSProperties}
                              onClick={() => lessonUnlocked && start(chapterLesson.level)}
                              disabled={!lessonUnlocked}
                              aria-label={lessonUnlocked ? `Mulai level ${chapterLesson.level}: ${chapterLesson.title}` : `Level ${chapterLesson.level}: ${chapterLesson.title}, terkunci`}
                            >
                              <span className="mode-card__number">LEVEL {String(chapterLesson.level).padStart(2, '0')}</span>
                              {completed && <span className="mode-card__complete"><Check size={14} /> Selesai</span>}
                              {!lessonUnlocked && <span className="curriculum-lock"><Lock size={14} /></span>}
                              <span className="mode-card__icon curriculum-card__icon">{chapterLesson.level <= 26 ? chapterLesson.title.replace('Huruf ', '') : modeInfo.icon}</span>
                              <strong>{chapterLesson.title}</strong>
                              <small>{chapterLesson.focus}</small>
                              <span className="mode-card__go"><Play size={15} fill="currentColor" /> {completed ? 'Ulangi' : lessonUnlocked ? 'Mulai' : 'Selesaikan level sebelumnya'}</span>
                            </button>
                          )
                        })}
                      </div>
                    )}
                  </section>
                )
              })}
            </div>
            <p className="curriculum-note">Setiap tahap berisi 15 soal. Huruf dipelajari kumulatif; berhitung dimulai dari menghitung benda, lalu penjumlahan dan pengurangan.</p>
            <div className="mode-footer">
              <span><Star size={17} fill="currentColor" /> {game.progress.totalStars} bintang terkumpul</span>
              <button className="text-button" onClick={() => setHelpOpen(true)}><img className="menu-icon-small" src="/assets/branding/icons/menu-help.svg" alt="" /> Cara bermain</button>
            </div>
          </section>
        </main>
      )}

      {showWorldUI && (
        <main className="play-screen" aria-hidden={game.phase === 'paused'}>
          <section className={`question-card question-card--${game.mode}`}>
            <div className="question-card__topline">
              <span className="question-mode" style={{ backgroundColor: info.color }}>{game.mode === 'hitung' ? lesson.title : `Level ${game.level} · ${lesson.title}`}</span>
              <button className="listen-button" onClick={() => sendGameAction({ type: game.feedback === 'idle' ? 'speak' : 'speak-feedback' })} disabled={game.muted} title={game.muted ? 'Nyalakan suara untuk mendengar' : game.feedback === 'idle' ? 'Ulangi bacaan soal' : 'Ulangi suara jawaban'}>
                <Volume2 size={18} /> {game.feedback === 'idle' ? 'Ulangi suara' : 'Ulangi jawaban'}
              </button>
            </div>
            <p>{game.question.prompt}</p>
            {game.question.visual && <div className="question-visual">{game.question.visual}</div>}
            <div className={`question-display ${game.question.display.length > 12 ? 'question-display--long' : ''}`}>{game.question.display}</div>
          </section>

          <div className={`feedback-banner feedback-banner--${game.feedback}`} role="status" aria-live="polite">
            {game.feedback === 'correct' && <><img src="/assets/branding/mascot/kata-wave.png" alt="" /><span>🌟</span><strong>Hebat! Jawabanmu benar!</strong><span className="feedback-answer">{game.question.options[game.question.correct].label}</span></>}
            {game.feedback === 'wrong' && <><img src="/assets/branding/mascot/kata-wave.png" alt="" /><span>💡</span><strong>Belum tepat. Jawaban yang benar:</strong><span className="feedback-answer">{game.question.options[game.question.correct].label}</span></>}
          </div>

          <section className="answers" aria-label="Pilihan jawaban">
            {game.question.options.map((option, index) => {
              const isCorrect = game.feedback !== 'idle' && index === game.question.correct
              const isWrong = game.feedback === 'wrong' && index === game.answered
              return (
                <button
                  key={`${game.questionIndex}-${index}`}
                  className={`answer-card answer-card--${index + 1} ${game.selected === index ? 'selected' : ''} ${isCorrect ? 'correct' : ''} ${isWrong ? 'wrong' : ''}`}
                  onClick={() => sendGameAction({ type: 'answer', index })}
                  disabled={game.feedback !== 'idle' || game.phase === 'paused'}
                  aria-label={`Jawaban ${index + 1}: ${option.label}`}
                >
                  <span className="answer-key">{index + 1}</span>
                  {option.emoji && <span className="answer-emoji">{option.emoji}</span>}
                  <strong className={option.emoji ? 'answer-label answer-label--small' : 'answer-label'}>{option.label}</strong>
                  {isCorrect && <span className="answer-check"><Check size={22} strokeWidth={4} /></span>}
                </button>
              )
            })}
          </section>
          <div className="play-hint"><MousePointer2 size={15} /> Klik jawaban <span>•</span> <Keyboard size={16} /> ← → lalu Enter</div>
        </main>
      )}

      {game.phase === 'paused' && (
        <div className="modal-backdrop">
          <section className="modal-card pause-card" role="dialog" aria-modal="true" aria-labelledby="pause-title">
            <div className="modal-icon modal-icon--purple"><Pause size={34} /></div>
            <span className="section-kicker">ISTIRAHAT SEJENAK</span>
            <h2 id="pause-title">Permainan dijeda</h2>
            <p>Kata akan menunggumu di sini.</p>
            <button className="primary-button" onClick={() => sendGameAction({ type: 'resume' })}><Play size={21} fill="currentColor" /> Lanjut Bermain</button>
            <div className="modal-actions-row">
              <button className="secondary-button" onClick={() => sendGameAction({ type: 'restart' })}><RotateCcw size={18} /> Ulangi</button>
              <button className="secondary-button" onClick={() => sendGameAction({ type: 'home' })}><img className="menu-icon-small" src="/assets/branding/icons/menu-home.svg" alt="" /> Beranda</button>
            </div>
            <small>Tekan Esc untuk melanjutkan</small>
          </section>
        </div>
      )}

      {game.phase === 'victory' && (
        <div className="modal-backdrop celebration">
          <section className="modal-card result-card" role="dialog" aria-modal="true" aria-labelledby="victory-title">
            <div className="result-rays" aria-hidden="true" />
            <img className="result-mascot" src="/assets/branding/mascot/kata-wave.png" alt="Kata ikut merayakan keberhasilanmu" />
            <div className="modal-icon modal-icon--gold"><img src="/assets/branding/rewards/trophy.svg" alt="" /></div>
            <span className="section-kicker">PULAU BERHASIL DIJELAJAHI</span>
            <h2 id="victory-title">Kamu hebat!</h2>
            <p>Kata bangga sekali denganmu.</p>
            <div className="result-stars" aria-label={`${game.runStars} bintang`}>
              {[0, 1, 2, 3, 4].map((star) => <img key={star} src="/assets/branding/rewards/star-badge.svg" alt="" className={star < game.runStars ? 'earned' : ''} />)}
            </div>
            <div className="result-stats">
              <span><strong>{game.correctAnswers}/{game.totalQuestions}</strong> Jawaban benar</span>
              <span><strong>+{game.runStars}</strong> Bintang baru</span>
            </div>
            {game.missedQuestions.length > 0 && (
              <button className="secondary-button review-missed-button" onClick={() => sendGameAction({ type: 'review-missed' })}>
                <RotateCcw size={18} /> Latih ulang {game.missedQuestions.length} soal yang salah
              </button>
            )}
            {game.mode === 'hitung'
              ? nextCountingLesson
                ? <button className="primary-button" onClick={() => start(nextCountingLesson.level)}><Calculator size={21} /> Lanjut {nextCountingLesson.title} <ArrowRight size={20} /></button>
                : <button className="primary-button" onClick={() => sendGameAction({ type: 'show-modes' })}><Map size={21} /> Tahap berhitung selesai <ArrowRight size={20} /></button>
              : game.level < LESSONS.length
              ? <button className="primary-button" onClick={() => start(nextLevel)}><Map size={21} /> Level Berikutnya <ArrowRight size={20} /></button>
              : <button className="primary-button" onClick={() => sendGameAction({ type: 'show-modes' })}><Trophy size={21} /> Jalur Membaca Tamat</button>}
            <button className="text-button" onClick={() => sendGameAction({ type: 'show-modes' })}>Lihat semua level</button>
            <button className="text-button" onClick={() => sendGameAction({ type: 'restart' })}><RotateCcw size={17} /> Mainkan lagi</button>
          </section>
        </div>
      )}

      {game.phase === 'gameover' && (
        <div className="modal-backdrop">
          <section className="modal-card result-card" role="dialog" aria-modal="true" aria-labelledby="retry-title">
            <div className="modal-icon modal-icon--coral modal-icon--mascot"><img src="/assets/branding/mascot/kata-wave.png" alt="Kata si rubah menyemangatimu" /></div>
            <span className="section-kicker">BELAJAR ITU PETUALANGAN</span>
            <h2 id="retry-title">Ayo coba lagi!</h2>
            <p>Tidak apa-apa salah. Setiap mencoba membuatmu makin pintar.</p>
            <div className="encouragement">Kamu sudah menjawab <strong>{game.correctAnswers} soal</strong> dengan benar! 🌱</div>
            <button className="primary-button" onClick={() => sendGameAction({ type: 'restart' })}><RotateCcw size={21} /> Coba Lagi</button>
            {game.missedQuestions.length > 0 && (
              <button className="secondary-button review-missed-button" onClick={() => sendGameAction({ type: 'review-missed' })}>
                <BookOpen size={18} /> Latih ulang {game.missedQuestions.length} soal yang salah
              </button>
            )}
            <button className="text-button" onClick={() => sendGameAction({ type: 'show-modes' })}><Map size={17} /> Pilih pulau lain</button>
          </section>
        </div>
      )}

      {helpOpen && (
        <div className="modal-backdrop modal-backdrop--help" onClick={(event) => { if (event.target === event.currentTarget) setHelpOpen(false) }}>
          <section className="modal-card help-card" role="dialog" aria-modal="true" aria-labelledby="help-title">
            <button className="modal-close" onClick={() => setHelpOpen(false)} aria-label="Tutup cara bermain"><X size={22} /></button>
            <img className="help-mascot" src="/assets/branding/mascot/kata-wave.png" alt="Kata si rubah siap membantu" />
            <span className="section-kicker">CARA BERMAIN</span>
            <h2 id="help-title">Tiga langkah kecil</h2>
            <ol className="help-steps">
              <li><span>1</span><div><strong>Baca atau dengarkan</strong><p>Soal dibacakan otomatis. Tekan <b>Ulangi suara</b> jika ingin mendengarnya lagi.</p></div></li>
              <li><span>2</span><div><strong>Pilih portal jawaban</strong><p>Klik atau sentuh kartu jawaban. Bisa juga tekan angka 1, 2, atau 3.</p></div></li>
              <li><span>3</span><div><strong>Kumpulkan bintang</strong><p>Jawab 15 soal. Jika salah, kamu akan melihat jawaban yang benar.</p></div></li>
            </ol>
            <div className="keyboard-help"><Keyboard size={22} /><span><b>← →</b> memilih &nbsp; <b>Enter</b> menjawab &nbsp; <b>Esc</b> jeda</span></div>
            <button className="primary-button" onClick={() => setHelpOpen(false)}>Siap Belajar! <Check size={20} /></button>
            <button className="reset-button" onClick={resetProgress}>Atur ulang progres di perangkat ini</button>
          </section>
        </div>
      )}

      <div className="sr-only" aria-live="polite">
        {game.phase === 'playing' ? `${game.question.prompt} ${game.question.display}` : ''}
      </div>
    </div>
  )
}

