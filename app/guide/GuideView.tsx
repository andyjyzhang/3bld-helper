"use client";

import Link from "next/link";
import { useMemo, useSyncExternalStore } from "react";
import { STAGES, type Resource, type ResourceKind } from "../../lib/guide";

const PROGRESS_KEY = "memo-lab-guide-progress";

// Tiny localStorage-backed store so progress hydrates without a setState-in-effect.
const progressListeners = new Set<() => void>();

function subscribeProgress(listener: () => void) {
  progressListeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    progressListeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function readProgress() {
  try {
    return window.localStorage.getItem(PROGRESS_KEY) ?? "[]";
  } catch {
    return "[]";
  }
}

function parseProgress(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === "string")
      : [];
  } catch {
    return [];
  }
}

function writeProgress(ids: string[]) {
  try {
    window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(ids));
  } catch {
    // Storage unavailable (private mode); nothing to persist.
  }
  progressListeners.forEach((listener) => listener());
}

const KIND_LABEL: Record<ResourceKind, string> = {
  video: "Video",
  playlist: "Playlist",
  doc: "Guide",
  tool: "Tool",
};

function KindIcon({ kind }: { kind: ResourceKind }) {
  if (kind === "video" || kind === "playlist") {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" />
      </svg>
    );
  }
  if (kind === "tool") {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <ellipse cx="12" cy="5.5" rx="7.5" ry="2.5" />
        <path d="M4.5 5.5v6c0 1.4 3.4 2.5 7.5 2.5s7.5-1.1 7.5-2.5v-6" />
        <path d="M4.5 11.5v6c0 1.4 3.4 2.5 7.5 2.5s7.5-1.1 7.5-2.5v-6" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
      <path d="M14 3v5h5M9 13h6M9 17h4" />
    </svg>
  );
}

function ResourceLink({ resource }: { resource: Resource }) {
  return (
    <a
      className="resource"
      href={resource.url}
      target="_blank"
      rel="noopener noreferrer"
    >
      <span className={`resource-kind ${resource.kind}`} title={KIND_LABEL[resource.kind]}>
        <KindIcon kind={resource.kind} />
      </span>
      <span className="resource-text">
        <span className="resource-title">{resource.title}</span>
        <span className="resource-source">
          {KIND_LABEL[resource.kind]} · {resource.source}
        </span>
        {resource.note && <span className="resource-note">{resource.note}</span>}
      </span>
      <span className="resource-ext" aria-hidden="true">↗</span>
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}

export default function GuideView() {
  const rawProgress = useSyncExternalStore(
    subscribeProgress,
    readProgress,
    () => "[]",
  );
  const learned = useMemo(() => parseProgress(rawProgress), [rawProgress]);

  function toggleLearned(id: string) {
    writeProgress(
      learned.includes(id)
        ? learned.filter((item) => item !== id)
        : [...learned, id],
    );
  }

  const doneCount = STAGES.filter((stage) => learned.includes(stage.id)).length;
  const nextStage = STAGES.find((stage) => !learned.includes(stage.id));

  return (
    <main className="guide">
      <section className="guide-hero">
        <div>
          <p className="eyebrow">METHOD GUIDE · 3×3 BLINDFOLDED</p>
          <h1>
            From your first blind solve to <em>3-Style</em>.
          </h1>
          <p className="guide-lede">
            A step-by-step order to learn 3BLD methods, what to focus on at each
            stage, when to move on, and the videos and docs worth your time. Most
            people go Old Pochmann → better memo → M2 → (Orozco) → 3-Style.
          </p>
        </div>

        <aside className="progress-card" aria-label="Your progress">
          <p className="eyebrow">YOUR PROGRESS</p>
          <div className="progress-count">
            <strong>{doneCount}</strong>
            <span>/ {STAGES.length} stages learned</span>
          </div>
          <div
            className="progress-bar"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={STAGES.length}
            aria-valuenow={doneCount}
          >
            <span style={{ width: `${(doneCount / STAGES.length) * 100}%` }} />
          </div>
          <p>
            {nextStage ? (
              <>
                Up next: <a href={`#${nextStage.id}`}>{nextStage.name}</a>. Mark
                stages as learned to track where you are (saved on this device).
              </>
            ) : (
              <>Every stage done. Go break some records.</>
            )}
          </p>
        </aside>
      </section>

      <ol className="roadmap" aria-label="Roadmap">
        {STAGES.map((stage) => {
          const done = learned.includes(stage.id);
          return (
            <li
              key={stage.id}
              className={[done ? "done" : "", stage.optional ? "optional" : ""]
                .filter(Boolean)
                .join(" ")}
            >
              <a href={`#${stage.id}`}>
                <span className="rm-num">
                  {stage.number}
                  <span className="rm-check" aria-hidden="true">
                    {done ? "✓" : ""}
                  </span>
                </span>
                <span className="rm-name">{stage.short}</span>
                <span className="rm-time">{stage.target}</span>
              </a>
            </li>
          );
        })}
      </ol>

      <div className="stage-list">
        {STAGES.map((stage) => {
          const done = learned.includes(stage.id);
          return (
            <article
              key={stage.id}
              id={stage.id}
              className={[
                "stage",
                done ? "done" : "",
                stage.optional ? "optional" : "",
              ]
                .filter(Boolean)
                .join(" ")}
            >
              <div className="stage-side">
                <div className="stage-side-inner">
                  <span className="stage-number">
                    <b>{stage.number}</b> STAGE
                    {stage.optional && <span className="optional-badge">OPTIONAL</span>}
                  </span>
                  <h2>{stage.name}</h2>
                  <p className="stage-tagline">{stage.tagline}</p>
                  <dl className="stage-facts">
                    <div>
                      <dt>EDGES</dt>
                      <dd>{stage.edges}</dd>
                    </div>
                    <div>
                      <dt>CORNERS</dt>
                      <dd>{stage.corners}</dd>
                    </div>
                    <div>
                      <dt>TARGET</dt>
                      <dd>{stage.target}</dd>
                    </div>
                  </dl>
                  <button
                    type="button"
                    className="learned-button"
                    aria-pressed={done}
                    onClick={() => toggleLearned(stage.id)}
                  >
                    <span className="box" aria-hidden="true">{done ? "✓" : ""}</span>
                    {done ? "Learned" : "Mark as learned"}
                  </button>
                </div>
              </div>

              <div className="stage-main">
                <p className="stage-summary">{stage.summary}</p>

                <div className={stage.algs ? "stage-columns has-algs" : "stage-columns"}>
                  <div className="stage-block">
                    <h3>What to learn</h3>
                    <ul className="learn-list">
                      {stage.learn.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>

                  {stage.algs && (
                    <div className="stage-block">
                      <h3>Key algorithms</h3>
                      <dl className="alg-list">
                        {stage.algs.map((alg) => (
                          <div key={alg.label}>
                            <dt>{alg.label}</dt>
                            <dd>{alg.moves}</dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                  )}
                </div>

                <div className="milestone">
                  <span>MOVE ON WHEN</span>
                  <p>{stage.milestone}</p>
                </div>

                {stage.practice && (
                  <Link className="practice-link" href={stage.practice.href}>
                    {stage.practice.label} →
                  </Link>
                )}

                <div className="resource-section stage-block">
                  <h3>Videos & docs</h3>
                  <div className="resource-grid">
                    {stage.resources.map((resource) => (
                      <ResourceLink key={resource.url} resource={resource} />
                    ))}
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      <p className="guide-footnote">
        Target times are rough community benchmarks, not requirements. Plenty of
        people skip Orozco, stay on M2/OP for years, or learn 3-Style corners
        before edges. Links point to the creators&apos; own pages and channels.
      </p>
    </main>
  );
}
