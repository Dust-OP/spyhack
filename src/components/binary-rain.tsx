import type { CSSProperties } from "react";

/** Repeatable scatter from 0 to 1, so the server always renders the same rain. */
const scatter = (n: number) => {
  const x = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
};

const COUNT = 34;

/** Each stream has its own place, length, size, speed and start time. Near streams are larger, stronger and faster. */
const STREAMS = Array.from({ length: COUNT }, (_, i) => {
  const near = scatter(i + 200);
  const fall = 15 - near * 7 + scatter(i + 400) * 3;
  return {
    digits: Array.from({ length: 9 + Math.floor(scatter(i + 300) * 12) }, (_, d) => (scatter(i * 40 + d) > 0.5 ? "1" : "0")).join("\n"),
    style: {
      left: `${((i + 0.2 + scatter(i + 100) * 0.6) / COUNT) * 100}%`,
      fontSize: `${12 + near * 9}px`,
      "--strength": (0.22 + near * 0.33).toFixed(2),
      "--fall": `${fall.toFixed(1)}s`,
      // Evenly spaced starts, with neighbours far apart, so the streams do not bunch up.
      "--wait": `${(((i * 13) % COUNT) / COUNT * fall).toFixed(1)}s`,
      "--sway": `${(3 + scatter(i + 600) * 3).toFixed(1)}s`,
      "--rest": `${Math.round(scatter(i + 700) * 80)}cqh`,
    } as CSSProperties,
  };
});

/** Decorative 0s and 1s that drift down behind a panel. The parent needs `relative isolate overflow-hidden`. */
export function BinaryRain() {
  return (
    <div aria-hidden="true" className="binary-rain">
      {STREAMS.map(({ digits, style }, i) => <span key={i} style={style}>{digits}</span>)}
    </div>
  );
}
