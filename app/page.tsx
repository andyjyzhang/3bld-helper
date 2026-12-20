"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  analyzeScramble,
  getTraceInfo,
  normalizeMemo,
  pairMemo,
  submitTraceTarget,
  validateMemo,
  type CubeAnalysis,
  type OrbitName,
  type StickerState,
} from "../lib/blindfold";

const INITIAL_SCRAMBLE =
  "R2 U' F2 D B2 L2 U' R2 B' D2 F' L U2 B2 D' R F2 U L2 B";

const FACES = ["U", "D", "F", "B", "R", "L"];
const SUFFIXES = ["", "'", "2"];
const AXIS: Record<string, string> = {
  U: "UD",
  D: "UD",
  F: "FB",
  B: "FB",
  R: "RL",
  L: "RL",
};

const FACE_COLORS: Record<string, string> = {
  U: "#f8f7f1",
  D: "#f5d84b",
  F: "#45a96b",
  B: "#4279c5",
  R: "#d65a4a",
  L: "#ee933f",
};

const FACE_LETTERS: Record<string, string[]> = {
  U: ["A", "A", "B", "D", "", "B", "D", "C", "C"],
  L: ["E", "E", "F", "H", "", "F", "H", "G", "G"],
  F: ["I", "I", "J", "L", "", "J", "L", "K", "K"],
  R: ["M", "M", "N", "P", "", "N", "P", "O", "O"],
  B: ["Q", "Q", "R", "T", "", "R", "T", "S", "S"],
  D: ["U", "U", "V", "X", "", "V", "X", "W", "W"],
};

// Stickers belonging to the Old Pochmann buffer pieces: UR edge (B/M) and UBL corner (A/E/R).
const BUFFER_STICKERS: Record<string, number[]> = {
  U: [0, 5],
  L: [0],
  R: [1],
  B: [2],
};

const PHASES = [
  { key: "memo", label: "MEMO" },
  { key: "recall", label: "RECALL" },
  { key: "check", label: "CHECK" },
] as const;

type Attempt = { seconds: number; date: string };

function makeScramble() {
  const moves: string[] = [];
  let previousAxis = "";

  for (let index = 0; index < 21; index += 1) {
    const candidates = FACES.filter((face) => AXIS[face] !== previousAxis);
    const face = candidates[Math.floor(Math.random() * candidates.length)];
    const suffix = SUFFIXES[Math.floor(Math.random() * SUFFIXES.length)];
    moves.push(`${face}${suffix}`);
    previousAxis = AXIS[face];
  }

  return moves.join(" ");
}

function formatTime(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds - minutes * 60;
  return `${String(minutes).padStart(2, "0")}:${remainder
    .toFixed(1)
    .padStart(4, "0")}`;
}

function Face({ face, stickers }: { face: string; stickers: string[] }) {
  return (
    <div className="cube-face" aria-label={`${face} face`}>
      {stickers.map((color, index) => (
        <span
          className="sticker"
          key={`${face}-${index}`}
          style={{ backgroundColor: FACE_COLORS[color] }}
          data-color={color}
        />
      ))}
    </div>
  );
}

function CubeNet({
  analysis,
  showLetters = false,
}: {
  analysis: CubeAnalysis | null;
  showLetters?: boolean;
}) {
  if (!analysis) {
    return <div className="cube-loading">Reading scramble…</div>;
  }

  return (
    <div className="cube-net" aria-label="Cube state after the scramble">
      {(["U", "L", "F", "R", "B", "D"] as const).map((face) => (
        <div className={`face-wrap face-${face.toLowerCase()}`} key={face}>
          <Face face={face} stickers={analysis.facelets[face]} />
          {showLetters && (
            <div className="face-letter-grid" aria-hidden="true">
              {FACE_LETTERS[face].map((letter, index) => (
                <span
                  key={`${face}-letter-${index}`}
                  data-color={analysis.facelets[face][index]}
                  className={
                    BUFFER_STICKERS[face]?.includes(index) ? "buffer" : undefined
                  }
                >
                  {letter}
                </span>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

export default function Home() {
  const [scramble, setScramble] = useState(INITIAL_SCRAMBLE);
  const [scrambleNumber, setScrambleNumber] = useState(1);
  const [analysis, setAnalysis] = useState<CubeAnalysis | null>(null);
  const [phase, setPhase] = useState<"ready" | "timing" | "entry" | "checked">(
    "ready",
  );
  const [elapsed, setElapsed] = useState(0);
  const [edgeInput, setEdgeInput] = useState("");
  const [cornerInput, setCornerInput] = useState("");
  const [feedback, setFeedback] = useState<{
    success: boolean;
    title: string;
    detail: string;
  } | null>(null);
  const [showSolution, setShowSolution] = useState(false);
  const [showLetters, setShowLetters] = useState(false);
  const [copied, setCopied] = useState(false);
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [traceActive, setTraceActive] = useState(false);
  const [traceComplete, setTraceComplete] = useState(false);
  const [traceOrbit, setTraceOrbit] = useState<OrbitName>("edges");
  const [traceState, setTraceState] = useState<StickerState | null>(null);
  const [traceAnswer, setTraceAnswer] = useState("");
  const [traceTargets, setTraceTargets] = useState<{
    edges: string[];
    corners: string[];
  }>({ edges: [], corners: [] });
  const [traceFeedback, setTraceFeedback] = useState<{
    kind: "correct" | "error" | "hint";
    message: string;
  } | null>(null);
  const startedAt = useRef(0);
  const finalElapsed = useRef(0);
  const traceInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    setAnalysis(null);
    analyzeScramble(scramble).then((result) => {
      if (active) setAnalysis(result);
    });
    return () => {
      active = false;
    };
  }, [scramble]);

  useEffect(() => {
    const saved = window.localStorage.getItem("3bld-memo-attempts");
    if (saved) {
      try {
        setAttempts(JSON.parse(saved));
      } catch {
        window.localStorage.removeItem("3bld-memo-attempts");
      }
    }
  }, []);

  useEffect(() => {
    if (phase !== "timing") return;
    const timer = window.setInterval(() => {
      setElapsed((performance.now() - startedAt.current) / 1000);
    }, 50);
    return () => window.clearInterval(timer);
  }, [phase]);

  const stats = useMemo(() => {
    if (attempts.length === 0) return { average: 0, best: 0 };
    const total = attempts.reduce((sum, attempt) => sum + attempt.seconds, 0);
    return {
      average: total / attempts.length,
      best: Math.min(...attempts.map((attempt) => attempt.seconds)),
    };
  }, [attempts]);

  const traceInfo = useMemo(
    () =>
      traceActive && traceState
        ? getTraceInfo(traceState, traceOrbit)
        : null,
    [traceActive, traceState, traceOrbit],
  );

  function resetWithNewScramble() {
    setScramble(makeScramble());
    setScrambleNumber((number) => number + 1);
    setPhase("ready");
    setElapsed(0);
    finalElapsed.current = 0;
    setEdgeInput("");
    setCornerInput("");
    setFeedback(null);
    setShowSolution(false);
    setTraceActive(false);
    setTraceComplete(false);
    setTraceState(null);
    setTraceAnswer("");
    setTraceTargets({ edges: [], corners: [] });
    setTraceFeedback(null);
  }

  async function copyScramble() {
    try {
      await navigator.clipboard.writeText(scramble);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      setCopied(false);
    }
  }

  function clearHistory() {
    if (!window.confirm("Clear all saved memo times on this device?")) return;
    setAttempts([]);
    window.localStorage.removeItem("3bld-memo-attempts");
  }

  function startMemo() {
    startedAt.current = performance.now();
    setElapsed(0);
    setFeedback(null);
    setShowSolution(false);
    setTraceActive(false);
    setPhase("timing");
  }

  function finishMemo() {
    const seconds = (performance.now() - startedAt.current) / 1000;
    finalElapsed.current = seconds;
    setElapsed(seconds);
    setPhase("entry");
  }

  function startGuidedTrace() {
    if (!analysis) return;
    const edgesSolved = getTraceInfo(analysis.edgeState, "edges").solved;
    const firstOrbit: OrbitName = edgesSolved ? "corners" : "edges";
    const firstState =
      firstOrbit === "edges" ? analysis.edgeState : analysis.cornerState;

    setTraceActive(true);
    setTraceComplete(getTraceInfo(firstState, firstOrbit).solved);
    setTraceOrbit(firstOrbit);
    setTraceState({ ...firstState });
    setTraceAnswer("");
    setTraceTargets({ edges: [], corners: [] });
    setTraceFeedback(null);
    window.setTimeout(() => traceInput.current?.focus(), 0);
  }

  function submitGuidedTarget(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!analysis || !traceState || traceComplete) return;

    const result = submitTraceTarget(traceState, traceAnswer, traceOrbit);
    if (!result.valid) {
      setTraceFeedback({ kind: "error", message: result.reason });
      return;
    }

    const acceptedTarget = traceAnswer.toUpperCase();
    setTraceTargets((current) => ({
      ...current,
      [traceOrbit]: [...current[traceOrbit], acceptedTarget],
    }));
    setTraceAnswer("");

    if (result.solved && traceOrbit === "edges") {
      const cornersSolved = getTraceInfo(
        analysis.cornerState,
        "corners",
      ).solved;
      setTraceOrbit("corners");
      setTraceState({ ...analysis.cornerState });
      setTraceComplete(cornersSolved);
      setTraceFeedback({
        kind: "correct",
        message: cornersSolved
          ? "Trace complete — this scramble had no corner targets."
          : "Edges complete. Now trace the UBL corner buffer.",
      });
    } else if (result.solved) {
      setTraceState(result.state);
      setTraceComplete(true);
      setTraceFeedback({
        kind: "correct",
        message: "Full trace complete. Your memo solves the scramble.",
      });
    } else {
      setTraceState(result.state);
      setTraceFeedback({ kind: "correct", message: result.reason });
    }

    window.setTimeout(() => traceInput.current?.focus(), 0);
  }

  function revealGuidedTarget() {
    if (!traceInfo || traceInfo.solved) return;
    const target = traceInfo.cycleBreak
      ? traceInfo.validCycleBreakTargets[0]
      : traceInfo.expectedTarget;
    setTraceFeedback({
      kind: "hint",
      message: traceInfo.cycleBreak
        ? `One valid cycle break is ${target}. Other unsolved non-buffer pieces also work.`
        : `The next target is ${target}. Follow that piece back to its home sticker.`,
    });
  }

  function checkMemo() {
    if (!analysis) return;
    const invalidInput = /[^A-X\s,./·-]/i.test(`${edgeInput}${cornerInput}`);
    if (invalidInput) {
      setFeedback({
        success: false,
        title: "Check the characters.",
        detail: "Use Speffz letters A–X; spaces, dots, commas, slashes, and dashes are optional separators.",
      });
      return;
    }
    const edgeTargets = normalizeMemo(edgeInput);
    const cornerTargets = normalizeMemo(cornerInput);
    const edgeResult = validateMemo(analysis.edgeState, edgeTargets, "edges");
    const cornerResult = validateMemo(
      analysis.cornerState,
      cornerTargets,
      "corners",
    );
    const success = edgeResult.valid && cornerResult.valid;

    if (success) {
      const nextAttempts = [
        ...attempts,
        { seconds: finalElapsed.current, date: new Date().toISOString() },
      ].slice(-50);
      setAttempts(nextAttempts);
      window.localStorage.setItem(
        "3bld-memo-attempts",
        JSON.stringify(nextAttempts),
      );
      setFeedback({
        success: true,
        title: "Memo checks out.",
        detail: `${edgeTargets.length} edge targets · ${cornerTargets.length} corner targets${
          analysis.parity ? " · parity" : ""
        }`,
      });
      setPhase("checked");
      return;
    }

    const problems = [
      !edgeResult.valid ? `Edges: ${edgeResult.reason}` : "",
      !cornerResult.valid ? `Corners: ${cornerResult.reason}` : "",
    ].filter(Boolean);
    setFeedback({
      success: false,
      title: "Not solved yet.",
      detail: problems.join(" "),
    });
  }

  useEffect(() => {
    function handleShortcut(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      const isTyping =
        target?.isContentEditable ||
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.tagName === "SELECT";

      if (
        isTyping ||
        event.repeat ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey
      ) {
        return;
      }

      if (event.code === "Space" && phase === "ready" && analysis) {
        event.preventDefault();
        startMemo();
        return;
      }

      if (event.code === "Space" && phase === "timing") {
        event.preventDefault();
        finishMemo();
        return;
      }

      if (event.key.toLowerCase() === "n") {
        event.preventDefault();
        resetWithNewScramble();
        return;
      }

      if (event.key.toLowerCase() === "g" && phase === "ready" && analysis) {
        event.preventDefault();
        startGuidedTrace();
        return;
      }

      if (event.key.toLowerCase() === "l") {
        event.preventDefault();
        setShowLetters((value) => !value);
      }
    }

    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, [analysis, phase]);

  const memoButton =
    phase === "ready"
      ? { label: "Start memo", action: startMemo }
      : phase === "timing"
        ? { label: "Finish memo", action: finishMemo }
        : { label: "New scramble", action: resetWithNewScramble };

  const phaseIndex =
    phase === "ready" || phase === "timing" ? 0 : phase === "entry" ? 1 : 2;
  const recentAttempts = attempts.slice(-8).reverse();
  const lettersVisible = showLetters || traceActive;

  return (
    <main>
      <section className="workspace" id="top">
        <div className="scramble-header">
          <div>
            <p className="eyebrow">SCRAMBLE / {String(scrambleNumber).padStart(3, "0")}</p>
            <h1>{scramble}</h1>
          </div>
          <div className="scramble-actions">
            <button
              className="icon-button"
              onClick={copyScramble}
              aria-label={copied ? "Scramble copied" : "Copy scramble"}
              title={copied ? "Copied!" : "Copy scramble"}
            >
              {copied ? (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M5 12.5l4.5 4.5L19 7.5" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="9" y="9" width="11" height="11" rx="2" />
                  <path d="M5 15V6a2 2 0 0 1 2-2h8" />
                </svg>
              )}
            </button>
            <button
              className="icon-button spin"
              onClick={resetWithNewScramble}
              aria-label="Generate a new scramble"
              aria-keyshortcuts="N"
              title="New scramble (N)"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M20 11a8 8 0 1 0-2.3 5.7" />
                <path d="M20 4v7h-7" />
              </svg>
            </button>
          </div>
        </div>

        <div className="training-grid">
          <section className="panel cube-panel">
            <div className="panel-heading">
              <div>
                <p className="eyebrow">SCRAMBLED STATE</p>
                <h2>Hold this orientation</h2>
              </div>
              <div className="panel-tools">
                <div className="orientation-key">
                  <span><i className="white-dot" /> WHITE TOP</span>
                  <span><i className="green-dot" /> GREEN FRONT</span>
                </div>
                <button
                  type="button"
                  className="toggle-chip"
                  aria-pressed={lettersVisible}
                  onClick={() => setShowLetters((value) => !value)}
                  disabled={traceActive}
                  aria-keyshortcuts="L"
                  title="Show Speffz letters (L)"
                >
                  <span className="switch" aria-hidden="true" />
                  SPEFFZ LETTERS <kbd>L</kbd>
                </button>
              </div>
            </div>
            <div className="cube-stage">
              <CubeNet analysis={analysis} showLetters={lettersVisible} />
            </div>
            <p className="cube-caption">
              {lettersVisible
                ? "Speffz letters show each sticker's position. Dashed stickers are the UR edge and UBL corner buffers."
                : "Apply the scramble with white on top and green facing you."}
            </p>
          </section>

          <aside className={phase === "timing" ? "timer-panel is-timing" : "timer-panel"}>
            <ol className="phase-steps" aria-label="Attempt progress">
              {PHASES.map((step, index) => (
                <li
                  key={step.key}
                  className={
                    index < phaseIndex ? "done" : index === phaseIndex ? "current" : ""
                  }
                  aria-current={index === phaseIndex ? "step" : undefined}
                >
                  <span>0{index + 1}</span>
                  {step.label}
                </li>
              ))}
            </ol>

            <div className="timer-body">
              <div className="timer-topline">
                <span className={phase === "timing" ? "live-dot active" : "live-dot"} />
                {phase === "timing" ? "MEMORIZING" : phase === "ready" ? "READY" : "MEMO TIME"}
              </div>
              <div className="timer-value" aria-live="polite">
                {formatTime(elapsed)}
              </div>
              <button
                className="primary-button"
                onClick={memoButton.action}
                disabled={!analysis}
                aria-keyshortcuts="Space"
              >
                {memoButton.label} <span>→</span>
              </button>
              <button
                className="trace-launch"
                onClick={startGuidedTrace}
                disabled={!analysis || phase !== "ready"}
                aria-keyshortcuts="G"
              >
                {traceActive ? "Restart guided trace" : "Learn with guided trace"}
              </button>
              <p className="timer-tip">
                {phase === "timing"
                  ? "Trace edges and corners. Stop when the full memo is locked in."
                  : phase === "ready"
                    ? "Start the clock when you are ready to inspect the cube."
                    : "The clock is locked. Enter the targets you memorized below."}
              </p>
            </div>

            <div className="shortcut-strip" aria-label="Keyboard shortcuts">
              <span><kbd>SPACE</kbd> start / stop</span>
              <span><kbd>N</kbd> new scramble</span>
              <span><kbd>G</kbd> guided trace</span>
              <span><kbd>L</kbd> letters</span>
            </div>
          </aside>
        </div>

        {traceActive && traceInfo && (
          <section className="trace-panel" aria-label="Guided cycle tracing">
            <div className="trace-sidebar">
              <p className="eyebrow">GUIDED CYCLE TRACING</p>
              <h2>Build the memo one target at a time.</h2>
              <p>
                Read the buffer, enter its home sticker, and watch the trace move
                forward. Valid alternative cycle breaks are accepted.
              </p>
              <div className="trace-orbits" aria-label="Trace progress">
                <span className={traceOrbit === "edges" && !traceComplete ? "current" : ""}>
                  01 / EDGES
                  <strong>{traceTargets.edges.length} targets</strong>
                </span>
                <span className={traceOrbit === "corners" && !traceComplete ? "current" : ""}>
                  02 / CORNERS
                  <strong>{traceTargets.corners.length} targets</strong>
                </span>
              </div>
            </div>

            <div className="trace-workspace">
              {!traceComplete ? (
                <>
                  <div className="trace-meta">
                    <span>
                      {traceOrbit.toUpperCase()} · TARGET {String(traceTargets[traceOrbit].length + 1).padStart(2, "0")}
                    </span>
                    <span>{traceInfo.unsolvedPieces} PIECES LEFT</span>
                  </div>
                  <div className="buffer-chip">
                    BUFFER <strong>{traceInfo.bufferName}</strong>
                    <span>{traceInfo.buffer}</span>
                  </div>
                  <h3>
                    {traceInfo.cycleBreak
                      ? "The buffer piece is home. Which unsolved piece will you use to break the next cycle?"
                      : `Which Speffz target is currently in the ${traceInfo.bufferName} buffer?`}
                  </h3>
                  <form className="trace-form" onSubmit={submitGuidedTarget}>
                    <label htmlFor="trace-target">NEXT TARGET</label>
                    <div>
                      <input
                        ref={traceInput}
                        id="trace-target"
                        value={traceAnswer}
                        onChange={(event) => {
                          const letters = normalizeMemo(event.target.value);
                          setTraceAnswer(letters.at(-1) ?? "");
                          setTraceFeedback(null);
                        }}
                        maxLength={1}
                        autoComplete="off"
                        spellCheck={false}
                        aria-describedby="trace-help"
                      />
                      <button type="submit" disabled={!traceAnswer}>
                        Check target →
                      </button>
                    </div>
                  </form>
                  <div className="trace-help-row" id="trace-help">
                    <span>
                      {traceInfo.cycleBreak
                        ? "Any sticker on an unsolved non-buffer piece is valid."
                        : "Trace the piece in the buffer to its home position."}
                    </span>
                    <button type="button" onClick={revealGuidedTarget}>
                      Reveal this target
                    </button>
                  </div>
                </>
              ) : (
                <div className="trace-finished">
                  <span>✓</span>
                  <p className="eyebrow">TRACE COMPLETE</p>
                  <h3>You traced the entire scramble.</h3>
                  <p>Try the same scramble with the memo timer, or generate a new one.</p>
                </div>
              )}

              {traceFeedback && (
                <div className={`trace-feedback ${traceFeedback.kind}`} role="status">
                  {traceFeedback.message}
                </div>
              )}

              <div className="trace-memo-output">
                <div>
                  <span>EDGE TRACE</span>
                  <strong>{pairMemo(traceTargets.edges) || "—"}</strong>
                </div>
                <div>
                  <span>CORNER TRACE</span>
                  <strong>{pairMemo(traceTargets.corners) || "—"}</strong>
                </div>
              </div>
            </div>
          </section>
        )}

        <section className={`memo-panel ${phase === "ready" || phase === "timing" ? "memo-locked" : ""}`}>
          <div className="memo-intro">
            <p className="eyebrow">MEMORIZATION CHECK</p>
            <h2>Enter your letter targets</h2>
            <p>
              Spaces and letter pairs are optional. Any valid cycle-break order is accepted.
            </p>
          </div>

          <div className="memo-fields">
            <label>
              <span>01 / EDGES</span>
              <textarea
                value={edgeInput}
                onChange={(event) => setEdgeInput(event.target.value.toUpperCase())}
                placeholder="e.g. LF DS CQ…"
                disabled={phase === "ready" || phase === "timing" || phase === "checked"}
                rows={2}
                spellCheck={false}
              />
            </label>
            <label>
              <span>02 / CORNERS</span>
              <textarea
                value={cornerInput}
                onChange={(event) => setCornerInput(event.target.value.toUpperCase())}
                placeholder="e.g. KP VX HI…"
                disabled={phase === "ready" || phase === "timing" || phase === "checked"}
                rows={2}
                spellCheck={false}
              />
            </label>
          </div>

          <div className="memo-actions">
            <button
              className="check-button"
              onClick={checkMemo}
              disabled={phase === "ready" || phase === "timing" || phase === "checked" || !analysis}
            >
              Check memo
            </button>
            <button
              className="text-button"
              onClick={() => setShowSolution((value) => !value)}
              disabled={phase === "ready" || phase === "timing" || !analysis}
            >
              {showSolution ? "Hide reference" : "Reveal reference"}
            </button>
          </div>

          {feedback && (
            <div className={feedback.success ? "feedback success" : "feedback error"} role="status">
              <strong>{feedback.title}</strong>
              <span>{feedback.detail}</span>
            </div>
          )}

          {showSolution && analysis && (
            <div className="solution-strip">
              <div>
                <span>EDGE REFERENCE</span>
                <strong>{pairMemo(analysis.edgeMemo) || "Solved"}</strong>
              </div>
              <div>
                <span>CORNER REFERENCE</span>
                <strong>{pairMemo(analysis.cornerMemo) || "Solved"}</strong>
              </div>
              <div>
                <span>PARITY</span>
                <strong>{analysis.parity ? "YES" : "NO"}</strong>
              </div>
            </div>
          )}
        </section>

        <section className="stats-row" aria-label="Session statistics">
          <div>
            <span className="stat-label">VALID MEMOS</span>
            <strong>{String(attempts.length).padStart(2, "0")}</strong>
          </div>
          <div>
            <span className="stat-label">AVERAGE</span>
            <strong>{attempts.length ? formatTime(stats.average) : "—"}</strong>
          </div>
          <div>
            <span className="stat-label">PERSONAL BEST</span>
            <strong>{attempts.length ? formatTime(stats.best) : "—"}</strong>
          </div>
          <div className="recent-cell">
            <div className="recent-head">
              <span className="stat-label">RECENT</span>
              {attempts.length > 0 && (
                <button type="button" className="text-button" onClick={clearHistory}>
                  Clear
                </button>
              )}
            </div>
            {recentAttempts.length ? (
              <ul className="recent-list">
                {recentAttempts.map((attempt) => (
                  <li
                    key={attempt.date}
                    className={attempt.seconds === stats.best ? "pb" : undefined}
                    title={new Date(attempt.date).toLocaleString()}
                  >
                    {formatTime(attempt.seconds)}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="recent-empty">Check a valid memo to start your history.</p>
            )}
          </div>
        </section>
        <p className="stats-note">Saved on this device · last 50 valid attempts</p>

        <Link className="guide-promo" href="/guide">
          <div>
            <p className="eyebrow">WHAT TO LEARN NEXT</p>
            <strong>Follow the method roadmap, from your first blind solve to 3-Style.</strong>
            <p className="promo-path">
              <b>OP</b> → MEMO → <b>M2</b> → OROZCO → <b>3-STYLE</b>
            </p>
          </div>
          <span className="promo-arrow" aria-hidden="true">→</span>
        </Link>
      </section>
    </main>
  );
}
