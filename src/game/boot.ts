import * as THREE from "three";
import { GameLoop } from "./engine";
import { Input } from "./input";
import { AudioSystem } from "./audio";
import { NusaWorld } from "./world";
import { getCountingAnswerReadPreference, speakIndonesian } from "./speech";
import {
  INITIAL_SNAPSHOT,
  getLesson,
  LESSONS,
  makeRound,
  makeRoundFromQuestions,
  readProgress,
  writeProgress,
  type GameAction,
  type GameSnapshot,
  type Question,
} from "./content";

declare global {
  interface Window {
    __gameProbe?: () => { x: number; y: number; z: number };
    __GAME_READY__?: boolean;
    __nusaState?: () => GameSnapshot;
    __gameMetrics?: () => { fps: number; calls: number; triangles: number; renderer: string };
  }
}

const ACTION_EVENT = "nusakata:action";
let session: { dispose: () => void } | null = null;

export function sendGameAction(action: GameAction): void {
  window.dispatchEvent(new CustomEvent<GameAction>(ACTION_EVENT, { detail: action }));
}

export function startGame(canvas: HTMLCanvasElement, onSnapshot: (snapshot: GameSnapshot) => void): void {
  stopGame();

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    preserveDrawingBuffer: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const world = new NusaWorld();
  const input = new Input(canvas);
  const audio = new AudioSystem();
  let snapshot: GameSnapshot = {
    ...INITIAL_SNAPSHOT,
    muted: audio.muted,
    progress: readProgress(),
    question: { ...INITIAL_SNAPSHOT.question, options: INITIAL_SNAPSHOT.question.options.map((o) => ({ ...o })) },
  };
  let questions: Question[] = [snapshot.question];
  let isReviewRound = false;
  let feedbackTimer = 0;
  let feedbackSpeechComplete = true;
  let feedbackSpeechId = 0;
  let autoTarget: number | null = null;
  let pendingAnswer: number | null = null;
  let moving = false;
  let frames = 0;
  let fps = 60;
  let fpsStarted = performance.now();

  const emit = () => {
    onSnapshot({ ...snapshot, progress: { ...snapshot.progress } });
  };

  const speak = (text: string) => {
    return speakIndonesian(text, snapshot.muted);
  };

  const speakCurrentQuestion = () => {
    const text = snapshot.mode === "hitung" && !getCountingAnswerReadPreference()
      ? snapshot.question.spokenPrompt ?? snapshot.question.prompt
      : snapshot.question.spoken;
    speak(text);
  };

  const speakCurrentFeedback = () => {
    const correctAnswer = snapshot.question.options[snapshot.question.correct]?.label ?? "";
    const speechId = ++feedbackSpeechId;
    feedbackSpeechComplete = false;
    void speak(snapshot.feedback === "correct"
      ? `Hebat! Jawabanmu benar. ${correctAnswer}.`
      : `Belum tepat. Jawaban yang benar adalah ${correctAnswer}.`).then(() => {
      if (speechId === feedbackSpeechId) feedbackSpeechComplete = true;
    });
  };

  const setPhase = (phase: GameSnapshot["phase"]) => {
    snapshot = { ...snapshot, phase };
    world.setPhase(phase);
    emit();
  };

  const startMode = (level = snapshot.level, reviewQuestions?: Question[]) => {
    const lesson = getLesson(level);
    isReviewRound = !!reviewQuestions?.length;
    questions = reviewQuestions?.length ? makeRoundFromQuestions(reviewQuestions) : makeRound(lesson.mode, level);
    snapshot = {
      ...snapshot,
      phase: "playing",
      mode: lesson.mode,
      level,
      question: questions[0],
      questionIndex: 0,
      totalQuestions: questions.length,
      hearts: 3,
      correctAnswers: 0,
      runStars: 0,
      streak: 0,
      selected: 1,
      feedback: "idle",
      answered: null,
      missedQuestions: [],
    };
    feedbackTimer = 0;
    feedbackSpeechId += 1;
    feedbackSpeechComplete = true;
    autoTarget = null;
    pendingAnswer = null;
    world.resetFox();
    world.setPhase("playing");
    world.setSelection(1);
    world.setQuestion(questions[0]);
    audio.sfx("ui");
    audio.startMusic();
    speakCurrentQuestion();
    emit();
  };

  const finishAnswer = () => {
    if (pendingAnswer === null || snapshot.phase !== "playing") return;
    const index = pendingAnswer;
    pendingAnswer = null;
    autoTarget = null;
    const correct = index === snapshot.question.correct;
    const hearts = correct ? snapshot.hearts : snapshot.hearts - 1;
    const correctAnswers = snapshot.correctAnswers + (correct ? 1 : 0);
    const runStars = snapshot.runStars + (correct && !isReviewRound ? 1 : 0);
    const progress = { ...snapshot.progress, best: { ...snapshot.progress.best }, completed: [...snapshot.progress.completed] };
    if (correct && !isReviewRound) progress.totalStars += 1;
    const missedQuestions = correct || snapshot.missedQuestions.some((question) => question.prompt === snapshot.question.prompt && question.display === snapshot.question.display)
      ? snapshot.missedQuestions
      : [...snapshot.missedQuestions, snapshot.question];
    snapshot = {
      ...snapshot,
      hearts,
      correctAnswers,
      runStars,
      streak: correct ? snapshot.streak + 1 : 0,
      feedback: correct ? "correct" : "wrong",
      answered: index,
      missedQuestions,
      progress,
    };
    feedbackTimer = correct ? 2.2 : 2.8;
    if (correct && !isReviewRound) writeProgress(progress);
    world.setFeedback(snapshot.feedback, index, snapshot.question.correct);
    audio.sfx(correct ? "win" : "hit");
    speakCurrentFeedback();
    emit();
  };

  const advance = () => {
    if (snapshot.hearts <= 0) {
      autoTarget = null;
      pendingAnswer = null;
      audio.sfx("lose");
      setPhase("gameover");
      return;
    }
    if (snapshot.questionIndex >= snapshot.totalQuestions - 1) {
      if (isReviewRound) {
        world.burst(world.fox.root.position);
        audio.sfx("win");
        setPhase("victory");
        return;
      }
      const completed = snapshot.progress.completed.includes(snapshot.mode)
        ? snapshot.progress.completed
        : [...snapshot.progress.completed, snapshot.mode];
      const previousBest = snapshot.progress.best[snapshot.mode] ?? 0;
      const completedLevels = snapshot.level > 0 && snapshot.level <= LESSONS.length
        ? snapshot.progress.completedLevels.includes(snapshot.level)
          ? snapshot.progress.completedLevels
          : [...snapshot.progress.completedLevels, snapshot.level]
        : snapshot.progress.completedLevels;
      const completedMathLevels = snapshot.mode === "hitung"
        ? [...new Set([...snapshot.progress.completedMathLevels, snapshot.level])]
        : snapshot.progress.completedMathLevels;
      const progress = {
        ...snapshot.progress,
        completed,
        completedLevels,
        completedMathLevels,
        best: { ...snapshot.progress.best, [snapshot.mode]: Math.max(previousBest, snapshot.correctAnswers) },
      };
      snapshot = { ...snapshot, progress };
      writeProgress(progress);
      world.burst(world.fox.root.position);
      audio.sfx("win");
      setPhase("victory");
      return;
    }
    const questionIndex = snapshot.questionIndex + 1;
    snapshot = {
      ...snapshot,
      questionIndex,
      question: questions[questionIndex],
      selected: 1,
      feedback: "idle",
      answered: null,
    };
    world.resetFox();
    world.setSelection(1);
    world.setQuestion(snapshot.question);
    audio.sfx("pickup");
    speakCurrentQuestion();
    emit();
  };

  const choose = (index: number) => {
    if (snapshot.phase !== "playing" || snapshot.feedback !== "idle" || pendingAnswer !== null) return;
    if (index < 0 || index > 2) return;
    autoTarget = index;
    pendingAnswer = index;
    snapshot = { ...snapshot, selected: index };
    world.setSelection(index);
    audio.sfx("move");
    emit();
  };

  const onAction = (event: Event) => {
    const action = (event as CustomEvent<GameAction>).detail;
    switch (action.type) {
      case "show-modes":
        if (snapshot.phase === "title" || snapshot.phase === "victory" || snapshot.phase === "gameover") {
          window.speechSynthesis?.cancel();
          audio.sfx("ui");
          setPhase("modes");
        }
        break;
      case "home":
        autoTarget = null;
        pendingAnswer = null;
        feedbackTimer = 0;
        window.speechSynthesis?.cancel();
        audio.sfx("ui");
        setPhase("title");
        break;
      case "start": startMode(action.level); break;
      case "review-missed":
        if (snapshot.missedQuestions.length > 0) startMode(snapshot.level, snapshot.missedQuestions);
        break;
      case "answer": choose(action.index); break;
      case "pause":
        if (snapshot.phase === "playing") {
          audio.sfx("ui");
          setPhase("paused");
        }
        break;
      case "resume":
        if (snapshot.phase === "paused") {
          audio.sfx("ui");
          setPhase("playing");
        }
        break;
      case "restart": startMode(snapshot.level); break;
      case "toggle-mute":
        audio.toggleMute();
        if (audio.muted) window.speechSynthesis?.cancel();
        snapshot = { ...snapshot, muted: audio.muted };
        emit();
        break;
      case "speak": speakCurrentQuestion(); break;
      case "speak-feedback":
        if (snapshot.feedback !== "idle") speakCurrentFeedback();
        break;
      case "reset-progress":
        try {
          localStorage.removeItem("nusakata.progress.v1");
          localStorage.removeItem("nusakata.progress.v2");
        } catch { /* storage may be blocked */ }
        snapshot = { ...snapshot, progress: readProgress() };
        audio.sfx("ui");
        emit();
        break;
    }
  };
  window.addEventListener(ACTION_EVENT, onAction);

  world.resize(window.innerWidth, window.innerHeight);
  world.setPhase("title");
  world.setQuestion(snapshot.question);
  emit();

  const loop = new GameLoop({
    update: (dt) => {
      if (input.consumeAction("Escape")) {
        if (snapshot.phase === "playing") {
          audio.sfx("ui");
          setPhase("paused");
        } else if (snapshot.phase === "paused") {
          audio.sfx("ui");
          setPhase("playing");
        }
      }

      if (snapshot.phase === "title" && input.consumeAction("Space")) {
        startMode(1);
      } else if (snapshot.phase === "modes" && input.consumeAction("Space")) {
        const nextLevel = Math.min(snapshot.progress.completedLevels.length + 1, LESSONS.length);
        startMode(nextLevel);
      } else if ((snapshot.phase === "victory" || snapshot.phase === "gameover") && input.consumeAction("Space")) {
        startMode(snapshot.level);
      }

      if (snapshot.phase === "paused") {
        world.update(dt * 0.15, false);
        return;
      }

      if (snapshot.phase === "playing") {
        if (snapshot.feedback !== "idle") {
          feedbackTimer -= dt;
          if (feedbackTimer <= 0 && feedbackSpeechComplete) advance();
        } else {
          if (input.consumeAction("Digit1") || input.consumeAction("Numpad1")) choose(0);
          if (input.consumeAction("Digit2") || input.consumeAction("Numpad2")) choose(1);
          if (input.consumeAction("Digit3") || input.consumeAction("Numpad3")) choose(2);
          if (input.consumeAction("Space") || input.consumeAction("Enter")) choose(snapshot.selected);
          if (input.consumeAction("ArrowLeft")) {
            snapshot = { ...snapshot, selected: Math.max(0, snapshot.selected - 1) };
            world.setSelection(snapshot.selected);
            emit();
          }
          if (input.consumeAction("ArrowRight")) {
            snapshot = { ...snapshot, selected: Math.min(2, snapshot.selected + 1) };
            world.setSelection(snapshot.selected);
            emit();
          }
        }

        moving = false;
        if (snapshot.feedback === "idle") {
          if (autoTarget !== null) {
            const targetX = world.getGateX(autoTarget);
            const dx = targetX - world.fox.root.position.x;
            const dz = 0.48 - world.fox.root.position.z;
            const distance = Math.hypot(dx, dz);
            if (distance < 0.12) {
              finishAnswer();
            } else {
              const step = Math.min(distance, dt * 5.8);
              world.fox.root.position.x += (dx / distance) * step;
              world.fox.root.position.z += (dz / distance) * step;
              world.fox.root.rotation.y = Math.atan2(dx, dz);
              moving = true;
            }
          } else if (pendingAnswer === null) {
            const dx = input.moveX;
            const dz = -input.moveZ;
            if (dx !== 0 || dz !== 0) {
              const length = Math.max(1, Math.hypot(dx, dz));
              world.fox.root.position.x = THREE.MathUtils.clamp(world.fox.root.position.x + (dx / length) * 3.3 * dt, -4.15, 4.15);
              world.fox.root.position.z = THREE.MathUtils.clamp(world.fox.root.position.z + (dz / length) * 3.3 * dt, 0.9, 4.15);
              world.fox.root.rotation.y = Math.atan2(dx, dz);
              moving = true;
            }
          }
        }
      } else {
        moving = false;
      }
      world.update(dt, moving);
    },
    render: () => {
      renderer.render(world.scene, world.camera);
      frames++;
      const now = performance.now();
      if (now - fpsStarted >= 1000) {
        fps = Math.round((frames * 1000) / (now - fpsStarted));
        frames = 0;
        fpsStarted = now;
      }
      window.__GAME_READY__ = true;
    },
  });
  loop.start();

  const onResize = () => {
    world.resize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    renderer.setSize(window.innerWidth, window.innerHeight, false);
  };
  window.addEventListener("resize", onResize);

  window.__gameProbe = () => ({
    x: world.fox.root.position.x,
    y: world.fox.root.position.y,
    z: world.fox.root.position.z,
  });
  window.__nusaState = () => snapshot;
  window.__gameMetrics = () => {
    const gl = renderer.getContext();
    const extension = gl.getExtension("WEBGL_debug_renderer_info");
    const rendererName = extension
      ? String(gl.getParameter(extension.UNMASKED_RENDERER_WEBGL))
      : String(gl.getParameter(gl.RENDERER));
    return { fps, calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, renderer: rendererName };
  };

  session = {
    dispose: () => {
      loop.stop();
      window.removeEventListener("resize", onResize);
      window.removeEventListener(ACTION_EVENT, onAction);
      input.dispose();
      audio.dispose();
      window.speechSynthesis?.cancel();
      world.scene.traverse((object) => {
        if (object instanceof THREE.Mesh || object instanceof THREE.Sprite || object instanceof THREE.InstancedMesh) {
          object.geometry?.dispose();
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          for (const mat of materials) {
            if ("map" in mat && mat.map instanceof THREE.Texture) mat.map.dispose();
            mat.dispose();
          }
        }
      });
      renderer.dispose();
      delete window.__gameProbe;
      delete window.__nusaState;
      delete window.__gameMetrics;
      window.__GAME_READY__ = false;
    },
  };
}

export function stopGame(): void {
  session?.dispose();
  session = null;
}
