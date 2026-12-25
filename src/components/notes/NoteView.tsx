import {
  Fragment,
  useMemo,
  useState,
  useSyncExternalStore,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from "react";
import { Link } from "@tanstack/react-router";
import { evaluate, parseFormula } from "@/lib/notes/formula";
import { Explorer, Practice, Punnett, Sequence, Sort } from "@/components/notes/NoteInteractives";
import { ParticlesScene, RoadScene, WaveScene } from "@/components/notes/NoteScenes";
import { ZoomableFigure } from "@/components/notes/ZoomableFigure";
import { RoadBlock, RoadDiagram, RoadNote } from "@/components/notes/NoteRoad";
import { LabelledFormula } from "@/components/notes/LabelledFormula";
import { CANVAS_WIDTH } from "@/lib/figures/figure";
import { drawNoteFigure } from "@/lib/notes/noteFigures";
import {
  CircuitView,
  DiffusionView,
  EnzymeView,
  GasSyringeView,
  HalfLifeView,
  PhScaleView,
  PredictorSceneView,
} from "@/components/notes/SceneLibrary";
import { BookOpen, Eye, EyeOff, ArrowRight, RotateCcw } from "lucide-react";
import { DataTable, Meter, PageHeader, SciBlock } from "@/components/Shared";
import { SciText } from "@/components/notes/NoteText";
import { SUBJECT_LABEL, SUBJECT_TINT } from "@/lib/curriculum/subjectTheme";
import {
  enzymeFactor,
  headingIds,
  holdTogether,
  inlineRuns,
  caseRuns,
  isRoadNote,
  resultDecimals,
  sliderDecimals,
  unitAfter,
  type CompareDiagram,
  type FigureDiagram,
  type FlowDiagram,
  type LineGraphDiagram,
  type Note,
  type NoteBlock,
  NOTE_COURSE,
  type NoteBoard,
  type NoteDiagram,
  type PredictorDiagram,
  type SliderDiagram,
} from "@/lib/notes/noteFormat";
import {
  fitSize,
  labelBox,
  monotonePath,
  narrowestClear,
  placeLabels,
  sampleCurve,
  textWidth,
  wrapLabel,
  type Box,
  type Pt,
} from "@/lib/notes/graphLayout";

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

export function Reveal({ q, a, marks }: { q: string; a: ReactNode; marks?: number }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="premium-card planner-point-row p-4">
      {/* On a phone the marks sit above the question, so a long one (a table,
          a method's steps) keeps the card's full width. */}
      <div className="flex flex-col-reverse items-start gap-2 sm:flex-row sm:justify-between sm:gap-3">
        {/* A past-paper question keeps its steps, data and tables. */}
        <SciBlock
          text={q}
          inline={(t) => <Inline text={t} />}
          className="min-w-0 flex-1 self-stretch font-bold"
        />
        {marks ? (
          <span className="chip shrink-0">
            {marks} {marks === 1 ? "mark" : "marks"}
          </span>
        ) : null}
      </div>
      {open ? <div className="mt-3">{a}</div> : null}
      <button
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="btn-premium mt-3 inline-flex items-center gap-2 rounded-xl px-3 py-1.5 text-sm min-h-11 sm:pointer-fine:min-h-0"
      >
        {open ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
        {open ? "Hide answer" : "Show answer"}
      </button>
    </div>
  );
}

// ── Diagrams ────────────────────────────────────────────────────────────────

const SERIES_TINTS = ["tint-primary", "tint-rose", "tint-amber", "tint-chem", "tint-emerald"];

/** A phone, as the notes' styles have it. */
const PHONE = "(max-width: 599px)";

/** Whether the screen is a phone's; false until the page has hydrated. */
function usePhone() {
  return useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia(PHONE);
      query.addEventListener("change", onChange);
      return () => query.removeEventListener("change", onChange);
    },
    () => window.matchMedia(PHONE).matches,
    () => false,
  );
}

function LineGraph({ d }: { d: LineGraphDiagram }) {
  const [active, setActive] = useState<string | null>(null);
  const FULL = 640,
    X0 = 44,
    TOP = 30,
    Y0 = 200,
    H = Y0 - TOP;
  const across = (x: number, w: number) =>
    X0 + ((x - d.x.min) / (d.x.max - d.x.min)) * (w - 40 - X0);
  // Marker labels stay inside the drawing.
  const markersOn = (w: number) =>
    (d.markers ?? []).map((m) => {
      const half = textWidth(m.label, 12) / 2;
      const lx = Math.min(Math.max(across(m.x, w), half + 4), w - 4 - half);
      return { ...m, lx, box: labelBox(lx, TOP - 12, m.label, 12) };
    });
  const bandsOn = (w: number) =>
    (d.bands ?? []).map((b) => labelBox((across(b.from, w) + across(b.to, w)) / 2, 0, b.label, 12));
  // At 640 wide the words came out at 6 px on a phone.
  const phone = usePhone();
  const W = phone
    ? narrowestClear((w) => [markersOn(w).map((m) => m.box), bandsOn(w)], FULL)
    : FULL;
  const X1 = W - 40;
  const sx = (x: number) => across(x, W);
  const sy = (y: number) => Y0 - y * H;
  // When x runs through zero (an I–V graph) the axes cross at the origin, as on exam papers.
  const quadrant = d.x.min < 0 && d.x.max > 0;
  const axisX = quadrant ? sx(0) : X0;
  const axisY = quadrant && d.y.zero != null ? sy(d.y.zero) : Y0;
  const tickY = axisY + 18;
  const ticks = d.x.ticks.filter((t) => !(quadrant && t === 0));
  const pixels = d.series.map((s) => s.points.map(([x, y]) => [sx(x), sy(y)] as Pt));

  const markers = markersOn(W);
  // Each line is named where its name fits clearly; the key below names every line.
  const avoid: Box[] = [
    ...markers.map((m) => m.box),
    ...ticks.map((t) => labelBox(sx(t), tickY, String(t), 12)),
    { x0: axisX - 2, y0: TOP - 10, x1: axisX + 2, y1: Y0 },
    { x0: X0, y0: axisY - 2, x1: X1, y1: axisY + 2 },
  ];
  const labels =
    d.series.length > 1
      ? placeLabels(
          pixels.map((p) => sampleCurve(p)),
          d.series.map((s) => s.name),
          { bounds: { x0: X0 + 4, y0: 4, x1: W - 4, y1: Y0 + 26 }, avoid, size: 13 },
        )
      : [];
  // A long axis label takes two lines, and shrinks only if two are not enough.
  const yLines = wrapLabel(d.y.label, 12, H + 24);
  const ySize = fitSize(yLines, 12, H + 24);
  const bandsY = Y0 + 44;
  // The bottom axis is named in the picture, so it keeps its name at full size. A crowded
  // graph keeps a wide canvas on a phone: there the name is drawn larger, to stay readable.
  const xName =
    d.x.unit && !d.x.label.includes(d.x.unit) ? `${d.x.label} (${d.x.unit})` : d.x.label;
  const xBig = phone ? 12 * Math.max(1, W / 400) : 12;
  const xLines = wrapLabel(xName, xBig, W - 12);
  const xSize = fitSize(xLines, xBig, W - 12);
  const xNameY = (d.bands?.length ? bandsY : Math.max(tickY, Y0)) + 8 + xBig;
  const height = xNameY + (xLines.length - 1) * xBig * 1.25 + 8;

  const key =
    d.series.length > 1 ? (
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm font-bold">
        {d.series.map((s, i) => (
          <button
            key={s.name}
            onClick={() => setActive(active === s.name ? null : s.name)}
            aria-pressed={active === s.name}
            className={`${SERIES_TINTS[i]} tap-target inline-flex items-center gap-1.5 rounded-md px-1.5 py-0.5 hover:bg-[color-mix(in_oklab,var(--tint)_12%,transparent)] ${active === s.name ? "bg-[color-mix(in_oklab,var(--tint)_16%,transparent)]" : ""}`}
          >
            <span className="h-1 w-4 rounded-full bg-[var(--tint)]" aria-hidden />
            <span>
              <SciText text={s.name} />
            </span>
          </button>
        ))}
      </div>
    ) : null;

  return (
    <figure className="space-y-3">
      <ZoomableFigure label={d.alt} naturalWidth={FULL} below={key}>
        <svg viewBox={`0 0 ${W} ${height}`} className="w-full" role="img" aria-label={d.alt}>
          <line
            x1={X0}
            y1={axisY}
            x2={X1}
            y2={axisY}
            stroke="var(--foreground)"
            strokeOpacity={quadrant ? ".45" : ".3"}
            strokeWidth="1.5"
          />
          <line
            x1={axisX}
            y1={TOP - 10}
            x2={axisX}
            y2={Y0}
            stroke="var(--foreground)"
            strokeOpacity={quadrant ? ".45" : ".3"}
            strokeWidth="1.5"
          />
          {yLines.map((line, k) => {
            const x = yLines.length > 1 ? 12 + k * 15 : 14;
            return (
              <text
                key={k}
                x={x}
                y={(TOP + Y0) / 2}
                transform={`rotate(-90 ${x} ${(TOP + Y0) / 2})`}
                textAnchor="middle"
                fontSize={ySize}
                fontWeight="700"
                fill="var(--foreground)"
              >
                {line}
              </text>
            );
          })}
          {d.y.zero != null && !quadrant ? (
            <g>
              <line
                x1={X0}
                y1={sy(d.y.zero)}
                x2={X1}
                y2={sy(d.y.zero)}
                stroke="var(--foreground)"
                strokeOpacity=".45"
                strokeDasharray="6 4"
              />
              <text
                x={X0 - 6}
                y={sy(d.y.zero) + 4}
                textAnchor="end"
                fontSize="12"
                fontWeight="800"
                fill="var(--foreground)"
              >
                0
              </text>
            </g>
          ) : null}
          {markers.map((m, i) => (
            <g key={i}>
              <line
                x1={sx(m.x)}
                y1={TOP - 6}
                x2={sx(m.x)}
                y2={Y0}
                stroke="var(--foreground)"
                strokeOpacity=".3"
                strokeDasharray="4 4"
              />
              <text
                x={m.lx}
                y={TOP - 12}
                textAnchor="middle"
                fontSize="12"
                fontWeight="800"
                fill="var(--foreground)"
              >
                {m.label}
              </text>
            </g>
          ))}
          {d.series.map((s, i) => (
            <g
              key={s.name}
              className={SERIES_TINTS[i]}
              opacity={active && active !== s.name ? 0.15 : 1}
              style={{ transition: "opacity .2s" }}
            >
              <path
                d={monotonePath(pixels[i])}
                fill="none"
                stroke="var(--tint)"
                strokeWidth={active === s.name ? 4 : 3}
                strokeLinecap="round"
              />
              {labels[i] ? (
                <text
                  x={labels[i].x}
                  y={labels[i].y}
                  textAnchor="middle"
                  fontSize="13"
                  fontWeight="800"
                  fill="var(--tint)"
                >
                  {s.name}
                </text>
              ) : null}
            </g>
          ))}
          {ticks.map((t) => (
            <text
              key={t}
              x={sx(t)}
              y={tickY}
              textAnchor="middle"
              fontSize="12"
              fontWeight="700"
              fill="var(--foreground)"
            >
              {t}
            </text>
          ))}
          {!d.bands?.length
            ? null
            : d.bands.map((b) => (
                <text
                  key={b.label}
                  x={(sx(b.from) + sx(b.to)) / 2}
                  y={bandsY}
                  textAnchor="middle"
                  fontSize="12"
                  fontWeight="800"
                  fill="var(--foreground)"
                  opacity=".75"
                >
                  {b.label}
                </text>
              ))}
          {xLines.map((line, k) => (
            <text
              key={k}
              x={(X0 + X1) / 2}
              y={xNameY + k * xBig * 1.25}
              textAnchor="middle"
              fontSize={xSize}
              fontWeight="700"
              fill="var(--foreground)"
            >
              {line}
            </text>
          ))}
        </svg>
      </ZoomableFigure>
      {key ? <figcaption>{key}</figcaption> : null}
    </figure>
  );
}

function Flow({ d }: { d: FlowDiagram }) {
  return (
    <figure aria-label={d.alt} className="space-y-2">
      <ol className="flex flex-col items-stretch gap-2 sm:flex-row sm:flex-wrap sm:items-center">
        {d.steps.map((s, i) => (
          <li key={i} className="flex flex-col items-center gap-2 sm:flex-row">
            <span className="rounded-xl border-[1.5px] border-[color-mix(in_oklab,var(--tint)_40%,transparent)] bg-[color-mix(in_oklab,var(--tint)_8%,var(--card))] px-3 py-2 text-center text-base font-bold">
              <Inline text={s} />
            </span>
            {i < d.steps.length - 1 ? (
              <ArrowRight
                className="size-5 shrink-0 rotate-90 text-[var(--tint)] sm:rotate-0"
                aria-hidden
              />
            ) : null}
          </li>
        ))}
      </ol>
      {d.loop ? (
        <p className="flex items-center gap-2 text-sm font-bold">
          <RotateCcw className="size-4 text-[var(--tint)]" aria-hidden /> Then back to the start:
          the cycle repeats.
        </p>
      ) : null}
    </figure>
  );
}

/** A note's table: the shared one, with each cell's **bold** kept. */
function Table({ columns, rows }: { columns: string[]; rows: string[][] }) {
  return <DataTable columns={columns} rows={rows} cell={(t) => <Inline text={t} />} />;
}

function Compare({ d }: { d: CompareDiagram }) {
  return <Table columns={["", ...d.items]} rows={d.rows.map((r) => [r.feature, ...r.values])} />;
}

function Predictor({ d }: { d: PredictorDiagram }) {
  const [i, setI] = useState(0);
  const o = d.options[i];
  return (
    <figure
      aria-label={d.alt}
      className="rounded-2xl border-[1.5px] border-[color-mix(in_oklab,var(--tint)_30%,transparent)] p-4 sm:p-5"
    >
      <p className="font-display text-base font-extrabold">
        <SciText text={d.prompt} />
      </p>
      <div className="mt-3 flex flex-wrap gap-2" role="radiogroup" aria-label={d.prompt}>
        {d.options.map((opt, n) => (
          <button
            key={opt.label}
            role="radio"
            aria-checked={n === i}
            onClick={() => setI(n)}
            className={`chip tap-target ${n === i ? "chip-solid" : ""}`}
          >
            {/* One child, so the chip's gap doesn't split Mg from ²⁺. */}
            <span>
              <SciText text={opt.label} />
            </span>
          </button>
        ))}
      </div>
      {o.scene ? (
        <div className="mt-4">
          <PredictorSceneView s={o.scene} />
        </div>
      ) : null}
      <dl
        className="mt-4 divide-y divide-border rounded-xl bg-[color-mix(in_oklab,var(--tint)_7%,var(--card))] px-4"
        aria-live="polite"
      >
        {d.result_labels.map((label, n) => (
          <div key={label} className="py-3 sm:flex sm:gap-4">
            <dt className="shrink-0 font-bold sm:w-44">
              <SciText text={label} />
            </dt>
            <dd>
              <Inline text={o.results[n]} />
            </dd>
          </div>
        ))}
      </dl>
      {o.explanation ? (
        <p className="mt-3">
          <Inline text={o.explanation} />
        </p>
      ) : null}
    </figure>
  );
}

function fmt(n: number, decimals = 1) {
  return Number.isFinite(n)
    ? holdTogether(
        n
          .toLocaleString("en-GB", {
            useGrouping: false,
            maximumFractionDigits: decimals,
            minimumFractionDigits: decimals,
          })
          .replace("-", "−"),
      )
    : "–";
}

/** An input's value as 0–1 across its own range (a choice counts by position). */
function share(d: SliderDiagram, id: string, vals: Record<string, number>) {
  const inp = d.inputs.find((i) => i.id === id);
  if (!inp) return 0.5;
  if ("choices" in inp) {
    const k = inp.choices.findIndex((c) => c.value === vals[id]);
    return inp.choices.length > 1 ? Math.max(0, k) / (inp.choices.length - 1) : 0.5;
  }
  return (vals[id] - inp.min) / (inp.max - inp.min);
}

/** The largest value an input can take (a slider's max, or its biggest choice). */
function topOf(d: SliderDiagram, id: string) {
  const inp = d.inputs.find((i) => i.id === id);
  if (!inp) return 1;
  return "choices" in inp ? Math.max(...inp.choices.map((c) => c.value)) : inp.max;
}

function SliderSceneView({
  d,
  vals,
  results,
}: {
  d: SliderDiagram;
  vals: Record<string, number>;
  results: number[];
}) {
  const phone = usePhone();
  const s = d.scene!;
  switch (s.kind) {
    case "road":
      return (
        <RoadScene thinking={results[s.thinking]} braking={results[s.braking]} phone={phone} />
      );
    case "wave":
      return (
        <WaveScene
          amplitude={share(d, s.amplitude, vals)}
          frequency={share(d, s.frequency, vals)}
        />
      );
    case "particles": {
      const t = d.inputs.find((i) => i.id === s.temperature);
      return (
        <ParticlesScene
          temperature={vals[s.temperature]}
          melting={s.melting}
          boiling={s.boiling}
          unit={t && !("choices" in t) ? t.unit : undefined}
        />
      );
    }
    case "half-life":
      return <HalfLifeView time={vals[s.time]} halfLife={s.half_life} />;
    case "gas-syringe":
      return (
        <GasSyringeView
          // Read to as many decimal places as the box under it.
          volume={+results[s.volume].toFixed(d.outputs[s.volume].decimals ?? 1)}
          max={s.max}
          rate={s.rate != null ? results[s.rate] : undefined}
        />
      );
    case "circuit":
      return (
        <CircuitView arrangement={s.arrangement} brightness={results[s.brightness]} max={s.max} />
      );
    case "enzyme":
      return (
        <EnzymeView
          value={vals[s.condition]}
          optimum={s.optimum}
          denaturesAt={s.denatures_at}
          oneSided={enzymeFactor(d, s) === "temperature"}
        />
      );
    case "diffusion":
      return (
        <DiffusionView
          left={vals[s.left]}
          right={vals[s.right]}
          top={Math.max(topOf(d, s.left), topOf(d, s.right))}
          membrane={s.membrane}
        />
      );
    case "ph":
      return <PhScaleView ph={vals[s.ph]} />;
  }
}

function Slider({ d }: { d: SliderDiagram }) {
  const [vals, setVals] = useState<Record<string, number>>(() =>
    Object.fromEntries(d.inputs.map((i) => [i.id, "choices" in i ? i.choices[0].value : i.value])),
  );
  const trees = useMemo(() => d.outputs.map((o) => parseFormula(o.formula)), [d.outputs]);
  const results = trees.map((t) => {
    try {
      return evaluate(t, vals);
    } catch {
      return NaN;
    }
  });
  const barIdx = d.outputs.map((o, n) => (o.bar ? n : -1)).filter((n) => n >= 0);
  // Scale the bar to its largest possible size, so it visibly grows and shrinks.
  // Try every corner of the inputs' ranges: an output can grow as an input
  // shrinks (wavelength = speed / frequency).
  const ends = d.inputs.map((i) => {
    const v = "choices" in i ? i.choices.map((c) => c.value) : [i.min, i.max];
    return [Math.min(...v), Math.max(...v)];
  });
  const corners = ends.reduce<number[][]>(
    (acc, [lo, hi]) =>
      acc.flatMap((c) => [
        [...c, lo],
        [...c, hi],
      ]),
    [[]],
  );
  const barTotal = (v: Record<string, number>) =>
    barIdx.reduce((s, n) => s + Math.max(0, evaluate(trees[n], v)), 0);
  let scale = 1;
  try {
    scale = Math.max(
      barTotal(vals),
      ...corners
        .map((c) => barTotal(Object.fromEntries(d.inputs.map((inp, k) => [inp.id, c[k]]))))
        .filter(Number.isFinite),
      1e-9,
    );
  } catch {
    /* bar hidden below */
  }

  const shown = d.outputs.map((o, n) =>
    fmt(results[n], resultDecimals(results[n], o.decimals ?? 1)),
  );

  return (
    <figure
      aria-label={d.alt}
      className="space-y-4 rounded-2xl border-[1.5px] border-[color-mix(in_oklab,var(--tint)_30%,transparent)] p-4 sm:p-5"
    >
      {d.inputs.map((inp) =>
        "choices" in inp ? (
          <div key={inp.id}>
            <p className="font-bold">
              <SciText text={inp.label} />
            </p>
            <div className="mt-2 flex flex-wrap gap-2" role="radiogroup" aria-label={inp.label}>
              {inp.choices.map((c) => (
                <button
                  key={c.label}
                  role="radio"
                  aria-checked={vals[inp.id] === c.value}
                  onClick={() => setVals((v) => ({ ...v, [inp.id]: c.value }))}
                  className={`chip tap-target ${vals[inp.id] === c.value ? "chip-solid" : ""}`}
                >
                  <span>
                    <SciText text={c.label} />
                  </span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div key={inp.id}>
            <label
              htmlFor={`slider-${inp.id}`}
              className="flex flex-wrap items-baseline justify-between gap-2 font-bold"
            >
              <span>
                <SciText text={inp.label} />
              </span>
              <span className="numeral text-lg">
                {fmt(vals[inp.id], sliderDecimals(inp))}
                {inp.unit ? (
                  <>
                    {" "}
                    <SciText text={unitAfter(fmt(vals[inp.id], sliderDecimals(inp)), inp.unit)} />
                  </>
                ) : (
                  ""
                )}
              </span>
            </label>
            <input
              id={`slider-${inp.id}`}
              type="range"
              min={inp.min}
              max={inp.max}
              step={inp.step}
              value={vals[inp.id]}
              onChange={(e) => {
                const n = Number(e.target.value);
                setVals((v) => ({ ...v, [inp.id]: n }));
              }}
              // A shade under the tint: Chrome draws a near-black track under biology's own green.
              className="h-11 w-full accent-[color-mix(in_oklab,var(--tint)_95%,black)] sm:pointer-fine:mt-2 sm:pointer-fine:h-auto"
            />
          </div>
        ),
      )}
      {d.scene ? <SliderSceneView d={d} vals={vals} results={results} /> : null}
      {barIdx.length > 1 && d.scene?.kind !== "road" ? (
        <div
          className="flex h-6 overflow-hidden rounded-full bg-[color-mix(in_oklab,var(--foreground)_8%,transparent)]"
          aria-hidden
        >
          {barIdx.map((n, k) => (
            <span
              key={n}
              className={`${SERIES_TINTS[k]} block h-full bg-[var(--tint)] transition-[width] duration-300`}
              style={{ width: `${(Math.max(0, results[n]) / scale) * 100}%`, opacity: 0.85 }}
            />
          ))}
        </div>
      ) : null}
      <dl
        className="grid gap-3 sm:grid-cols-[repeat(auto-fit,minmax(140px,1fr))]"
        aria-live="polite"
      >
        {d.outputs.map((o, n) => (
          <div
            key={n}
            className={`${o.bar ? SERIES_TINTS[barIdx.indexOf(n)] : ""} rounded-xl bg-[color-mix(in_oklab,var(--tint)_9%,var(--card))] p-3`}
          >
            <dt className="font-bold">
              <SciText text={o.label} />
            </dt>
            <dd className="font-display text-2xl font-extrabold">
              <span className="numeral">{shown[n]}</span>
              {o.unit ? (
                <span className="text-base">
                  {" "}
                  <SciText text={unitAfter(shown[n], o.unit)} />
                </span>
              ) : null}
            </dd>
            {/* A bar on its own belongs to one result, so it stands with that result. */}
            {o.bar && barIdx.length === 1 && d.scene?.kind !== "road" ? (
              <dd className="mt-2" aria-hidden>
                <Meter value={(Math.max(0, results[n]) / scale) * 100} size="lg" />
              </dd>
            ) : null}
          </div>
        ))}
      </dl>
    </figure>
  );
}

/**
 * A figure drawn and checked as exam-question figures are (lib/notes/noteFigures).
 * One that doesn't pass shows nothing: a wrong picture is worse than none.
 */
function Figure({ d }: { d: FigureDiagram }) {
  const drawn = useMemo(() => drawNoteFigure(d.brief), [d.brief]);
  if ("problem" in drawn) {
    if (import.meta.env.DEV) console.warn(`Note figure hidden: ${drawn.problem}`);
    return null;
  }
  return (
    <figure aria-label={d.alt} className="space-y-2">
      {d.title ? (
        <p className="font-display text-base font-extrabold">
          <SciText text={d.title} />
        </p>
      ) : null}
      <ZoomableFigure label={d.alt} naturalWidth={CANVAS_WIDTH}>
        <div
          role="img"
          aria-label={d.alt}
          className="nr-figure"
          dangerouslySetInnerHTML={{ __html: drawn.svg }}
        />
      </ZoomableFigure>
    </figure>
  );
}

function Diagram({ d }: { d: NoteDiagram }) {
  if (
    d.kind === "tlc" ||
    d.kind === "chromatogram" ||
    d.kind === "nmr" ||
    d.kind === "animation" ||
    d.kind === "trail"
  )
    return <RoadDiagram d={d} />;
  if (d.kind === "figure") return <Figure d={d} />;
  if (d.kind === "line-graph") return <LineGraph d={d} />;
  if (d.kind === "flow") return <Flow d={d} />;
  if (d.kind === "predictor") return <Predictor d={d} />;
  if (d.kind === "slider") return <Slider d={d} />;
  if (d.kind === "sequence") return <Sequence d={d} />;
  if (d.kind === "sort") return <Sort d={d} />;
  if (d.kind === "punnett") return <Punnett d={d} />;
  if (d.kind === "practice") return <Practice d={d} />;
  if (d.kind === "explorer") return <Explorer d={d} />;
  return <Compare d={d} />;
}

// ── Blocks ──────────────────────────────────────────────────────────────────

function Block({ b }: { b: NoteBlock }) {
  switch (b.type) {
    case "paragraph":
      return (
        <p>
          <Inline text={b.text} />
        </p>
      );
    case "subheading":
      return (
        <h3 className="font-display pt-2 text-lg font-extrabold">
          <SciText text={b.text} />
        </h3>
      );
    case "definitions":
      return (
        <div className="rounded-xl border-[1.5px] border-[color-mix(in_oklab,var(--tint)_30%,transparent)] p-4">
          <p className="font-display text-base font-extrabold">Key words</p>
          <dl className="mt-2 space-y-2">
            {b.items.map((d) => (
              <div key={d.term} className="sm:flex sm:gap-3">
                <dt className="shrink-0 font-bold text-[color-mix(in_oklab,var(--tint)_75%,var(--foreground))] sm:w-44">
                  <SciText text={d.term} />
                </dt>
                <dd>
                  <Inline text={d.meaning} />
                </dd>
              </div>
            ))}
          </dl>
        </div>
      );
    case "equation":
      return (
        <div className="rounded-2xl bg-[color-mix(in_oklab,var(--tint)_11%,var(--card))] px-4 py-4 text-center sm:px-6">
          {b.label ? (
            <p className="font-display text-sm font-extrabold uppercase tracking-widest text-balance text-[color-mix(in_oklab,var(--tint)_75%,var(--foreground))]">
              {caseRuns(b.label).map((r, i) => (
                <span key={i} className={r.own ? "normal-case" : undefined}>
                  <SciText text={r.text} context={b.label} />
                </span>
              ))}
            </p>
          ) : null}
          {b.arrows?.length ? (
            <div className="mt-3">
              <LabelledFormula
                formula={b.formula}
                arrows={b.arrows}
                // A short formula (2H₂O, ²³⁸₉₂U) is drawn big, so its small numbers are easy to point at.
                className={`font-display font-extrabold ${b.formula.length <= 12 ? "text-4xl sm:text-5xl" : "text-2xl sm:text-[2rem]"}`}
              />
            </div>
          ) : (
            <LabelledFormula
              formula={b.formula}
              className="font-display mt-1 text-xl font-extrabold sm:text-2xl"
            />
          )}
          {b.where?.length ? (
            <ul className="mx-auto mt-3 w-fit max-w-xl space-y-1 text-left text-base">
              {b.where.map((w, i) => (
                <li key={i}>
                  <Inline text={w} />
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      );
    case "key-points":
      return (
        <div className="rounded-xl bg-[color-mix(in_oklab,var(--tint)_9%,var(--card))] p-4">
          <p className="font-display text-base font-extrabold">Key points</p>
          <ul className="mt-2 space-y-1.5">
            {b.items.map((t, i) => (
              <li key={i} className="flex gap-2">
                <span
                  className="mt-[0.6em] size-1.5 shrink-0 rounded-full bg-[var(--tint)]"
                  aria-hidden
                />
                <span>
                  <Inline text={t} />
                </span>
              </li>
            ))}
          </ul>
        </div>
      );
    case "list":
      return (
        <ul className="list-disc space-y-2 pl-6">
          {b.items.map((t, i) => (
            <li key={i}>
              <Inline text={t} />
            </li>
          ))}
        </ul>
      );
    case "steps":
      return (
        <ol className="space-y-4">
          {b.items.map((s, i) => (
            <li key={i} className="flex gap-3">
              <span className="numeral icon-tile size-8 shrink-0 text-sm">{i + 1}</span>
              <p>
                <b>
                  <SciText text={s.lead} />
                </b>{" "}
                <Inline text={s.text} />
              </p>
            </li>
          ))}
        </ol>
      );
    case "table":
      return <Table columns={b.columns} rows={b.rows} />;
    case "diagram":
      return <Diagram d={b.diagram} />;
    // The pieces written for road notes (a tip, a quick check) look the same anywhere.
    default:
      return <RoadBlock b={b} fallback={() => null} />;
  }
}

/**
 * A contents link scrolls to its section without adding a history entry. A
 * plain "#" link pushed one the router can't place, so the note's Back button
 * took it for a note opened from a shared link and went to the curriculum.
 */
function jumpTo(e: ReactMouseEvent<HTMLAnchorElement>, id: string) {
  if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const target = document.getElementById(id);
  if (!target) return;
  e.preventDefault();
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  target.scrollIntoView({ block: "start", behavior: still ? "auto" : "smooth" });
  // Where a keyboard user's next Tab starts, as the link itself would have done.
  target.focus({ preventScroll: true });
}

function Section({ id, heading, children }: { id: string; heading: string; children: ReactNode }) {
  return (
    <section id={id} tabIndex={-1} className="mt-10 scroll-mt-6 space-y-4 outline-none">
      <h2 className="font-display text-xl font-extrabold sm:text-2xl">
        <SciText text={heading} />
      </h2>
      {children}
    </section>
  );
}

// ── The note ────────────────────────────────────────────────────────────────

/** Where a spec code opens: its point on the curriculum page. */
export type NoteCodeLink = { to: string; search: Record<string, string> };

export function NoteView({
  note,
  board,
  codeLinks,
}: {
  note: Note;
  board?: NoteBoard;
  /** Spec code → its point, for the codes the reader can open. */
  codeLinks?: Map<string, NoteCodeLink>;
}) {
  const layer = board ? note.boards[board] : undefined;
  const tint = SUBJECT_TINT[note.subject];
  // The eyebrow is set in capitals, which would turn OCR's "P3.2i" into a
  // code that doesn't exist, so the codes keep their own case.
  const codes = layer?.spec_codes ?? [];
  // One span, because .eyebrow is a flex row and loose children would each
  // become an item with a gap between them.
  const eyebrow = (
    <span>
      {board ? `${NOTE_COURSE[board].level} ` : ""}
      {SUBJECT_LABEL[note.subject]}
      {board ? ` · ${NOTE_COURSE[board].board}` : ""}
      {codes.length > 0 && (
        <span className="normal-case">
          {codes.map((c) => {
            const link = codeLinks?.get(c);
            return (
              <Fragment key={c}>
                {" · "}
                {link ? (
                  // Opens the spec point, with its quizzes and tasks. The
                  // padding widens the tap area without moving the line.
                  <Link
                    to={link.to as never}
                    search={link.search as never}
                    className="py-2 underline decoration-[color-mix(in_oklab,var(--tint)_40%,transparent)] decoration-2 underline-offset-4 hover:text-[var(--tint)] hover:decoration-[var(--tint)]"
                  >
                    {c}
                  </Link>
                ) : (
                  c
                )}
              </Fragment>
            );
          })}
        </span>
      )}
    </span>
  );
  // A road note is drawn as stops down the page; its course line is the same.
  if (isRoadNote(note)) {
    const practice = codes.map((c) => codeLinks?.get(c)).find(Boolean);
    return (
      <RoadNote
        note={note}
        board={board}
        course={eyebrow}
        practice={practice}
        fallback={(b) => <Block b={b} />}
      />
    );
  }

  // Every section in reading order, each with its own anchor: a layer can
  // repeat a heading, and two sections must never share an id.
  const extra = layer?.extra ?? [];
  const headings = [
    ...note.sections.map((s) => s.heading),
    ...extra.map((s) => s.heading),
    ...(layer?.worked_example ? ["Worked example"] : []),
    "Check your understanding",
  ];
  const ids = headingIds(headings);
  const extraAt = note.sections.length;
  const workedAt = extraAt + extra.length;

  return (
    <div className={`${tint} space-y-6`}>
      <PageHeader eyebrow={eyebrow} title={note.title} icon={BookOpen} />

      <article className="premium-card px-5 py-6 text-[1.0625rem] leading-relaxed sm:px-8 sm:py-8">
        <div className="max-w-[68ch]">
          <div className="rounded-xl bg-[color-mix(in_oklab,var(--tint)_9%,var(--card))] p-4 sm:p-5">
            <p className="font-display text-lg font-extrabold">The key idea</p>
            <p className="mt-1">
              <Inline text={note.key_idea} />
            </p>
          </div>

          <nav aria-label="In this note" className="mt-6">
            <p className="font-display text-base font-extrabold">In this note</p>
            <ol className="mt-2 grid gap-x-6 gap-y-1 sm:grid-cols-2">
              {headings.map((h, i) => (
                <li key={ids[i]} className="flex gap-2">
                  <span className="numeral w-5 shrink-0 text-[var(--tint)]">{i + 1}</span>
                  <a
                    href={`#${ids[i]}`}
                    onClick={(e) => jumpTo(e, ids[i])}
                    className="font-bold underline decoration-[color-mix(in_oklab,var(--tint)_40%,transparent)] decoration-2 underline-offset-4 hover:decoration-[var(--tint)]"
                  >
                    <SciText text={h} />
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          {note.sections.map((s, k) => (
            <Section key={ids[k]} id={ids[k]} heading={s.heading}>
              {s.blocks.map((b, i) => (
                <Block key={i} b={b} />
              ))}
            </Section>
          ))}

          {extra.map((s, k) => (
            <Section key={ids[extraAt + k]} id={ids[extraAt + k]} heading={s.heading}>
              {s.blocks.map((b, i) => (
                <Block key={i} b={b} />
              ))}
            </Section>
          ))}

          {layer?.worked_example ? (
            <Section id={ids[workedAt]} heading="Worked example">
              {/* `source` stays in the data for provenance; students see the question, not the paper. */}
              <p>A real exam question on this topic. Try it, then check the answer.</p>
              <Reveal
                q={layer.worked_example.question}
                marks={layer.worked_example.marks}
                a={
                  <ol className="list-decimal space-y-1.5 pl-6">
                    {layer.worked_example.answer_points.map((p, i) => (
                      <li key={i}>
                        <Inline text={p} />
                      </li>
                    ))}
                  </ol>
                }
              />
              {layer.worked_example.tip ? (
                <p>
                  <Inline text={layer.worked_example.tip} />
                </p>
              ) : null}
            </Section>
          ) : null}

          <Section id={ids[ids.length - 1]} heading="Check your understanding">
            <div className="grid gap-3">
              {note.checks.map((c, i) => (
                <Reveal
                  key={i}
                  q={c.q}
                  marks={c.marks}
                  a={
                    <p>
                      <Inline text={c.a} />
                    </p>
                  }
                />
              ))}
            </div>
          </Section>
        </div>
      </article>
    </div>
  );
}
