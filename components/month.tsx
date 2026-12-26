"use client";

import { useEffect, useRef, useState } from "react";

export type Step = { id: string; date: string; dateLabel: string; title: string; about: string; where: string };

const tails =
  "M-.05 -.86C-.14 -1.12 -.3 -1.32 -.58 -1.46L-.34 -1.45L-.38 -1.68C-.12 -1.42 .04 -1.16 .1 -.86ZM.11 -.98C.05 -1.08 .02 -1.16 -.02 -1.25C.04 -1.42 .12 -1.56 .23 -1.67C.21 -1.44 .21 -1.22 .23 -1.0ZM-.46 .56C-.52 .74 -.62 .86 -.86 .97L-.6 .99L-.6 1.27C-.4 1.1 -.3 .92 -.25 .74ZM.24 .76C.34 .92 .38 1.1 .37 1.34L.52 1.12L.74 1.2C.7 .94 .58 .74 .43 .6Z";
const Q = Math.SQRT2 / 4;
const GAP = 0.028;
const greens = ["#0b3325", "#175440", "#1f6b4a", "#2c7f5a"];
const traces = [
  { d: "M-.7 .3L-.46 .06H-.3", ends: [[-0.21, 0.06]] },
  { d: "M.83 -.5H.58L.36 -.28V-.2", ends: [[0.92, -0.5], [0.36, -0.11]] },
  { d: "M.26 .52L.08 .34V.26", ends: [[0.32, 0.58], [0.08, 0.17]] },
];
// One row of leaves per gathering, woven from alternating sides, then the circuit lines once the month is done.
const cells = Array.from({ length: 16 }, (_, index) => {
  const row = Math.floor(index / 4);
  return { row, column: row % 2 ? 3 - (index % 4) : index % 4 };
});
const DONE = cells.length + traces.length;

/** The pusô of the logo, woven up to `count` leaves and lines. */
function Puso({ count }: { count: number }) {
  return (
    <svg viewBox="-1.12 -1.74 2.3 3.12" aria-hidden="true">
      <path className="ghost" d="M0 -1L1 0L0 1L-1 0Z" />
      <path d={tails} fill={greens[0]} />
      <g transform="rotate(45)">
        {cells.map(({ row, column }, index) => (
          <rect
            key={index}
            className={index < count ? "in" : row % 2 ? "from-right" : "from-left"}
            x={(column - 2) * Q + GAP}
            y={(row - 2) * Q + GAP}
            width={Q - 2 * GAP}
            height={Q - 2 * GAP}
            rx={0.03}
            fill={greens[(row * 3 + column) % 4]}
          />
        ))}
      </g>
      {traces.map(({ d, ends }, index) => (
        <g key={d} className={cells.length + index < count ? "trace in" : "trace"} fill="none" stroke="#f0a31a">
          <path d={d} stroke="#fff" strokeWidth={0.17} />
          <path d={d} strokeWidth={0.072} />
          {ends.map(([x, y]) => (
            <circle key={x} cx={x} cy={y} r={0.078} fill="#fff" strokeWidth={0.058} />
          ))}
        </g>
      ))}
    </svg>
  );
}

/** The four gatherings as steps. A pusô beside them gets woven as the reader scrolls. */
export function Month({ steps }: { steps: Step[] }) {
  const list = useRef<HTMLOListElement>(null);
  // Finished until the page can follow the scroll, so it's whole without JavaScript.
  const [count, setCount] = useState(DONE);

  useEffect(() => {
    let frame = 0;
    const measure = () => {
      frame = 0;
      const box = list.current?.getBoundingClientRect();
      if (!box) return;
      const line = window.innerHeight * 0.72;
      const read = (line - box.top) / (box.height * 0.94);
      setCount(Math.round(Math.min(1, Math.max(0, read)) * DONE));
    };
    const follow = () => {
      frame ||= requestAnimationFrame(measure);
    };
    follow();
    window.addEventListener("scroll", follow, { passive: true });
    window.addEventListener("resize", follow);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", follow);
      window.removeEventListener("resize", follow);
    };
  }, []);

  return (
    <div className="month">
      <div className="month-puso">
        <Puso count={count} />
      </div>
      <ol ref={list}>
        {steps.map((step) => (
          <li key={step.id} id={step.id}>
            <h3>{step.title}</h3>
            <p>{step.about}</p>
            <p className="when">
              <time dateTime={step.date}>{step.dateLabel}</time>
              <span>{step.where}</span>
            </p>
          </li>
        ))}
      </ol>
    </div>
  );
}
