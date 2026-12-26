import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { SciBlock } from "@/components/Shared";
import { NoteIcon } from "@/components/notes/NoteIcon";
import { SciText } from "@/components/notes/NoteText";
import { SUBJECT_TINT } from "@/lib/curriculum/subjectTheme";
import { labelBox } from "@/lib/notes/graphLayout";
import {
  inlineRuns,
  type AnimationDiagram,
  type ChromatogramDiagram,
  type EmojiRow,
  type NmrDiagram,
  type Note,
  type NoteBlock,
  type NoteBoard,
  type NoteDiagram,
  type NoteSection,
  type StepPicture,
  type TlcDiagram,
  type TrailDiagram,
} from "@/lib/notes/noteFormat";
import {
  atomCount,
  f1,
  NMR,
  nmrGeometry,
  nmrPeaks,
  peakShares,
  peakSignal,
  rfOf,
  shareSum,
  tlcGeometry,
  tlcReading,
} from "@/lib/notes/noteMaths";
import { quickCheckOrder } from "@/lib/notes/quickCheckOrder";

/**
 * A note drawn as a road (README, "A page of work is a trail"): each section
 * is a round stop on a dotted line down the page, and the stop you are reading
 * lights up. It starts from nothing ("Start here"), gives every step its why,
 * checks you as you go, and ends on real exam questions you turn over.
 *
 * Everything a figure shows is worked out from the note's own numbers by
 * lib/notes/noteMaths, the same code that checks them before a note loads.
 */

const reduced = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Text with **bold** runs, and proper notation (H₂O, Mg²⁺). */
function Inline({ text }: { text: string }) {
  return (
    <>
      {inlineRuns(text).map((r, i) =>
        r.bold ? (
          <b key={i}>
            <SciText text={r.text} />
          </b>
        ) : (
          <span key={i}>
            <SciText text={r.text} />
          </span>
        ),
      )}
    </>
  );
}

function Rows({ items }: { items: EmojiRow[] }) {
  return (
    <div className="nr-rows">
      {items.map((r, i) => (
        <div key={i} className="nr-row">
          <span className="nr-ico" aria-hidden>
            <NoteIcon icon={r.emoji} />
          </span>
          <div>
            <b>
              <Inline text={r.lead} />
            </b>{" "}
            <Inline text={r.text} />
          </div>
        </div>
      ))}
    </div>
  );
}

/** A ✓ or ✗ in a dot, then what it marks. */
function Mark({ ok, children }: { ok: boolean; children: ReactNode }) {
  return (
    <div className={`nr-mark ${ok ? "is-ok" : "is-no"}`}>
      <i aria-hidden>{ok ? "✓" : "✗"}</i>
      <span className="sr-only">{ok ? "Right: " : "Wrong: "}</span>
      <div>{children}</div>
    </div>
  );
}

/** Marks in a dot, never a loose number. */
function Tally({ marks }: { marks: number }) {
  return (
    <span className="nr-tally">
      <b>{marks}</b> {marks === 1 ? "mark" : "marks"}
    </span>
  );
}

function Tip({ text }: { text: string }) {
  return (
    <div className="nr-row nr-tip">
      <span className="nr-ico" aria-hidden>
        💡
      </span>
      <div>
        <b className="font-display">Exam tip</b> <Inline text={text} />
      </div>
    </div>
  );
}

function QuickCheck({ b }: { b: Extract<NoteBlock, { type: "quick-check" }> }) {
  const [picked, setPicked] = useState<number[]>([]);
  const last = picked[picked.length - 1];
  const solved = picked.includes(b.answer);
  return (
    <div className="nr-qc">
      <h3>
        <span aria-hidden>✋</span> Quick check
      </h3>
      <p className="font-semibold">
        <Inline text={b.q} />
      </p>
      <div className="flex flex-wrap gap-2">
        {quickCheckOrder(b).map((i) => (
          <button
            key={b.options[i]}
            type="button"
            className="btn-soft nr-btn"
            data-state={picked.includes(i) ? (i === b.answer ? "right" : "wrong") : undefined}
            disabled={solved}
            onClick={() => setPicked((p) => [...p, i])}
          >
            <Inline text={b.options[i]} />
          </button>
        ))}
      </div>
      <div aria-live="polite">
        {last != null ? (
          <div className="nr-pop" key={picked.length}>
            <Mark ok={last === b.answer}>
              <Inline text={last === b.answer ? b.right : b.wrong} />
            </Mark>
          </div>
        ) : null}
      </div>
    </div>
  );
}

// ── Small step pictures ─────────────────────────────────────────────────────

function StepPictureView({ p }: { p: StepPicture }) {
  const base = 92;
  return (
    <svg viewBox="0 0 80 120" aria-hidden className="nr-step-pic">
      {p === "tlc-spot" ? (
        <>
          <rect className="nr-s-plate" x="22" y="10" width="36" height="98" rx="3" />
          <line className="nr-s-pencil" x1="25" y1={base} x2="55" y2={base} />
          <circle className="nr-s-spot" cx="33" cy={base} r="3.4" />
          <circle className="nr-s-spot" cx="47" cy={base} r="3.4" />
          <text x="62" y="84" fontSize="16">
            ✏️
          </text>
        </>
      ) : p === "tlc-develop" ? (
        <>
          <rect className="nr-s-solvent" x="11" y="101" width="58" height="12" rx="2" />
          <rect className="nr-s-plate" x="24" y="28" width="32" height="84" rx="3" />
          <rect className="nr-s-wet" x="25" y="72" width="30" height="39" />
          <line className="nr-s-pencil" x1="27" y1="94" x2="53" y2="94" />
          <circle className="nr-s-spot" cx="34" cy="84" r="3" />
          <circle className="nr-s-spot" cx="46" cy="89" r="3" />
          <path className="nr-s-glass" d="M10 22 V110 Q10 115 15 115 H65 Q70 115 70 110 V22" />
          <line className="nr-s-lid" x1="5" y1="20" x2="75" y2="20" />
        </>
      ) : p === "tlc-stop" ? (
        <>
          <rect className="nr-s-plate" x="22" y="10" width="36" height="98" rx="3" />
          <rect className="nr-s-wet" x="23" y="20" width="34" height="87" />
          <line className="nr-s-pencil" x1="25" y1="20" x2="55" y2="20" />
          <line className="nr-s-pencil" x1="25" y1={base} x2="55" y2={base} />
          <circle className="nr-s-ghost" cx="33" cy="42" r="3.6" />
          <circle className="nr-s-ghost" cx="33" cy="72" r="3.6" />
          <circle className="nr-s-ghost" cx="47" cy="58" r="3.6" />
        </>
      ) : (
        <>
          <rect className="nr-s-lamp" x="16" y="2" width="48" height="7" rx="3" />
          <line className="nr-s-ray" x1="28" y1="12" x2="26" y2="18" />
          <line className="nr-s-ray" x1="40" y1="12" x2="40" y2="18" />
          <line className="nr-s-ray" x1="52" y1="12" x2="54" y2="18" />
          <rect className="nr-s-uv" x="22" y="20" width="36" height="92" rx="3" />
          <line className="nr-s-pencil" x1="25" y1="28" x2="55" y2="28" />
          <line className="nr-s-pencil" x1="25" y1={base + 4} x2="55" y2={base + 4} />
          {[
            [33, 48],
            [33, 76],
            [47, 62],
          ].map(([x, y]) => (
            <g key={`${x}-${y}`}>
              <circle className="nr-s-dark" cx={x} cy={y} r="3.6" />
              <circle className="nr-s-pencil" cx={x} cy={y} r="6.2" />
            </g>
          ))}
        </>
      )}
    </svg>
  );
}

// ── Figures ─────────────────────────────────────────────────────────────────

const PLATE = { X0: 96, X1: 316, BOT: 276 };

function laneX(i: number, n: number) {
  const a = PLATE.X0 + 26;
  const b = PLATE.X1 - 30;
  return n === 1 ? (a + b) / 2 : a + (i * (b - a)) / (n - 1);
}

/** A measuring line with an arrowhead at each end. */
function Dim({ x, y1, y2 }: { x: number; y1: number; y2: number }) {
  return (
    <>
      <line className="nr-s-dim" x1={x} y1={y1 - 8} x2={x} y2={y2 + 8} />
      <path className="nr-s-arrow" d={`M${x} ${y2} l-5 9 h10 z`} />
      <path className="nr-s-arrow" d={`M${x} ${y1} l-5 -9 h10 z`} />
    </>
  );
}

function Plate({
  d,
  t,
  sel,
  guides,
  onPick,
}: {
  d: TlcDiagram;
  t: number;
  sel?: number;
  guides?: boolean;
  onPick?: (k: number) => void;
}) {
  const g = tlcGeometry(d);
  const start = PLATE.BOT - 8;
  const fy = start + t * (g.frontY - start);
  const climbed = Math.max(0, g.BASE - fy) / g.S;
  const mix = d.lanes[0];
  // Long names on neighbouring lanes would print over each other, so every
  // other one drops a line. 18 is the size a phone draws them at.
  const names = d.lanes.map((l, i) => labelBox(laneX(i, d.lanes.length), 300, l.name, 18));
  const crowded = names.some((n, i) => i > 0 && n.x0 < names[i - 1].x1);
  return (
    <svg
      className="nr-fig-svg nr-plate"
      viewBox={`0 0 406 ${crowded ? 338 : 314}`}
      role="img"
      aria-label={d.alt}
    >
      <rect
        className="nr-s-plate"
        x={PLATE.X0}
        y={g.TOP}
        width={PLATE.X1 - PLATE.X0}
        height={PLATE.BOT - g.TOP}
        rx="6"
      />
      <rect
        className="nr-s-wet"
        x={PLATE.X0 + 1}
        y={fy}
        width={PLATE.X1 - PLATE.X0 - 2}
        height={Math.max(0, PLATE.BOT - fy - 1)}
        rx="4"
      />
      <line className="nr-s-pencil" x1={PLATE.X0 + 8} y1={g.BASE} x2={PLATE.X1 - 8} y2={g.BASE} />
      {/* Outside the plate, so it never sits on a spot: level with its line, or
          just under it when the measuring arrows are drawn on that side. */}
      <text
        className="nr-s-small"
        x={PLATE.X0 - 8}
        y={sel != null && t >= 1 ? g.BASE + 22 : g.BASE + 5}
        textAnchor="end"
      >
        baseline
      </text>
      {t >= 1 ? (
        <>
          <line
            className="nr-s-pencil"
            x1={PLATE.X0 + 8}
            y1={g.frontY}
            x2={PLATE.X1 - 8}
            y2={g.frontY}
          />
          <text className="nr-s-small" x={PLATE.X1 - 8} y={g.frontY - 7} textAnchor="end">
            solvent front
          </text>
        </>
      ) : null}
      {guides
        ? d.lanes
            .slice(1)
            .flatMap((l) =>
              l.spots.map((s) => (
                <line
                  key={`${l.name}-${s}`}
                  className="nr-s-guide"
                  x1={PLATE.X0 + 6}
                  y1={g.spotY(s)}
                  x2={PLATE.X1 - 6}
                  y2={g.spotY(s)}
                />
              )),
            )
        : null}
      {d.lanes.map((l, i) => (
        <g key={l.name}>
          {l.spots.map((s, k) => {
            const y = g.BASE - (s / d.front) * climbed * g.S;
            const x = laneX(i, d.lanes.length);
            const pickable = i === 0 && onPick;
            return (
              <g key={k}>
                <ellipse
                  className="nr-s-spot"
                  cx={x}
                  cy={y}
                  rx="10"
                  ry="7.5"
                  style={pickable ? { cursor: "pointer" } : undefined}
                  onClick={pickable ? () => onPick(k) : undefined}
                />
                {i === 0 && sel === k ? (
                  <ellipse className="nr-s-sel" cx={x} cy={y} rx="15" ry="12" />
                ) : null}
              </g>
            );
          })}
          <text
            className="nr-s-text"
            x={laneX(i, d.lanes.length)}
            y={crowded && i % 2 ? 324 : 300}
            textAnchor="middle"
          >
            {l.name}
          </text>
        </g>
      ))}
      {sel != null && t >= 1
        ? (() => {
            const sy = g.spotY(mix.spots[sel]);
            const lx = PLATE.X0 - 16;
            const rx = PLATE.X1 + 16;
            return (
              <>
                <line
                  className="nr-s-guide"
                  x1={lx - 6}
                  y1={sy}
                  x2={laneX(0, d.lanes.length) - 12}
                  y2={sy}
                />
                <line
                  className="nr-s-guide"
                  x1={lx - 6}
                  y1={g.BASE}
                  x2={PLATE.X0 + 8}
                  y2={g.BASE}
                />
                <Dim x={lx} y1={g.BASE} y2={sy} />
                <text className="nr-s-bold" x={lx - 8} y={(g.BASE + sy) / 2 + 5} textAnchor="end">
                  {f1(mix.spots[sel])} cm
                </text>
                <line
                  className="nr-s-guide"
                  x1={PLATE.X1 - 8}
                  y1={g.frontY}
                  x2={rx + 6}
                  y2={g.frontY}
                />
                <line
                  className="nr-s-guide"
                  x1={PLATE.X1 - 8}
                  y1={g.BASE}
                  x2={rx + 6}
                  y2={g.BASE}
                />
                <Dim x={rx} y1={g.BASE} y2={g.frontY} />
                <text className="nr-s-bold" x={rx + 8} y={(g.BASE + g.frontY) / 2 + 5}>
                  {f1(d.front)} cm
                </text>
              </>
            );
          })()
        : null}
    </svg>
  );
}

const COUNT = ["no", "one", "two", "three", "four"];
const and = (xs: string[]) =>
  xs.length < 2 ? (xs[0] ?? "") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`;

export function TlcFigure({ d }: { d: TlcDiagram }) {
  const [t, setT] = useState(d.mode === "run" ? 0 : 1);
  const [running, setRunning] = useState(false);
  const [sel, setSel] = useState(0);
  const raf = useRef(0);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);
  const reading = tlcReading(d);
  const mix = d.lanes[0];

  const run = () => {
    if (reduced()) return setT(1);
    setRunning(true);
    const t0 = performance.now();
    const tick = (now: number) => {
      const k = Math.min(1, (now - t0) / 2600);
      setT(1 - Math.pow(1 - k, 2.2));
      if (k < 1) raf.current = requestAnimationFrame(tick);
      else setRunning(false);
    };
    setT(0);
    raf.current = requestAnimationFrame(tick);
  };

  return (
    <figure className="premium-card nr-fig" aria-label={d.alt}>
      <h3>
        <SciText text={d.title} />
      </h3>
      {d.mode === "run" ? (
        <>
          <Plate d={d} t={t} guides={t >= 1 && !running} />
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-solid nr-btn" onClick={run} disabled={running}>
              {t >= 1 && !running ? "↺ Run it again" : "▶ Run it"}
            </button>
          </div>
          {t >= 1 && !running ? (
            <p className="nr-pop" aria-live="polite">
              The {mix.name.toLowerCase()} made {COUNT[mix.spots.length] ?? mix.spots.length}{" "}
              {mix.spots.length === 1 ? "spot" : "spots"}.{" "}
              {reading.found.length
                ? `${mix.spots.length === 1 ? "It sits" : "They sit"} level with ${and(reading.found)}, so it ${reading.found.length > 1 ? `is a mixture of ${and(reading.found)}` : `is ${reading.found[0]}`}.`
                : ""}
              {reading.absent.length ? ` It has no ${reading.absent.join(" or ")} in it.` : ""}
            </p>
          ) : null}
        </>
      ) : (
        <>
          <Plate d={d} t={1} sel={sel} onPick={setSel} />
          <div className="flex flex-wrap gap-2" role="group" aria-label="Pick a spot">
            {mix.spots.map((s, k) => (
              <button
                key={k}
                type="button"
                className="btn-soft nr-btn"
                aria-pressed={sel === k}
                onClick={() => setSel(k)}
              >
                {mix.spots.length === 2
                  ? k === mix.spots.indexOf(Math.max(...mix.spots))
                    ? "⬆️ Upper spot"
                    : "⬇️ Lower spot"
                  : `Spot ${k + 1}`}
              </button>
            ))}
          </div>
          <p className="nr-readout" aria-live="polite">
            <SciText text="Rf" /> = {f1(mix.spots[sel])} ÷ {f1(d.front)} ={" "}
            <b>{rfOf(mix.spots[sel], d.front)}</b>
          </p>
        </>
      )}
    </figure>
  );
}

const CHART = { X0: 50, X1: 385, Y0: 210, H: 130 };

export function ChromatogramFigure({ d }: { d: ChromatogramDiagram }) {
  const [sel, setSel] = useState(Math.min(1, d.peaks.length - 1));
  const shares = peakShares(d);
  const top = Math.max(...d.peaks.map((p) => peakSignal(d, p, p.t)));
  const gx = (t: number) => CHART.X0 + (t / d.tmax) * (CHART.X1 - CHART.X0);
  const gy = (v: number) => CHART.Y0 - (v / top) * CHART.H;
  let curve = `M${gx(0)} ${CHART.Y0}`;
  for (let i = 0; i <= 400; i++) {
    const t = (i / 400) * d.tmax;
    const v = d.peaks.reduce((s, p) => s + peakSignal(d, p, t), 0);
    curve += ` L${gx(t).toFixed(1)} ${gy(v).toFixed(1)}`;
  }
  curve += ` L${gx(d.tmax)} ${CHART.Y0} Z`;
  const p = d.peaks[sel];
  let fill = `M${gx(p.t - 5 * d.width)} ${CHART.Y0}`;
  for (let i = -50; i <= 50; i++) {
    const t = p.t + (i / 10) * d.width;
    fill += ` L${gx(t).toFixed(1)} ${gy(peakSignal(d, p, t)).toFixed(1)}`;
  }
  fill += ` L${gx(p.t + 5 * d.width)} ${CHART.Y0} Z`;
  const ticks = Array.from({ length: d.tmax + 1 }, (_, i) => i).filter(
    (i) => d.tmax <= 10 || i % 5 === 0,
  );

  return (
    <figure className="premium-card nr-fig" aria-label={d.alt}>
      <h3>
        <SciText text={d.title} />
      </h3>
      <svg className="nr-fig-svg nr-chart" viewBox="0 0 400 276" role="img" aria-label={d.alt}>
        <path className="nr-s-peak" d={fill} />
        <path className="nr-s-curve" d={curve} />
        <path
          className="nr-s-axis"
          d={`M${CHART.X0} ${CHART.Y0 - CHART.H - 34} V${CHART.Y0} H${CHART.X1 + 8}`}
        />
        {ticks.map((i) => (
          <g key={i}>
            <line className="nr-s-axis" x1={gx(i)} y1={CHART.Y0} x2={gx(i)} y2={CHART.Y0 + 6} />
            <text className="nr-s-small" x={gx(i)} y={CHART.Y0 + 22} textAnchor="middle">
              {i}
            </text>
          </g>
        ))}
        <text
          className="nr-s-text"
          x={(CHART.X0 + CHART.X1) / 2}
          y={CHART.Y0 + 52}
          textAnchor="middle"
        >
          Retention time / min
        </text>
        <text
          className="nr-s-text"
          transform={`translate(20 ${CHART.Y0 - CHART.H / 2}) rotate(-90)`}
          textAnchor="middle"
        >
          Detector signal
        </text>
        {d.peaks.map((q, i) => {
          const y = gy(peakSignal(d, q, q.t));
          return (
            <g key={q.name}>
              <text className="nr-s-bold" x={gx(q.t)} y={y - 32} textAnchor="middle">
                {q.name}
              </text>
              <text className="nr-s-small" x={gx(q.t)} y={y - 10} textAnchor="middle">
                area {q.area}
              </text>
              <rect
                className="nr-s-hit"
                x={gx(q.t) - 30}
                y={y - 44}
                width={60}
                height={CHART.Y0 - y + 44}
                onClick={() => setSel(i)}
              />
            </g>
          );
        })}
      </svg>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Pick a peak">
        {d.peaks.map((q, i) => (
          <button
            key={q.name}
            type="button"
            className="btn-soft nr-btn"
            aria-pressed={sel === i}
            onClick={() => setSel(i)}
          >
            Peak {q.name}
          </button>
        ))}
      </div>
      <p className="nr-readout" aria-live="polite">
        {p.name} comes out at {f1(p.t)} min.
        <br />
        It is {shareSum(d, sel).replace(/ = \d+%$/, " = ")}
        <b>{shares[sel]}%</b> of the mixture.
      </p>
    </figure>
  );
}

/** The H atoms in a group, written with D once D₂O has swapped them: OH → OD, NH₂ → ND₂. */
const deuterate = (text: string) => text.replace(/([ON])H/g, "$1D");

export function NmrFigure({ d }: { d: NmrDiagram }) {
  const info = nmrPeaks(d);
  const g = nmrGeometry(d);
  const proton = d.nucleus === "1H";
  const [sel, setSel] = useState(0);
  const [shaken, setShaken] = useState(false);
  const canShake = proton && d.peaks.some((p) => p.swap);
  const gone = (i: number) => shaken && !!d.peaks[i].swap;
  const step = proton ? 1 : d.max <= 100 ? 10 : 20;
  const ticks = Array.from({ length: Math.floor(d.max / step) + 1 }, (_, i) => i * step);
  const spike = (x: number, h: number) => {
    const y = NMR.Y0 - h * NMR.H;
    return `M${(x - 2.6).toFixed(1)} ${NMR.Y0} C${(x - 0.8).toFixed(1)} ${NMR.Y0} ${(x - 0.5).toFixed(1)} ${y.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)} C${(x + 0.5).toFixed(1)} ${y.toFixed(1)} ${(x + 0.8).toFixed(1)} ${NMR.Y0} ${(x + 2.6).toFixed(1)} ${NMR.Y0}`;
  };
  const p = d.peaks[sel];
  const it = info[sel];
  const shift = proton ? f1(p.shift) : String(p.shift);
  const rows: EmojiRow[] = gone(sel)
    ? [
        {
          emoji: "💧",
          lead: "Gone.",
          text: `D₂O swapped the H in ${it.group} for D, and D gives no peak.`,
        },
      ]
    : [
        { emoji: "📍", lead: `δ ${shift}.`, text: p.why },
        ...(proton
          ? [
              {
                emoji: "⛰️",
                lead: `Area ${it.h}.`,
                text: `${it.h} H ${it.h === 1 ? "atom is" : "atoms are"} in this environment.`,
              },
              {
                emoji: "🔱",
                lead: `${it.split[0].toUpperCase()}${it.split.slice(1)}${it.n >= 4 ? ", or multiplet" : ""}.`,
                text: it.n
                  ? `The ${it.nextGroup} next door ${p.next && p.next.length > 1 ? "have" : "has"} ${it.n} H, so ${it.n} + 1 = ${it.lines} lines.`
                  : (p.alone ?? "No H on the carbon next door, so it stays one line."),
              },
            ]
          : []),
      ];

  return (
    <figure className="premium-card nr-fig" aria-label={d.alt}>
      <h3>
        <SciText text={d.title} />
      </h3>
      <p className="nr-formula" role="group" aria-label="Pick a group">
        {d.formula.map((f, k) => {
          const text = f.peak != null && gone(f.peak) ? deuterate(f.text) : f.text;
          return f.peak == null ? (
            <span key={k}>
              <SciText text={text} />
            </span>
          ) : (
            <button
              key={k}
              type="button"
              className="tap-target"
              aria-pressed={sel === f.peak}
              onClick={() => setSel(f.peak!)}
            >
              <SciText text={text} />
            </button>
          );
        })}
      </p>
      <svg className="nr-fig-svg nr-chart" viewBox="0 0 400 262" role="img" aria-label={d.alt}>
        {g.peaks.map((ls, i) => {
          const tall = Math.max(...ls.map((l) => l.height));
          const y = NMR.Y0 - tall * NMR.H;
          const x = (ls[0].x + ls[ls.length - 1].x) / 2;
          return (
            <g key={i} className={gone(i) ? "nr-s-gone" : undefined}>
              {sel === i && !gone(i) ? (
                <rect
                  className="nr-s-band"
                  x={ls[0].x - 9}
                  y={y - 8}
                  width={ls[ls.length - 1].x - ls[0].x + 18}
                  height={NMR.Y0 - y + 8}
                  rx="8"
                />
              ) : null}
              {ls.map((l, k) => (
                <path key={k} className="nr-s-line" d={spike(l.x, l.height)} />
              ))}
              <text className="nr-s-small" x={x} y={y - 14} textAnchor="middle">
                {proton ? `${info[i].h}H` : d.peaks[i].shift}
              </text>
              <rect
                className="nr-s-hit"
                x={x - 18}
                y={y - 34}
                width={36}
                height={NMR.Y0 - y + 34}
                onClick={() => setSel(i)}
              />
            </g>
          );
        })}
        {g.tms != null ? (
          <g className="nr-s-tms">
            <path className="nr-s-line" d={spike(g.tms, 0.45)} />
            <text
              className="nr-s-small"
              x={g.tms}
              y={NMR.Y0 - 0.45 * NMR.H - 14}
              textAnchor="middle"
            >
              TMS
            </text>
          </g>
        ) : null}
        <path className="nr-s-axis" d={`M${NMR.X0 - 8} ${NMR.Y0} H${NMR.X1 + 12}`} />
        {ticks.map((t) => (
          <g key={t}>
            <line className="nr-s-axis" x1={g.x(t)} y1={NMR.Y0} x2={g.x(t)} y2={NMR.Y0 + 6} />
            {proton || t % (step * (d.max > 120 ? 2 : 1)) === 0 ? (
              <text className="nr-s-small" x={g.x(t)} y={NMR.Y0 + 23} textAnchor="middle">
                {t}
              </text>
            ) : null}
          </g>
        ))}
        <text className="nr-s-text" x={(NMR.X0 + NMR.X1) / 2} y={NMR.Y0 + 54} textAnchor="middle">
          Chemical shift, δ / ppm
        </text>
      </svg>
      {canShake ? (
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-soft nr-btn" onClick={() => setShaken((s) => !s)}>
            {shaken ? "↺ Back to before D₂O" : "💧 Shake with D₂O"}
          </button>
        </div>
      ) : null}
      <div aria-live="polite">
        <p className="nr-readout">
          {gone(sel) ? (
            <>
              <b>
                <SciText text={deuterate(it.group)} />
              </b>{" "}
              after D₂O
            </>
          ) : (
            <>
              The{" "}
              {proton
                ? it.h === 1
                  ? "proton"
                  : "protons"
                : atomCount(it.group, "C") === 1
                  ? "carbon"
                  : "carbons"}{" "}
              in{" "}
              <b>
                <SciText text={it.group} />
              </b>
            </>
          )}
        </p>
        <Rows items={rows} />
      </div>
    </figure>
  );
}

function Walkway({ alt }: { alt: string }) {
  return (
    <svg className="nr-fig-svg nr-wide" viewBox="0 0 400 122" role="img" aria-label={alt}>
      {[100, 200, 300].map((x) => (
        <g key={x}>
          <rect className="nr-s-shop" x={x - 30} y="18" width="60" height="44" rx="10" />
          <text x={x} y="49" fontSize="22" textAnchor="middle">
            🛍️
          </text>
        </g>
      ))}
      <rect className="nr-s-belt" x="6" y="78" width="388" height="28" rx="14" />
      <line className="nr-s-belt-line" x1="20" y1="92" x2="380" y2="92" />
      <text x="394" y="64" fontSize="24" textAnchor="end">
        🏁
      </text>
      <g className="nr-mv nr-fr3">
        <circle className="nr-s-pol" r="11" />
      </g>
      <g className="nr-mv nr-fr2">
        <circle className="nr-s-f2" r="11" />
      </g>
      <g className="nr-mv nr-fr1">
        <circle className="nr-s-np" r="11" />
      </g>
    </svg>
  );
}

function TwoPulls({ alt }: { alt: string }) {
  const oh = Array.from({ length: 13 }, (_, i) => 16 + i * 32);
  return (
    <>
      <svg className="nr-fig-svg nr-wide" viewBox="0 0 400 196" role="img" aria-label={alt}>
        <rect className="nr-s-mobile" x="0" y="8" width="400" height="122" rx="18" />
        <line className="nr-s-flow" x1="20" y1="30" x2="380" y2="30" />
        <path className="nr-s-solid" d="M0 130 H400 V172 Q400 190 382 190 H18 Q0 190 0 172 Z" />
        {oh.map((x) => (
          <g key={x}>
            <line className="nr-s-oh" x1={x} y1="130" x2={x} y2="122" />
            <circle className="nr-s-ohdot" cx={x} cy="121" r="3" />
          </g>
        ))}
        {[
          ["62px", "-0.4s", "253px"],
          ["88px", "-2.1s", "347px"],
          ["72px", "-1.3s", "167px"],
        ].map(([y, delay, x]) => (
          <g
            key={y}
            className="nr-mv nr-np"
            style={{ ["--y" as string]: y, ["--x" as string]: x, animationDelay: delay }}
          >
            <circle className="nr-s-np" r="11" />
          </g>
        ))}
        {[
          ["-3.3s", "80px"],
          ["-6.6s", "173px"],
          ["0s", "267px"],
        ].map(([delay, x]) => (
          <g
            key={x}
            className="nr-mv nr-pol"
            style={{ ["--x" as string]: x, animationDelay: delay }}
          >
            <circle className="nr-s-pol" r="11" />
          </g>
        ))}
      </svg>
      <div className="nr-legend">
        <span>
          <i className="nr-key-mobile" />
          Solvent flowing past (mobile phase)
        </span>
        <span>
          <i className="nr-key-solid" />
          Silica surface with polar O–H groups (stationary phase)
        </span>
        <span>
          <i className="nr-key-np" />
          Non-polar: barely held, carried a long way
        </span>
        <span>
          <i className="nr-key-pol" />
          Polar: keeps sticking, falls behind
        </span>
      </div>
    </>
  );
}

function Column() {
  return (
    <svg viewBox="0 0 120 230" className="nr-column" aria-hidden>
      <rect className="nr-s-solvent" x="40" y="8" width="40" height="18" rx="3" />
      <rect className="nr-s-pack" x="40" y="24" width="40" height="150" rx="5" />
      <g className="nr-mv nr-band-b">
        <rect className="nr-s-band-b" x="42" y="0" width="36" height="12" rx="3" />
      </g>
      <g className="nr-mv nr-band-a">
        <rect className="nr-s-band-a" x="42" y="0" width="36" height="12" rx="3" />
      </g>
      <path className="nr-s-glass" d="M40 6 V174 L56 190 V198 M80 6 V174 L64 190 V198" />
      <circle className="nr-s-drop nr-drop" cx="60" cy="202" r="3.5" />
      <path className="nr-s-glass" d="M55 204 V212 L46 226 H74 L65 212 V204" />
    </svg>
  );
}

export function AnimationFigure({ d, bare }: { d: AnimationDiagram; bare?: boolean }) {
  if (d.animation === "column")
    return (
      <figure className="nr-row nr-column-row" aria-label={d.alt}>
        <Column />
        <div>{d.text ? <Inline text={d.text} /> : null}</div>
      </figure>
    );
  const art = d.animation === "walkway" ? <Walkway alt={d.alt} /> : <TwoPulls alt={d.alt} />;
  if (bare) return art;
  return (
    <figure className="premium-card nr-fig">
      {d.title ? (
        <h3>
          <SciText text={d.title} />
        </h3>
      ) : null}
      {art}
      {d.text ? (
        <p>
          <Inline text={d.text} />
        </p>
      ) : null}
    </figure>
  );
}

/** A process as stops on a dotted line, drawn with the spec point page's trail. */
export function TrailFigure({ d }: { d: TrailDiagram }) {
  const n = d.stops.length;
  // From the middle of the first stop to the middle of the last, in waves.
  const seg = 100 / (n - 1);
  const wave = `M0 20 Q ${seg / 2} 4 ${seg} 20${Array.from({ length: n - 2 }, (_, i) => ` T ${(i + 2) * seg} 20`).join("")}`;
  return (
    <figure
      className="point-trail point-trail-static nr-trail"
      style={{ ["--stops" as string]: n }}
      aria-label={d.alt}
    >
      <svg className="point-trail-path" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden>
        <path d={wave} vectorEffect="non-scaling-stroke" />
      </svg>
      {d.stops.map((s, i) => (
        <div key={i} className="point-stop">
          <span className="point-stop-dot" aria-hidden>
            <NoteIcon icon={s.emoji} />
          </span>
          <span className="point-stop-label">
            <SciText text={s.label} />
          </span>
          <span className="point-stop-word">
            <SciText text={s.word} />
          </span>
        </div>
      ))}
    </figure>
  );
}

/** The diagram kinds drawn here; the rest are drawn by NoteView. */
export const ROAD_KINDS = new Set<NoteDiagram["kind"]>([
  "tlc",
  "chromatogram",
  "nmr",
  "animation",
  "trail",
]);

export function RoadDiagram({ d }: { d: NoteDiagram }) {
  if (d.kind === "tlc") return <TlcFigure d={d} />;
  if (d.kind === "chromatogram") return <ChromatogramFigure d={d} />;
  if (d.kind === "nmr") return <NmrFigure d={d} />;
  if (d.kind === "animation") return <AnimationFigure d={d} />;
  if (d.kind === "trail") return <TrailFigure d={d} />;
  return null;
}

// ── Blocks ──────────────────────────────────────────────────────────────────

/** A block as the road draws it; `fallback` draws the kinds it has no look of its own for. */
export function RoadBlock({
  b,
  fallback,
  under,
}: {
  b: NoteBlock;
  fallback: (b: NoteBlock) => ReactNode;
  /** The stop has a sub-heading above this block, so a step's name sits a level below it. */
  under?: boolean;
}) {
  const StepName = under ? "h4" : "h3";
  switch (b.type) {
    case "paragraph":
      return (
        <p>
          <Inline text={b.text} />
        </p>
      );
    case "subheading":
      return (
        <h3 className="nr-h3">
          <SciText text={b.text} />
        </h3>
      );
    case "list":
      return (
        <ul className="nr-dots">
          {b.items.map((t, i) => (
            <li key={i}>
              <Inline text={t} />
            </li>
          ))}
        </ul>
      );
    case "definitions":
      return (
        <dl className="nr-words">
          {b.items.map((d) => (
            <div key={d.term} className="contents">
              <dt>
                <SciText text={d.term} />
              </dt>
              <dd>
                <Inline text={d.meaning} />
              </dd>
            </div>
          ))}
        </dl>
      );
    case "steps":
      return (
        <ol className="nr-steps">
          {b.items.map((s, i) => (
            <li key={i} className={s.picture ? "has-pic" : undefined}>
              {s.picture ? <StepPictureView p={s.picture} /> : null}
              <div>
                <div className="nr-step-lead">
                  <span className="nr-num">{i + 1}</span>
                  <StepName>
                    <SciText text={s.lead} />
                  </StepName>
                </div>
                <p>
                  <Inline text={s.text} />
                </p>
                {s.why ? (
                  <p className="mt-2">
                    <b className="font-display">🤔 Why?</b> <Inline text={s.why} />
                  </p>
                ) : null}
              </div>
            </li>
          ))}
        </ol>
      );
    case "rows":
      return <Rows items={b.items} />;
    case "tip":
      return <Tip text={b.text} />;
    case "mistakes":
      return (
        <div className="nr-mist">
          {b.items.map((m, i) => (
            <div key={i} className="nr-mist-row">
              <Mark ok={false}>
                <Inline text={m.wrong} />
              </Mark>
              <Mark ok>
                <Inline text={m.right} />
              </Mark>
            </div>
          ))}
        </div>
      );
    case "fraction":
      return (
        <div className="nr-eq" role="math">
          <span>
            <SciText text={/=\s*$/.test(b.lhs) ? b.lhs : `${b.lhs} =`} />
          </span>
          <span className="nr-eq-side">
            <span className="nr-frac">
              <span>
                <Inline text={b.top} />
              </span>
              <span>
                <Inline text={b.bottom} />
              </span>
            </span>
            {b.rhs ? (
              <span className="shrink-0">
                <SciText text={b.rhs} />
              </span>
            ) : null}
          </span>
        </div>
      );
    case "worked":
      return <Worked items={b.items} />;
    case "quick-check":
      return <QuickCheck b={b} />;
    case "analogy":
      return (
        <div className="nr-analogy">
          <h3>
            <span aria-hidden>👀</span> Picture this
          </h3>
          <p>
            <Inline text={b.text} />
          </p>
          {b.animation ? (
            <AnimationFigure d={{ kind: "animation", alt: b.text, animation: b.animation }} bare />
          ) : null}
          <Rows items={b.map} />
        </div>
      );
    case "diagram":
      return ROAD_KINDS.has(b.diagram.kind) ? <RoadDiagram d={b.diagram} /> : <>{fallback(b)}</>;
    default:
      return <>{fallback(b)}</>;
  }
}

function Worked({ items }: { items: string[] }) {
  return (
    <ol className="nr-worked">
      {items.map((x, i) => (
        <li key={i}>
          <span className="nr-num">{i + 1}</span>
          <div>
            <Inline text={x} />
          </div>
        </li>
      ))}
    </ol>
  );
}

// ── The exam stop ───────────────────────────────────────────────────────────

function FlipCard({ n, c }: { n: number; c: Note["checks"][number] }) {
  const [over, setOver] = useState(false);
  return (
    <button type="button" className="nr-flip" aria-pressed={over} onClick={() => setOver(!over)}>
      <span className="nr-flip-in">
        <span className="premium-card nr-face" aria-hidden={over}>
          <span className="flex items-center justify-between gap-3">
            <span className="nr-num">{n}</span>
            {c.marks ? <Tally marks={c.marks} /> : null}
          </span>
          <SciBlock text={c.q} inline={(t) => <Inline text={t} />} className="font-semibold" />
          <span className="nr-turn">↻ Turn over</span>
        </span>
        <span className="premium-card nr-face nr-back" aria-hidden={!over}>
          <span className="nr-rows">
            {(c.points ?? [c.a]).map((p, i) => (
              <Mark key={i} ok>
                <Inline text={p} />
              </Mark>
            ))}
          </span>
          <span className="nr-turn">↻ Back to the question</span>
        </span>
      </span>
    </button>
  );
}

function ExamStop({ note, board }: { note: Note; board?: NoteBoard }) {
  const w = board ? note.boards[board]?.worked_example : undefined;
  return (
    <>
      {w ? (
        <>
          {/* `source` stays in the data for provenance; students see the question, not the paper. */}
          <p>This is a real exam question. Have a go first, then follow the steps.</p>
          <div className="premium-card nr-exam-q">
            <SciBlock text={w.question} inline={(t) => <Inline text={t} />} />
            <Tally marks={w.marks} />
          </div>
          {w.think?.length ? (
            <>
              <h3 className="nr-h3">How to think it through</h3>
              <Worked items={w.think} />
            </>
          ) : null}
          <h3 className="nr-h3">The answer that scores</h3>
          <div className="nr-rows">
            {w.answer_points.map((p, i) => (
              <Mark key={i} ok>
                <Inline text={p} />
              </Mark>
            ))}
          </div>
          {w.tip ? <Tip text={w.tip} /> : null}
          <h3 className="nr-h3">Check yourself</h3>
        </>
      ) : null}
      <p>Answer each one in your head or on paper, then turn the card over.</p>
      <div className="nr-cards">
        {note.checks.map((c, i) => (
          <FlipCard key={i} n={i + 1} c={c} />
        ))}
      </div>
    </>
  );
}

// ── The note ────────────────────────────────────────────────────────────────

export function RoadNote({
  note,
  board,
  course,
  practice,
  fallback,
}: {
  note: Note;
  board?: NoteBoard;
  /** The plain line above the title: course and codes. */
  course: ReactNode;
  /** Where the point's quizzes and tasks are, if the reader can open them. */
  practice?: { to: string; search: Record<string, string> };
  /** Draws a block the road has no look of its own for (an equation, a table). */
  fallback: (b: NoteBlock) => ReactNode;
}) {
  const extra = (board ? note.boards[board]?.extra : undefined) ?? [];
  const stops: (NoteSection & { exam?: boolean })[] = [
    ...note.sections,
    ...extra,
    {
      heading: "Exam practice",
      stop: { emoji: "📝", word: "Real questions" },
      blocks: [],
      exam: true,
    },
  ];
  const secs = useRef<(HTMLElement | null)[]>([]);
  const [here, setHere] = useState(0);
  // The road lights up the stop you're reading.
  useEffect(() => {
    let raf = 0;
    const spy = () => {
      raf = 0;
      const line = window.innerHeight * 0.4;
      let at = 0;
      secs.current.forEach((s, i) => {
        if (s && s.getBoundingClientRect().top < line) at = i;
      });
      setHere(at);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(spy);
    };
    spy();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <div className={`${SUBJECT_TINT[note.subject]} nr-page`}>
      <p className="text-sm font-bold text-[color:color-mix(in_oklab,var(--tint)_75%,var(--primary-deep))]">
        {course}
      </p>
      <h1 className="mt-2 text-4xl font-extrabold leading-[1.1] sm:text-5xl">
        <SciText text={note.title} />
      </h1>
      <svg aria-hidden className="point-squiggle" viewBox="0 0 100 12" preserveAspectRatio="none">
        <path d="M2 8 Q 18 1 34 7 T 66 6 T 98 5" vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="nr-big">
        <h2>The big idea</h2>
        <p>
          <Inline text={note.key_idea} />
        </p>
      </div>

      <div className="nr-road">
        {stops.map((s, i) => (
          <section
            key={i}
            ref={(el) => {
              secs.current[i] = el;
            }}
            className={`nr-sec ${i === here ? "is-here" : i < here ? "is-past" : ""}`}
            aria-label={s.heading}
          >
            <span className="nr-dot" aria-hidden>
              {s.stop ? <NoteIcon icon={s.stop.emoji} /> : null}
            </span>
            <div className="nr-body">
              <h2 className="nr-title">
                <SciText text={s.heading} />
              </h2>
              {s.exam ? (
                <ExamStop note={note} board={board} />
              ) : (
                s.blocks.map((b, k) => (
                  <RoadBlock
                    key={k}
                    b={b}
                    fallback={fallback}
                    under={s.blocks.slice(0, k).some((x) => x.type === "subheading")}
                  />
                ))
              )}
            </div>
          </section>
        ))}
        <section className="nr-sec nr-finish-sec" aria-label="Finished">
          <span className="nr-dot" aria-hidden>
            🏁
          </span>
          <div className="nr-body nr-finish">
            <p className="font-display text-2xl font-extrabold">You've finished the note 🎉</p>
            {practice ? (
              <Link
                to={practice.to as never}
                search={practice.search as never}
                className="btn-solid nr-btn"
              >
                📝 Quiz yourself on it
              </Link>
            ) : null}
          </div>
        </section>
      </div>
    </div>
  );
}
