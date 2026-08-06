"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  analyzeScramble,
  normalizeMemo,
  pairMemo,
  validateMemo,
  type CubeAnalysis,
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
    <div className={`cube-face face-${face.toLowerCase()}`} aria-label={`${face} face`}>
      {stickers.map((color, index) => (
        <span
          className="sticker"
          key={`${face}-${index}`}
          style={{ backgroundColor: FACE_COLORS[color] }}
        />
      ))}
    </div>
  );
}

function CubeNet({ analysis }: { analysis: CubeAnalysis | null }) {
  if (!analysis) {
    return <div className="cube-loading">Reading scramble…</div>;
  }

  return (
    <div className="cube-net" aria-label="Cube state after the scramble">
      {(["U", "L", "F", "R", "B", "D"] as const).map((face) => (
        <Face key={face} face={face} stickers={analysis.facelets[face]} />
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
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const startedAt = useRef(0);
  const finalElapsed = useRef(0);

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
  }

  function startMemo() {
    startedAt.current = performance.now();
    setElapsed(0);
    setFeedback(null);
    setShowSolution(false);
    setPhase("timing");
  }

  function finishMemo() {
    const seconds = (performance.now() - startedAt.current) / 1000;
    finalElapsed.current = seconds;
    setElapsed(seconds);
    setPhase("entry");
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

  const memoButton =
    phase === "ready"
      ? { label: "Start memo", action: startMemo }
      : phase === "timing"
        ? { label: "Finish memo", action: finishMemo }
        : { label: "New scramble", action: resetWithNewScramble };

  return (
    <main>
      <header className="site-header">
        <a className="brand" href="#top" aria-label="Memo Lab home">
          <span className="brand-mark">M</span>
          <span>memo / lab</span>
        </a>
        <div className="method-pill">
          <span /> OLD POCHMANN · SPEFFZ
        </div>
        <div className="header-note">3×3 BLINDFOLD</div>
      </header>

      <section className="workspace" id="top">
        <div className="scramble-header">
          <div>
            <p className="eyebrow">SCRAMBLE / {String(scrambleNumber).padStart(3, "0")}</p>
            <h1>{scramble}</h1>
          </div>
          <button
            className="icon-button"
            onClick={resetWithNewScramble}
            aria-label="Generate a new scramble"
            title="New scramble"
          >
            ↻
          </button>
        </div>

        <div className="training-grid">
          <section className="panel cube-panel">
            <div className="panel-heading">
              <div>
                <p className="eyebrow">SCRAMBLED STATE</p>
                <h2>Hold this orientation</h2>
              </div>
              <div className="orientation-key">
                <span className="white-dot" /> WHITE TOP
                <span className="green-dot" /> GREEN FRONT
              </div>
            </div>
            <CubeNet analysis={analysis} />
            <p className="cube-caption">
              Apply the scramble with white on top and green facing you.
            </p>
          </section>

          <aside className="timer-panel">
            <div className="timer-topline">
              <span className={phase === "timing" ? "live-dot active" : "live-dot"} />
              {phase === "timing" ? "MEMORIZING" : phase === "ready" ? "READY" : "MEMO TIME"}
            </div>
            <div className="timer-value" aria-live="polite">
              {formatTime(elapsed)}
            </div>
            <button className="primary-button" onClick={memoButton.action} disabled={!analysis}>
              {memoButton.label} <span>→</span>
            </button>
            <p className="timer-tip">
              {phase === "timing"
                ? "Trace edges and corners. Stop when the full memo is locked in."
                : phase === "ready"
                  ? "Start the clock when you are ready to inspect the cube."
                  : "The clock is locked. Enter the targets you memorized below."}
            </p>
          </aside>
        </div>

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
            <span>VALID MEMOS</span>
            <strong>{String(attempts.length).padStart(2, "0")}</strong>
          </div>
          <div>
            <span>AVERAGE</span>
            <strong>{attempts.length ? formatTime(stats.average) : "—"}</strong>
          </div>
          <div>
            <span>PERSONAL BEST</span>
            <strong>{attempts.length ? formatTime(stats.best) : "—"}</strong>
          </div>
          <p>Saved on this device · last 50 valid attempts</p>
        </section>
      </section>
    </main>
  );
}
