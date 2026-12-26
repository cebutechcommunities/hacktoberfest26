"use client";

import { useState } from "react";

export type Cell = { year: number; slug: string; name: string; about: string; award?: string };

const greens = ["#0b3325", "#175440", "#1f6b4a", "#2c7f5a"];
const A = 32;
const B = 24;

/** Where the nth project of a year sits: two per row, each row shifted by half a cell, like woven leaves. */
function spot(index: number) {
  const row = Math.floor(index / 2);
  return { x: A + (index % 2) * 2 * A + (row % 2) * A, y: -B - row * B };
}
const diamond = (x: number, y: number) => `M${x} ${y - B + 1.5}L${x + A - 1.5} ${y}L${x} ${y + B - 1.5}L${x - A + 1.5} ${y}Z`;

export function YearCells({ cells, on, onPick }: { cells: Cell[]; on?: string; onPick?: (cell: Cell) => void }) {
  const height = (Math.ceil(cells.length / 2) + 1) * B + 6;
  return (
    <svg viewBox={`-3 ${-height + 3} ${5 * A + 6} ${height}`} aria-hidden="true">
      {cells.map((cell, index) => {
        const { x, y } = spot(index);
               return (
          <path
            key={cell.slug}
            d={diamond(x, y)}
            fill={greens[(index * 3 + Math.floor(index / 2)) % 4]}
            className={cell.slug === on ? "on" : undefined}
            style={{ animationDelay: `${index * 35}ms` }}
            onPointerEnter={onPick && (() => onPick(cell))}
            onPointerDown={onPick && (() => onPick(cell))}
          />
        );
      })}
    </svg>
  );
}

/** One diamond per project, a stack per year. Reads out whichever one is picked. */
export function Weave({ cells, currentYear }: { cells: Cell[]; currentYear: number }) {
  const page = (year: number) => (year === currentYear ? "/" : `/${year}`);
  const years = [...new Set(cells.map((cell) => cell.year))];
  const [current, setCurrent] = useState(cells.findLast((cell) => cell.award) ?? cells[0]);
  // Say nothing until someone asks, so screen readers don't announce every diamond the pointer crosses.
  const [asked, setAsked] = useState(false);
  const another = () => {
    const others = cells.filter((cell) => cell !== current);
    setAsked(true);
    setCurrent(others[Math.floor(Math.random() * others.length)]);
  };

  return (
    <div className="weave-box">
      <ul className="weave">
        {years.map((year) => {
          const mine = cells.filter((cell) => cell.year === year);
          return (
            <li key={year}>
              <YearCells cells={mine} on={current.slug} onPick={setCurrent} />
              <a href={year === currentYear ? "/#projects" : page(year)}>
                <b>{year}</b> <span>{mine.length} projects</span>
              </a>
            </li>
          );
        })}
      </ul>
      <div className="read">
        <div aria-live={asked ? "polite" : "off"} className="read-text">
          <a href={`${page(current.year)}#${current.slug}`}>{current.name}</a>
          <span>{current.about}</span>
          <span className="by">{current.award ? `${current.award}, ${current.year}` : current.year}</span>
        </div>
        <button type="button" className="go line" onClick={another}>
          Show me another
        </button>
      </div>
    </div>
  );
}
