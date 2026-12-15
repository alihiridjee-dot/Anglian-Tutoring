/**
 * A food web: each organism's name, and an arrow from each food to what eats
 * it. Rows run up from the producers (organisms that eat nothing) at the
 * bottom, and each organism's row is worked out from the arrows, the longest
 * feeding path up to it from a producer, so the writer never states a level.
 * The names sit in their rows in whichever order lets every arrow miss every
 * other name; a web that cannot be drawn so is refused. The checker reads the
 * arrows back off the drawing, finds the names at their ends, and works the
 * rows out again from them.
 */
import type { Box, Pt } from "../figureCheck";
import { and } from "../figureSvg";
import { boxOf } from "./marks";
import { isAskedLetter } from "./checked";
import type { FigureKind } from "./kind";
import { crossesBox, crossing, grow, toBox } from "./linework";
import { drawParts, partProblems, type Part } from "./parts";

export type TrophicWebBrief = {
  kind: "trophic-web";
  organisms: string[];
  /** [food, eater] pairs: an arrow from each food to what eats it. */
  eaten: [string, string][];
  /** Organisms written as a letter, for the one the question asks about. */
  letters: Record<string, string>;
};

const NAME = /^[A-Za-z][A-Za-z' -]{1,11}$/;
const MAX_ROWS = 4;
const PER_ROW = 3;
/** Where the names in a row may stand, by how many share it. */
const SLOTS: Record<number, number[][]> = {
  1: [[180], [110], [250]],
  2: [
    [110, 250],
    [70, 180],
    [180, 290],
    [70, 290],
  ],
  3: [[70, 180, 290]],
};

/**
 * Each organism's row: 1 for a producer, else one more than the highest row
 * of anything it eats. Null when the links go round in a loop.
 */
export function rowsOf(names: string[], eaten: [string, string][]): Map<string, number> | null {
  const rows = new Map<string, number>();
  const visiting = new Set<string>();
  const row = (n: string): number | null => {
    if (rows.has(n)) return rows.get(n)!;
    if (visiting.has(n)) return null;
    visiting.add(n);
    let r = 1;
    for (const [food, eater] of eaten)
      if (eater === n) {
        const f = row(food);
        if (f === null) return null;
        r = Math.max(r, f + 1);
      }
    visiting.delete(n);
    rows.set(n, r);
    return r;
  };
  for (const n of names) if (row(n) === null) return null;
  return rows;
}

const shown = (b: TrophicWebBrief, n: string) => b.letters[n] ?? n;
const styleOf = (b: TrophicWebBrief, n: string) => (b.letters[n] ? "qf-strong" : "qf-text");

type Placed = { name: string; x: number; y: number; box: Box };

/** The canvas height and each row's baseline, bottom row first. */
function rowLines(rows: number) {
  const H = rows === MAX_ROWS ? 240 : 200;
  const gap = (H - 14 - 30) / (rows - 1);
  return { H, ys: Array.from({ length: rows }, (_, i) => H - 14 - i * gap) };
}

/** An arrow from a food's name to its eater's: off the top of one, ending just under the other. */
function arrowOf(f: Placed, e: Placed): [Pt, Pt] {
  const lean = (from: Placed, to: Placed) => {
    const half = (from.box.x1 - from.box.x0) / 2 - 3;
    return from.x + Math.max(-half, Math.min(half, (to.x - from.x) * 0.3));
  };
  return [
    [lean(f, e), f.box.y0 - 3],
    [lean(e, f), e.box.y1 + 5],
  ];
}

/**
 * The names placed and the arrows between them: of every order and spacing
 * the rows allow, the one whose arrows miss every other name and cross each
 * other least. Null when no order keeps every arrow off the names.
 */
function arrange(
  b: TrophicWebBrief,
): { H: number; placed: Map<string, Placed>; arrows: [Pt, Pt][] } | null {
  const rows = rowsOf(b.organisms, b.eaten)!;
  const count = Math.max(...rows.values());
  const { H, ys } = rowLines(count);
  const byRow = ys.map((_, i) => b.organisms.filter((n) => rows.get(n) === i + 1));
  const perms = <T>(xs: T[]): T[][] =>
    xs.length <= 1
      ? [xs]
      : xs.flatMap((x, i) => perms([...xs.slice(0, i), ...xs.slice(i + 1)]).map((p) => [x, ...p]));
  const choices = byRow.map((names) =>
    perms(names).flatMap((order) =>
      SLOTS[names.length].map((xs) => order.map((n, i) => [n, xs[i]] as const)),
    ),
  );
  let best: { score: number; placed: Map<string, Placed>; arrows: [Pt, Pt][] } | null = null;
  const pick = (i: number, chosen: (readonly (readonly [string, number])[])[]) => {
    if (best?.score === 0) return;
    if (i < choices.length) {
      for (const c of choices[i]) pick(i + 1, [...chosen, c]);
      return;
    }
    const placed = new Map<string, Placed>();
    chosen.forEach((row, r) =>
      row.forEach(([name, x]) => {
        const w = {
          text: shown(b, name),
          cls: styleOf(b, name),
          x,
          y: ys[r],
          anchor: "middle",
        } as const;
        placed.set(name, { name, x, y: ys[r], box: boxOf(w) });
      }),
    );
    const arrows = b.eaten.map(([f, e]) => arrowOf(placed.get(f)!, placed.get(e)!));
    for (const [k, seg] of arrows.entries())
      for (const p of placed.values())
        if (p.name !== b.eaten[k][0] && p.name !== b.eaten[k][1] && crossesBox(seg, grow(p.box, 3)))
          return;
    let score = 0;
    for (let a = 0; a < arrows.length; a++)
      for (let c = a + 1; c < arrows.length; c++) if (crossing(arrows[a], arrows[c])) score++;
    if (!best || score < best.score) best = { score, placed, arrows };
  };
  pick(0, []);
  return (
    best && {
      H,
      placed: (best as { placed: Map<string, Placed> }).placed,
      arrows: (best as { arrows: [Pt, Pt][] }).arrows,
    }
  );
}

function layout(b: TrophicWebBrief): { H: number; parts: Part[] } {
  const { H, placed, arrows } = arrange(b)!;
  const parts: Part[] = [...placed.values()].map((p) => ({
    what: `name of the ${b.letters[p.name] ? `organism ${b.letters[p.name]}` : p.name}`,
    el: "text",
    cls: styleOf(b, p.name),
    pts: [[p.x, p.y]],
    anchor: "middle",
    lines: [shown(b, p.name)],
  }));
  b.eaten.forEach(([f, e], i) =>
    parts.push({
      what: `arrow from ${shown(b, f)} to ${shown(b, e)}`,
      el: "line",
      cls: "qf-line",
      pts: arrows[i],
      heads: "end",
    }),
  );
  return { H, parts };
}

export const trophicWeb: FigureKind<TrophicWebBrief> = {
  kind: "trophic-web",
  name: "a food web",
  guide:
    'organisms: 3 to 9 names, plain words of 2 to 12 letters (no digits: "grass", "barn owl"); eaten: [food, eater] pairs, an arrow from each food to what eats it, every organism in at least one, no loops. The website puts each organism on a row, the producers (which eat nothing) at the bottom and each other organism one row above the highest thing it eats, at most 4 rows of at most 3; it refuses a web whose arrows cannot all miss the other names. letters: {} or a letter for one or two organisms the question asks about, written in place of the name ({"vole": "X"}).',
  read(raw, fits) {
    const organisms = raw.organisms;
    if (!Array.isArray(organisms) || organisms.length < 3 || organisms.length > 9)
      return { problem: "needs 3 to 9 organisms" };
    if (organisms.some((o) => typeof o !== "string"))
      return {
        problem: "needs organisms as names only: the website works out each one's row from eaten",
      };
    const names = (organisms as string[]).map((o) => o.trim());
    if (names.some((n) => !NAME.test(n)))
      return { problem: "needs each name in plain letters, 2 to 12 of them, with no digits" };
    if (new Set(names.map((n) => n.toLowerCase())).size !== names.length)
      return { problem: "names an organism twice" };
    const raws = raw.eaten;
    if (!Array.isArray(raws) || raws.length < 2 || raws.length > 12)
      return { problem: "needs 2 to 12 eaten pairs" };
    const eaten: [string, string][] = [];
    for (const pair of raws) {
      if (!Array.isArray(pair) || pair.length !== 2 || pair.some((p) => typeof p !== "string"))
        return { problem: "needs each eaten pair as [food, eater]" };
      const [f, e] = (pair as string[]).map((p) => p.trim());
      if (!names.includes(f) || !names.includes(e))
        return { problem: `has [${f}, ${e}] in eaten, naming an organism not in organisms` };
      if (f === e) return { problem: `has ${f} eating itself` };
      if (eaten.some(([g, h]) => g === f && h === e)) return { problem: `has [${f}, ${e}] twice` };
      eaten.push([f, e]);
    }
    const alone = names.find((n) => !eaten.some((p) => p.includes(n)));
    if (alone) return { problem: `has ${alone} in no eaten pair` };
    const rows = rowsOf(names, eaten);
    if (!rows) return { problem: "has a feeding loop: an organism eats something that eats it" };
    if (Math.max(...rows.values()) > MAX_ROWS)
      return { problem: `needs at most ${MAX_ROWS} rows: a food chain longer than 4 links up` };
    for (let r = 1; r <= MAX_ROWS; r++)
      if ([...rows.values()].filter((v) => v === r).length > PER_ROW)
        return { problem: `puts more than ${PER_ROW} organisms on row ${r}` };
    const letters = (raw.letters ?? {}) as Record<string, unknown>;
    if (!letters || typeof letters !== "object" || Array.isArray(letters))
      return { problem: "needs letters, {} for none" };
    const brief: TrophicWebBrief = { kind: "trophic-web", organisms: names, eaten, letters: {} };
    for (const [n, l] of Object.entries(letters)) {
      if (!names.includes(n))
        return { problem: `has a letter for ${n}, which is not in organisms` };
      if (!isAskedLetter(l) || names.some((m) => m.toLowerCase() === l.toLowerCase()))
        return { problem: "needs one letter for each organism hidden" };
      if (Object.values(brief.letters).includes(l))
        return { problem: "uses the same letter twice" };
      brief.letters[n] = l;
    }
    if (Object.keys(brief.letters).length > 2) return { problem: "hides more than two organisms" };
    if (!arrange(brief))
      return { problem: "cannot be drawn with every arrow clear of the other names" };
    const problems = fits(brief);
    return problems.length ? { problem: problems[0] } : { brief };
  },
  draw(b) {
    const { H, parts } = layout(b);
    const eaters = b.organisms.filter((n) => b.eaten.some(([, e]) => e === n));
    const said = eaters.map(
      (e) =>
        `${shown(b, e)} eats ${and(b.eaten.filter(([, x]) => x === e).map(([f]) => shown(b, f)))}`,
    );
    return {
      svg: drawParts(H, parts),
      alt: `A food web of ${b.organisms.length} organisms, arrows pointing from each food to what eats it: ${said.join("; ")}.`,
    };
  },
  check(b, d, t) {
    const out = partProblems(layout(b).parts, d, t);
    // The names as written, each with its box and its row (bottom row 1).
    const words = t.pieces().map((p) => ({ text: p.text, y: p.y, box: boxOf(p) }));
    const ys = [...new Set(words.map((w) => Math.round(w.y)))].sort((p, q) => q - p);
    const rowOfWord = (w: { y: number }) => ys.indexOf(Math.round(w.y)) + 1;
    const nearest = (p: Pt) =>
      words.map((w) => ({ w, gap: toBox(p, w.box) })).sort((x, y) => x.gap - y.gap)[0];
    // Every arrow read back: the name at its tail eaten by the name at its head, up a row.
    const read: [string, string][] = [];
    for (const a of d.arrows) {
      const [tail, head] = [nearest(a.from), nearest(a.to)];
      if (!tail || !head || tail.gap > 8 || head.gap > 8) {
        out.push(`The arrow from ${t.at(a.from)} to ${t.at(a.to)} does not run between two names`);
        continue;
      }
      if (!(rowOfWord(head.w) > rowOfWord(tail.w)))
        out.push(
          `The arrow from ${tail.w.text} to ${head.w.text} does not run up from a lower row to a higher one`,
        );
      read.push([tail.w.text, head.w.text]);
    }
    const want = b.eaten.map(([f, e]) => `${shown(b, f)} → ${shown(b, e)}`).sort();
    const got = read.map(([f, e]) => `${f} → ${e}`).sort();
    if (want.join("; ") !== got.join("; "))
      out.push(`The arrows drawn read ${got.join(", ")}; the brief's are ${want.join(", ")}`);
    // Each name on the row its arrows put it.
    const again = rowsOf(
      words.map((w) => w.text),
      read,
    );
    if (again)
      for (const w of words)
        if (again.get(w.text) !== rowOfWord(w))
          out.push(
            `${w.text} is drawn on row ${rowOfWord(w)}; the arrows put it on row ${again.get(w.text)}`,
          );
    return out;
  },
  samples: [
    {
      subject: "biology",
      question:
        "The diagram shows a food web in a meadow. The number of foxes falls. Suggest and explain what would happen to the number of voles.",
      brief: {
        kind: "trophic-web",
        organisms: ["grass", "clover", "rabbit", "vole", "fox", "owl"],
        eaten: [
          ["grass", "rabbit"],
          ["grass", "vole"],
          ["clover", "rabbit"],
          ["rabbit", "fox"],
          ["vole", "fox"],
          ["vole", "owl"],
        ],
        letters: {},
      },
    },
    {
      subject: "biology",
      question:
        "The diagram shows part of a woodland food web. Name the organisms that X eats, and state the trophic level of X.",
      brief: {
        kind: "trophic-web",
        organisms: ["oak", "caterpillar", "aphid", "blue tit", "ladybird", "sparrowhawk"],
        eaten: [
          ["oak", "caterpillar"],
          ["oak", "aphid"],
          ["aphid", "ladybird"],
          ["caterpillar", "blue tit"],
          ["aphid", "blue tit"],
          ["blue tit", "sparrowhawk"],
        ],
        letters: { "blue tit": "X" },
      },
    },
    {
      subject: "biology",
      question:
        "The diagram shows a food web in a pond. Give one food chain from the web that has four organisms in it, and name the producer.",
      brief: {
        kind: "trophic-web",
        organisms: ["algae", "pondweed", "water flea", "snail", "stickleback", "heron"],
        eaten: [
          ["algae", "water flea"],
          ["pondweed", "snail"],
          ["algae", "snail"],
          ["water flea", "stickleback"],
          ["stickleback", "heron"],
          ["snail", "heron"],
        ],
        letters: {},
      },
    },
  ],
  random(r) {
    const pick = <T>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)];
    const pool = [
      ["grass", "clover", "oak", "algae", "seaweed", "pondweed"],
      ["rabbit", "vole", "snail", "aphid", "slug", "mouse", "shrimp"],
      ["fox", "owl", "thrush", "frog", "ladybird", "crab", "stoat"],
      ["hawk", "heron", "eagle", "seal"],
    ];
    const rows = 2 + Math.floor(r() * 3);
    const byRow = pool.slice(0, rows).map((names) => {
      const k = 1 + Math.floor(r() * Math.min(3, names.length));
      return [...names].sort(() => r() - 0.5).slice(0, k);
    });
    const eaten: [string, string][] = [];
    // Each eater eats at least one thing on the row just below, so its row is that row plus one.
    for (let i = 1; i < rows; i++)
      for (const e of byRow[i]) {
        eaten.push([pick(byRow[i - 1]), e]);
        if (r() < 0.4) {
          const f = pick(byRow[i - 1 - Math.floor(r() * i)]);
          if (!eaten.some(([g, h]) => g === f && h === e)) eaten.push([f, e]);
        }
      }
    // A producer nothing eats would stand alone: feed it to someone on the row above.
    for (const p of byRow[0]) if (!eaten.some(([f]) => f === p)) eaten.push([p, pick(byRow[1])]);
    const organisms = byRow.flat();
    // Now and then a loop, a name with a digit or a level typed, which read refuses.
    const odd = r();
    if (odd < 0.05 && eaten.length)
      eaten.push([eaten[eaten.length - 1][1], eaten[eaten.length - 1][0]]);
    else if (odd < 0.08) organisms[0] = "grass2";
    const hidden = r() < 0.3 ? { [pick(organisms)]: pick(["X", "Y"]) } : {};
    return { kind: "trophic-web", organisms, eaten, letters: hidden };
  },
};
