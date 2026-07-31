import { useEffect, useState } from "react";
import { getLoaderIcons } from "../lib/loaderIcons";

const MESSAGES = [
  "Setting up your board…",
  "Pinning up your finds…",
  "Almost ready…",
];

const isLetter = (e: string) => /^[A-Z0-9]$/.test(e);

// Position + timing of the six trinkets that drop onto the mini-pegboard
// (two rows of three). The glyphs themselves are user-customizable and read
// from storage — these just define where/when each slot lands.
const SLOTS = [
  // row 1
  { left: "24%", top: "32%", delay: 0.5, rot: -6 },
  { left: "50%", top: "32%", delay: 0.68, rot: 5 },
  { left: "76%", top: "32%", delay: 0.86, rot: -4 },
  // row 2
  { left: "24%", top: "70%", delay: 1.04, rot: 6 },
  { left: "50%", top: "70%", delay: 1.22, rot: -5 },
  { left: "76%", top: "70%", delay: 1.4, rot: 10 },
];

export function LoadingScreen() {
  const [leaving, setLeaving] = useState(false);
  const [gone, setGone] = useState(false);
  const [msg, setMsg] = useState(0);
  // the six chosen glyphs, paired with the fixed slot positions above
  const [icons] = useState(getLoaderIcons);
  const PLACE = SLOTS.map((s, i) => ({ ...s, e: icons[i] ?? "📌" }));

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const hold = reduce ? 700 : 3200;
    const fade = reduce ? 320 : 900;
    const mi = window.setInterval(() => setMsg((m) => (m + 1) % MESSAGES.length), 780);

    const t1 = window.setTimeout(() => setLeaving(true), hold);
    const t2 = window.setTimeout(() => setGone(true), hold + fade);
    return () => {
      clearInterval(mi);
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);

  if (gone) return null;

  return (
    <div
      className={`loader ${leaving ? "loader-leaving" : ""}`}
      role="status"
      aria-live="polite"
      aria-label="Loading Skadify"
    >
      <div className="loader-bg" aria-hidden="true" />
      <div className="loader-center">
        <div className="load-board" aria-hidden="true">
          {PLACE.map((p, i) => (
            <span key={`spark-${i}`} className="place-spark" style={{ left: p.left, top: p.top, animationDelay: `${p.delay + 0.34}s` }} />
          ))}
          {PLACE.map((p, i) => (
            <span
              key={i}
              className={`place-trinket ${isLetter(p.e) ? "place-letter" : ""}`}
              style={{
                left: p.left,
                top: p.top,
                animationDelay: `${p.delay}s`,
                // stagger the lift-off during the hand-off
                transitionDelay: `${i * 0.04}s`,
                ["--rot" as string]: `${p.rot}deg`,
              }}
            >
              {p.e}
            </span>
          ))}
        </div>
        <p className="loader-msg">{MESSAGES[msg]}</p>
        <div className="loader-dots" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
      </div>
    </div>
  );
}
