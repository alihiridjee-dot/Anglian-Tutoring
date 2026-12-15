/**
 * The shared vocabulary every screen is built from.
 *
 * Before this file each page derived its own heading, empty state and loading
 * treatment, which is why they had all drifted apart. A page should reach for
 * these rather than hand-rolling a fourth variant of the same block — that is
 * what keeps the marketing pages, onboarding and the signed-in app looking
 * like one product.
 *
 * The surface treatments themselves live in `styles.css` (`.pop-card`,
 * `.btn-hero`, `.sticker`…); these components only decide layout and which of
 * those classes a given block earns.
 */
import { Link } from "@tanstack/react-router";
import {
  Fragment,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import type { LucideIcon } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";

import { cn } from "@/lib/utils";
import { describeError } from "@/lib/platform/errors";
import {
  concentrationFractions,
  sciRuns,
  toSciNotation,
  type SciRun,
} from "@/lib/platform/sciNotation";
import {
  isGap,
  isUnknown,
  textBlocks,
  type Reaction,
  type ReactionArrow,
} from "@/lib/platform/textBlocks";
import { SUBJECT_TINT, subjectLabel } from "@/lib/curriculum/subjectTheme";
import { Confetti, Mascot, Sparkles, type MascotName, type Mood } from "@/components/Doodles";

/**
 * Page heading used by every screen, so they all start the same way.
 *
 * The title is set large and in the display face: these are short pages, and
 * the heading is what tells someone which one they are on at a glance.
 */
export function PageHeader({
  eyebrow,
  title,
  lede,
  icon: Icon,
  children,
}: {
  eyebrow?: ReactNode;
  title: string;
  lede?: string;
  icon?: LucideIcon;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div className="min-w-0">
        {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
        <h1 className="font-display mt-2 flex items-center gap-3 text-3xl font-extrabold sm:text-4xl">
          {Icon ? (
            <span className="icon-tile size-10 shrink-0 sm:size-11">
              <Icon className="size-5 sm:size-6" aria-hidden />
            </span>
          ) : null}
          <span className="min-w-0">{title}</span>
        </h1>
        {lede ? (
          <p className="text-muted-foreground mt-2 max-w-2xl text-sm leading-relaxed">{lede}</p>
        ) : null}
      </div>
      {children ? <div className="flex flex-wrap items-center gap-2">{children}</div> : null}
    </div>
  );
}

/** Small heading inside a page, for the second and third block down. */
export function SectionHeading({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 className="font-display text-lg font-extrabold sm:text-xl">{title}</h2>
        {hint ? <p className="text-muted-foreground mt-0.5 text-xs">{hint}</p> : null}
      </div>
      {children ? <div className="flex flex-wrap items-center gap-2">{children}</div> : null}
    </div>
  );
}

/**
 * A pill: status, a date, a count — anything small that labels the thing
 * beside it.
 *
 * The `.chip` class already sets the shape and the colour; this decides what
 * goes inside, so an icon is the same size and sits the same distance from its
 * text on every screen. Pills drawn by hand had drifted to four icon sizes.
 * `tint` takes a `tint-*` class; without one the pill follows its parent's.
 */
export function Chip({
  icon: Icon,
  tint,
  className,
  children,
}: {
  icon?: LucideIcon;
  tint?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span className={cn("chip", tint, className)}>
      {Icon ? <Icon className="size-3.5 shrink-0" aria-hidden /> : null}
      {children}
    </span>
  );
}

/**
 * The empty state — and the main home of the doodle cast.
 *
 * Used heavily: a student with nothing set, a tutor with an unseeded spec, a
 * marking queue that is (happily) empty. An empty screen with a character and a
 * line of dry copy is the difference between "not built" and "nothing to do
 * right now", and it is the cheapest place in the app to have a personality.
 */
export function EmptyState({
  title,
  body,
  action,
  mascot = "books",
  mood = "sleepy",
  compact = false,
}: {
  title: string;
  /** Optional: a title that says it all needs no grey line under it. */
  body?: string;
  /** A page to go to, or something to do here (open a dialog). */
  action?: { to: string; label: string } | { onClick: () => void; label: string };
  mascot?: MascotName;
  mood?: Mood;
  compact?: boolean;
}) {
  const act = (className: string) =>
    !action ? null : "onClick" in action ? (
      <button type="button" onClick={action.onClick} className={className}>
        {action.label}
      </button>
    ) : (
      <Link to={action.to as never} className={className}>
        {action.label}
      </Link>
    );
  if (compact)
    return (
      <div className="space-y-2 text-sm">
        <h3 className="text-sm font-bold">{title}</h3>
        {body && <p className="text-muted-foreground">{body}</p>}
        {act("btn-premium inline-flex px-3 py-2")}
      </div>
    );
  return (
    <div className="pop-card flex flex-col items-center px-6 py-10 text-center">
      <Mascot name={mascot} mood={mood} size={104} className="mb-4" />
      <h3 className="font-display text-xl font-extrabold">{title}</h3>
      {body && (
        <p className="text-muted-foreground mx-auto mt-2 max-w-md text-sm leading-relaxed">
          {body}
        </p>
      )}
      {act("btn-soft mt-6 inline-flex items-center rounded-xl px-5 py-2.5 text-sm")}
    </div>
  );
}

/**
 * Loading.
 *
 * Three bouncing blocks rather than a spinner: it reads as the page building
 * itself, and it matches the blocky vocabulary the rest of the kit uses.
 */
export function Spinner({
  label = "Loading",
  className = "py-20",
  compact = false,
}: {
  label?: string;
  /** Override the vertical padding when this sits inside a panel, not a page. */
  className?: string;
  /** Just the blocks, for a spot the size of a button. The label is still read out. */
  compact?: boolean;
}) {
  const blocks = (
    <span aria-hidden className="flex items-end gap-1.5">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="load-dot block size-2.5 rounded-[4px] bg-[color:var(--tint)]"
          style={{ "--dot-delay": `${i * 130}ms` } as React.CSSProperties}
        />
      ))}
    </span>
  );
  if (compact)
    return (
      <span className="inline-flex shrink-0 items-center px-1">
        {blocks}
        <span className="sr-only">{label}…</span>
      </span>
    );
  return (
    <div className={cn("flex flex-col items-center justify-center gap-3", className)}>
      {blocks}
      <span className="text-muted-foreground text-sm font-semibold">{label}…</span>
    </div>
  );
}

/**
 * A failed load, said plainly, with a way out.
 *
 * Pass `onRetry` — a query's `refetch` — wherever there is one. Without it the
 * note is a dead end: the only way to try again is a browser reload, which a
 * student mid-homework shouldn't have to know about, and which throws away
 * whatever else on the page had loaded fine.
 */
export function ErrorNote({
  error,
  onRetry,
  retryLabel = "Try again",
}: {
  error: unknown;
  onRetry?: () => void;
  /** What the button does, when that is not simply the same thing again ("Reload"). */
  retryLabel?: string;
}) {
  return (
    <div className="tint-rose pop-card flex items-start gap-3 p-4 text-sm">
      <span className="icon-tile size-8 shrink-0 text-base font-black">!</span>
      <div className="min-w-0 flex-1">
        <p className="font-display font-bold text-[color:var(--tint)]">That didn&apos;t work</p>
        <p className="text-muted-foreground mt-0.5 leading-relaxed">{describeError(error)}</p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="btn-soft mt-3 inline-flex h-9 items-center rounded-lg px-4 text-sm font-semibold"
          >
            {retryLabel}
          </button>
        )}
      </div>
    </div>
  );
}

/**
 * A pop-up, lifted out of the page into <body>.
 *
 * The page area (`.page-aurora`) is its own stacking context, so nothing in it
 * can rise over the sticky top bar or the sidebar, whatever its z-index: they
 * stayed bright over a dimmed backdrop, and a tall sheet lost its title under
 * the bar. Wrap a pop-up's backdrop in this. It brings the `--tint` of the
 * spot it was opened from, so a chemistry sheet's periodic table is still
 * chemistry-coloured outside the sheet.
 */
export function AbovePage({ children }: { children: ReactNode }) {
  const anchor = useRef<HTMLSpanElement>(null);
  const [tint, setTint] = useState<string | null>(null);
  useLayoutEffect(() => {
    if (anchor.current) setTint(getComputedStyle(anchor.current).getPropertyValue("--tint").trim());
  }, []);
  return (
    <>
      <span ref={anchor} hidden />
      {tint !== null &&
        createPortal(
          <div
            className="contents"
            style={tint ? ({ "--tint": tint } as CSSProperties) : undefined}
          >
            {children}
          </div>,
          document.body,
        )}
    </>
  );
}

/**
 * Progress bar, drawn inside a sunken outlined track so it reads as a filled
 * gauge rather than a stray coloured line. `label` puts the percentage on the
 * right without a second layout in every caller.
 */
export function Meter({
  value,
  className,
  label,
  size = "md",
  fillIn = false,
}: {
  value: number;
  className?: string;
  label?: boolean;
  size?: "sm" | "md" | "lg";
  /**
   * Fill up from empty on arrival, loader stripes running, and settle on the
   * value. Plays on mount, so key the meter by its value to replay it.
   */
  fillIn?: boolean;
}) {
  const pct = Math.max(0, Math.min(100, value));
  const h = size === "sm" ? "h-2" : size === "lg" ? "h-4" : "h-3";
  const bar = (
    <div
      className={cn(
        h,
        "w-full overflow-hidden rounded-full border border-[color:color-mix(in_oklab,var(--tint)_20%,transparent)] bg-[color:color-mix(in_oklab,var(--foreground)_6%,transparent)]",
        !label && className,
      )}
      role="progressbar"
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={cn(
          "h-full rounded-full bg-[color:var(--tint)]",
          fillIn ? "meter-fill" : "transition-[width] duration-700 ease-out",
        )}
        style={{ width: `${pct}%` }}
      />
    </div>
  );

  if (!label) return bar;
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      {bar}
      <span className="numeral shrink-0 text-sm text-[color:var(--tint)]">{Math.round(pct)}%</span>
    </div>
  );
}

/**
 * A circular gauge, for the one number a screen is actually about.
 *
 * Draws with `--ring-len` / `--ring-end` so the sweep animates in CSS and the
 * reduced-motion rule can land it flat at the final value. The sweep plays on
 * mount, so key a ring by its value to replay it when the number changes.
 *
 * `soft` draws the sweep in a paler mix of the tint, for a ring that sits
 * beside a solid one and means something different — a goal next to progress.
 */
export function Ring({
  value,
  size = 76,
  stroke = 9,
  soft = false,
  children,
  className,
}: {
  value: number;
  size?: number;
  stroke?: number;
  soft?: boolean;
  children?: ReactNode;
  className?: string;
}) {
  const pct = Math.max(0, Math.min(100, value));
  const r = (size - stroke) / 2;
  const len = 2 * Math.PI * r;
  return (
    <div
      className={cn("relative inline-flex items-center justify-center", className)}
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          stroke="color-mix(in oklab, var(--foreground) 8%, transparent)"
        />
        {/* Skipped at zero: a zero-length dash still paints its round cap, a
            stray dot at twelve o'clock on a ring that should be empty. */}
        {pct > 0 && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            strokeWidth={stroke}
            strokeLinecap="round"
            stroke={soft ? "color-mix(in oklab, var(--tint) 40%, var(--card))" : "var(--tint)"}
            className="ring-draw"
            style={
              {
                strokeDasharray: len,
                "--ring-len": len,
                "--ring-end": len * (1 - pct / 100),
              } as React.CSSProperties
            }
          />
        )}
      </svg>
      <span className="absolute inset-0 flex flex-col items-center justify-center">
        {children ?? <span className="numeral text-lg">{Math.round(pct)}%</span>}
      </span>
    </div>
  );
}

/**
 * Headline number.
 *
 * The value is set large on purpose — these tiles are read at a glance, and the
 * label under it is what carries the meaning.
 */
export function StatTile({
  label,
  value,
  hint,
  icon: Icon,
  tint,
}: {
  label: string;
  value: string;
  hint?: string;
  icon?: LucideIcon;
  tint?: string;
}) {
  return (
    <div className={cn("pop-card p-4 sm:p-5", tint)}>
      <div className="flex items-start justify-between gap-3">
        <p className="font-display text-muted-foreground text-[0.7rem] font-extrabold tracking-[0.14em] uppercase">
          {label}
        </p>
        {Icon ? (
          <span className="icon-tile size-8 shrink-0">
            <Icon className="size-4" aria-hidden />
          </span>
        ) : null}
      </div>
      <p className="numeral mt-3 text-4xl text-[color:var(--tint)]">{value}</p>
      {hint ? <p className="text-muted-foreground mt-1.5 text-xs leading-snug">{hint}</p> : null}
    </div>
  );
}

/**
 * The milestone banner. Confetti + a stamped sticker.
 *
 * Deliberately rare: reaching for this on anything short of a real achievement
 * is how a product ends up congratulating people for logging in.
 */
export function Milestone({
  sticker,
  title,
  body,
  mascot = "star",
  children,
}: {
  sticker: string;
  title: string;
  body?: string;
  mascot?: MascotName;
  children?: ReactNode;
}) {
  return (
    <div className="banner-strip overflow-hidden p-5 sm:p-6">
      <Confetti />
      <div className="flex flex-wrap items-center gap-5">
        <Mascot name={mascot} mood="proud" size={84} idle={false} className="cheer" />
        <div className="min-w-0 flex-1">
          <span className="sticker stamp-in mb-2 inline-flex">
            <Sparkles className="size-3.5 text-[color:var(--pop-ink)]" />
            {sticker}
          </span>
          <h3 className="font-display text-xl font-extrabold sm:text-2xl">{title}</h3>
          {body ? (
            <p className="text-muted-foreground mt-1 text-sm leading-relaxed">{body}</p>
          ) : null}
        </div>
        {children ? <div className="flex flex-wrap gap-2">{children}</div> : null}
      </div>
    </div>
  );
}
/**
 * The segmented toggle.
 *
 * Built on the kit's own `.tab-row` / `.tab-item` chassis, with one addition:
 * the active pill is a single element that *moves* between segments rather than
 * several backgrounds that blink on and off. That is what `layoutId` buys, and
 * it is the difference between a control that feels mechanical and one that
 * feels physical.
 *
 * `layoutId` must be unique per control on a page — two toggles sharing one id
 * would have their pills try to fly into each other.
 *
 * An item with a zero count is shown and disabled rather than dropped, so the
 * row keeps its shape as work moves through it and the tab in a given position
 * is always the same tab.
 */
export interface ToggleItem {
  value: string;
  label: string;
  /** Shown as a numeral beside the label. A zero disables the segment. */
  count?: number;
  /** Repaints this segment — e.g. a subject's own colour. */
  tint?: string;
}

export function SegmentedToggle({
  items,
  value,
  onChange,
  layoutId,
  label,
}: {
  items: ToggleItem[];
  value: string;
  onChange: (value: string) => void;
  layoutId: string;
  label: string;
}) {
  // Someone who has asked not to be moved gets the same control without the
  // glide — the pill still lands in the right place, it just doesn't travel.
  const reduceMotion = useReducedMotion();

  // On a phone the row is wider than the screen and scrolls sideways, so the
  // selected segment can sit off the right-hand edge — a control that doesn't
  // show you what it is set to. Keep it in view whenever it changes.
  const activeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [value]);

  if (items.length < 2) return null;

  return (
    <div
      // Up to four segments share a phone's width (see `.tab-row-fluid`);
      // more than that would crush the labels, so those rows scroll instead.
      className={cn("tab-row", items.length <= 4 && "tab-row-fluid")}
      role="tablist"
      aria-label={label}
    >
      {items.map((item) => {
        const active = item.value === value;
        const empty = item.count === 0;
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            ref={active ? activeRef : undefined}
            aria-selected={active}
            disabled={empty && !active}
            onClick={() => onChange(item.value)}
            // The chassis paints its own active state; here the sliding pill is
            // that state, so the built-in one is suppressed rather than drawn
            // underneath it. `aria-selected` stays for screen readers.
            className={cn(
              "tab-item relative aria-selected:bg-transparent aria-selected:shadow-none",
              empty && !active && "cursor-default opacity-45",
              item.tint,
            )}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                className="tab-pill absolute inset-0"
                transition={
                  reduceMotion ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 36 }
                }
              />
            )}
            <span className={cn("relative", active && "text-[color:var(--tint)] font-bold")}>
              {item.label}
            </span>
            {item.count !== undefined && (
              <span
                className={cn(
                  "numeral relative text-xs",
                  active ? "text-[color:var(--tint)]" : "text-muted-foreground",
                )}
              >
                {item.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/**
 * The subject switcher — a segmented toggle that carries each subject's colour.
 *
 * The three sciences are colour-coded everywhere else in the product, so the
 * pill arrives in the subject's own green, violet or blue and agrees with the
 * cards it is about to repaint, instead of sitting above them in brand blue.
 *
 * Renders nothing below two subjects. A toggle with one option is furniture.
 */
export function SubjectToggle({
  subjects,
  value,
  onChange,
  label = "Subject",
  layoutId = "subject-toggle-pill",
}: {
  subjects: string[];
  value: string;
  onChange: (subject: string) => void;
  label?: string;
  /** Unique per mounted toggle: two sharing one would pass the pill between them. */
  layoutId?: string;
}) {
  return (
    <SegmentedToggle
      layoutId={layoutId}
      label={label}
      value={value}
      onChange={onChange}
      items={subjects.map((s) => ({
        value: s,
        label: subjectLabel(s),
        tint: SUBJECT_TINT[s] ?? "tint-primary",
      }))}
    />
  );
}

/**
 * Science text: subscripts and superscripts drawn properly, however the text
 * was typed or stored, so "Mg2+" and "SO4^2-" read as Mg²⁺ and SO₄²⁻.
 *
 * Use it for every question, option, explanation, mark scheme, answer and
 * piece of feedback, wherever it is shown. The small figures are drawn in the
 * surrounding face: the web fonts carry no subscript characters, so stored ₂
 * would otherwise fall back to a system font mid-word.
 *
 * Every stored line break is drawn, whatever the box around it does with
 * white space: a key, a method's steps or a list of results written one item
 * per line must never run together into one sentence.
 */
export function SciText({
  text,
  context,
  oneLine,
}: {
  text: string | null | undefined;
  /** Text shown alongside (a question beside its options), so they are all written alike. */
  context?: string;
  /** A one-line preview (a message in a list): line breaks become spaces. */
  oneLine?: boolean;
}) {
  // Matched from the first space of a run only: tried from every one, a long
  // run of spaces froze the page.
  const shown = oneLine ? (text ?? "").replace(/(?<!\s)\s*\r?\n\s*/g, " ") : (text ?? "");
  const pieces = useMemo(() => {
    const maybe = !oneLine && shown.includes("[") && /[/÷]/.test(shown);
    const tidy = maybe ? toSciNotation(shown, context) : "";
    const split = tidy ? concentrationFractions(tidy) : [];
    if (!split.some((p) => p.kind === "fraction")) return [sciRuns(shown, context)];
    // Each piece read with the whole text, so it is written as it would be in place.
    const near = context ? `${tidy}\n${context}` : tidy;
    return split.map((p) =>
      p.kind === "text"
        ? sciRuns(p.text, near)
        : { ...p, top: sciRuns(p.top, near), bottom: sciRuns(p.bottom, near) },
    );
  }, [shown, context, oneLine]);
  return (
    <>
      {pieces.map((p, i) =>
        Array.isArray(p) ? (
          <Fragment key={i}>{drawRuns(p)}</Fragment>
        ) : (
          // A concentration fraction stacked, as exam papers print it. What
          // was written between and after the halves (" / (", ")") is still
          // there for a screen reader and a copy.
          <span key={i} className="sci-frac">
            <span>{drawRuns(p.top)}</span>
            <span className="sr-only">{p.over}</span>
            <span>{drawRuns(p.bottom)}</span>
            <span className="sr-only">{p.close}</span>
          </span>
        ),
      )}
    </>
  );
}

/** Science text's runs drawn: small figures in the surrounding face, line breaks kept. */
function drawRuns(runs: SciRun[]): ReactNode[] {
  const out: ReactNode[] = [];
  for (let i = 0; i < runs.length; i++) {
    const r = runs[i];
    const below = runs[i + 1];
    // A nuclide, ²³⁸₉₂U: mass number stacked over atomic number, in front of
    // the symbol, as exam papers print it.
    if (r.kind === "sup" && below?.kind === "sub" && /^[A-Z]/.test(runs[i + 2]?.text ?? "")) {
      out.push(
        <span key={i} className="sci-nuclide">
          <sup>{r.text}</sup>
          <sub>{below.text}</sub>
        </span>,
      );
      i++;
    } else if (r.kind === "sub")
      out.push(
        <sub key={i} className="sci-sub">
          {r.text}
        </sub>,
      );
    else if (r.kind === "sup")
      out.push(
        <sup key={i} className="sci-sup">
          {r.text}
        </sup>,
      );
    else out.push(<Fragment key={i}>{withBreaks(r.text)}</Fragment>);
  }
  return out;
}

/** Text with each line break drawn as one. */
function withBreaks(text: string): ReactNode {
  const lines = text.split(/\r?\n/);
  return lines.length === 1 ? text : lines.flatMap((l, i) => (i ? [<br key={i} />, l] : [l]));
}

/**
 * A table: a header row over its rows on a wider screen. On a phone each row
 * becomes a block (its first cell as the heading, then each cell under its
 * column's name), so nothing scrolls sideways. `cell` draws each piece of
 * text, so a note can keep its **bold** and a question its notation. `gap`
 * draws a cell the student fills in (lib/homework/answerSheet) in place of
 * its text.
 */
export function DataTable({
  columns,
  rows,
  cell = (text) => <SciText text={text} />,
  gap,
}: {
  columns: string[];
  rows: string[][];
  cell?: (text: string) => ReactNode;
  gap?: (row: number, col: number) => ReactNode | undefined;
}) {
  const at = (row: number, col: number) => gap?.(row, col) ?? cell(rows[row][col]);
  return (
    <>
      {/* Its own weights, inside bold question text too. */}
      <table className="hidden w-full border-collapse text-left text-base font-normal sm:table">
        <thead>
          <tr className="border-b-2 border-[color-mix(in_oklab,var(--tint)_40%,transparent)]">
            {columns.map((c, i) => (
              <th key={i} className="font-display py-2 pr-4 font-extrabold">
                {cell(c)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody
          className={cn(
            "[&_td]:py-3 [&_td]:pr-4 [&_tr]:border-b [&_tr]:border-border",
            // A row of boxes to fill reads across its middle.
            gap ? "[&_td]:align-middle" : "[&_td]:align-top",
          )}
        >
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((c, j) => (
                <td key={j} className={j === 0 ? "font-bold" : undefined}>
                  {at(i, j)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {/* On a phone a table becomes stacked blocks, so nothing scrolls sideways. */}
      <div className="divide-y divide-border font-normal sm:hidden">
        {rows.map((r, i) => (
          <div key={i} className="py-3">
            <div className="font-display text-lg font-extrabold">{at(i, 0)}</div>
            {r.slice(1).map((_, j) => (
              <div key={j} className={gap ? "mt-2" : undefined}>
                <b>{cell(columns[j + 1])}:</b> {at(i, j + 1)}
              </div>
            ))}
          </div>
        ))}
      </div>
    </>
  );
}

/**
 * One arrow of an equation, drawn from what was written: → or ⇌ (two
 * half-headed arrows), stretched to the width of its labels, reagents over
 * it and conditions under it. A catalyst is a solid chip, so it is never
 * read as something used up. Both an across and a down arrow are drawn and
 * the stylesheet shows the one the layout needs.
 */
function ReactionArrowMark({
  arrow,
  cell,
}: {
  arrow: ReactionArrow;
  cell: (text: string) => ReactNode;
}) {
  const labels = (list: ReactionArrow["above"], side: string) =>
    list.length ? (
      <span className={`reaction-labels ${side}`}>
        {list.map((l, i) =>
          l.catalyst ? (
            <span key={i} className="chip chip-solid">
              {l.text ? <span>{cell(l.text)}</span> : null}
              <span className="font-medium">catalyst</span>
            </span>
          ) : (
            <span key={i}>{cell(l.text)}</span>
          ),
        )}
      </span>
    ) : null;
  return (
    <span className="reaction-arrow">
      <span className="sr-only">{arrow.reversible ? " ⇌ " : " → "}</span>
      {labels(arrow.above, "reaction-above")}
      <svg className="reaction-across" height="14" aria-hidden>
        {arrow.reversible ? (
          <>
            <line x1="1" y1="5" x2="100%" y2="5" />
            <line x1="0" y1="10" x2="100%" y2="10" transform="translate(-1)" />
            <svg x="100%" overflow="visible">
              <path d="M-1 5 L-7 1" />
            </svg>
            <path d="M1 10 L7 14" />
          </>
        ) : (
          <>
            <line x1="1" y1="7" x2="100%" y2="7" transform="translate(-2)" />
            <svg x="100%" overflow="visible">
              <path d="M-8 2 L-2 7 L-8 12" />
            </svg>
          </>
        )}
      </svg>
      <svg className="reaction-down" width="14" height="36" aria-hidden>
        {arrow.reversible ? (
          <>
            <line x1="5" y1="1" x2="5" y2="100%" transform="translate(0 -1)" />
            <line x1="10" y1="1" x2="10" y2="100%" />
            <svg y="100%" overflow="visible">
              <path d="M5 -1 L1 -7" />
            </svg>
            <path d="M10 1 L14 7" />
          </>
        ) : (
          <>
            <line x1="7" y1="1" x2="7" y2="100%" transform="translate(0 -2)" />
            <svg y="100%" overflow="visible">
              <path d="M2 -8 L7 -2 L12 -8" />
            </svg>
          </>
        )}
      </svg>
      {labels(arrow.below, "reaction-below")}
    </span>
  );
}

/**
 * An equation lifted out of its question (rules in lib/platform/textBlocks).
 * One step is a strip: its substances in display type either side of the
 * arrow. Several steps are a route: each compound in a box, an unknown one
 * ("Y") dashed, the arrows between them in the order written. A route runs
 * across when it fits on one line and down the page when it doesn't, so an
 * arrow never points off the end of a line at a box on the next.
 */
function ReactionStrip({
  reaction,
  cell,
}: {
  reaction: Reaction;
  cell: (text: string) => ReactNode;
}) {
  const route = reaction.arrows.length > 1;
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !route) return;
    // Measured as a row: the class is put on by hand, so React, which never
    // changes this element's className, leaves it be.
    const fit = () => {
      el.classList.remove("reaction-route-down");
      el.classList.toggle("reaction-route-down", el.scrollWidth > el.clientWidth + 1);
    };
    fit();
    const seen = new ResizeObserver(fit);
    seen.observe(el);
    return () => seen.disconnect();
  }, [route, reaction]);
  return (
    <div ref={ref} className={route ? "reaction reaction-route" : "reaction"}>
      {reaction.stops.map((stop, i) => (
        <Fragment key={i}>
          {i > 0 && <ReactionArrowMark arrow={reaction.arrows[i - 1]} cell={cell} />}
          {route ? (
            <span className={isUnknown(stop) ? "reaction-box reaction-unknown" : "reaction-box"}>
              {cell(stop)}
            </span>
          ) : (
            // Each substance is one piece, so a long equation wraps at a "+".
            stop.split(/\s+\+\s+/).map((term, k) => (
              <Fragment key={k}>
                {k > 0 && <span aria-hidden>+</span>}
                {k > 0 && <span className="sr-only"> + </span>}
                {/* A substance the student writes is an empty slot, like an unknown in a route. */}
                {isGap(term) ? (
                  <span className="reaction-box reaction-unknown reaction-gap">
                    <span className="sr-only">blank</span>
                  </span>
                ) : (
                  <span>{cell(term)}</span>
                )}
              </Fragment>
            ))
          )}
        </Fragment>
      ))}
      {reaction.energy && (
        <span className="reaction-energy">
          <span className="sr-only"> </span>
          {cell(reaction.energy)}
        </span>
      )}
    </div>
  );
}

/**
 * Question text as a block: its paragraphs, its lines (a key, a method's
 * steps, a list of results) and any table written as " | " rows, drawn as a
 * real table (rules in lib/platform/textBlocks). Use it wherever a question
 * is shown; `inline` draws the text inside, SciText unless a note brings its
 * own **bold**. `fill` draws the cells a student fills in: it is asked for
 * each empty cell of each table that has any, the tables counted from
 * `fillFrom` (a question drawn in pieces counts across them).
 */
export function SciBlock({
  text,
  context,
  inline,
  fill,
  fillFrom = 0,
  className,
}: {
  text: string | null | undefined;
  /** Text shown alongside (a question beside its options), so they are all written alike. */
  context?: string;
  inline?: (text: string) => ReactNode;
  fill?: (table: number, row: number, col: number) => ReactNode;
  fillFrom?: number;
  className?: string;
}) {
  const blocks = useMemo(() => textBlocks(text ?? ""), [text]);
  // Which table to fill each block is, or -1.
  const nth = useMemo(() => {
    let n = fillFrom;
    return blocks.map((b) => (b.kind === "table" && b.rows.some((r) => r.some(isGap)) ? n++ : -1));
  }, [blocks, fillFrom]);
  const draw = inline ?? ((t: string) => <SciText text={t} context={context ?? text ?? ""} />);
  return (
    <div className={cn("space-y-3", className)}>
      {blocks.map((b, i) =>
        b.kind === "table" ? (
          <DataTable
            key={i}
            columns={b.columns}
            rows={b.rows}
            cell={draw}
            gap={
              fill && nth[i] >= 0
                ? (r, c) => (isGap(b.rows[r][c]) ? fill(nth[i], r, c) : undefined)
                : undefined
            }
          />
        ) : b.kind === "reaction" ? (
          <ReactionStrip key={i} reaction={b} cell={draw} />
        ) : (
          <p key={i}>{draw(b.text)}</p>
        ),
      )}
    </div>
  );
}
