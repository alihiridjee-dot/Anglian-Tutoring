/**
 * A deterministic food web / trophic network drawn by code: organisms sit on
 * horizontal trophic levels from level 1 (producers at the bottom) up to level
 * 3 or 4 (apex predators at the top), with arrows strictly running upward from
 * food to eater. Unblocks food webs for revision notes without an LLM layout.
 */
import { ARROW_DEFS, TEXT_SIZE, textWidth } from "../figure";
import type { Pt } from "../figureCheck";
import { svgOf } from "../figureSvg";
import type { FigureKind } from "./kind";
import { heldToLayout, markSvg, wordSvg, type Mark, type Word } from "./marks";

export type TrophicOrganism = {
  name: string;
  level: 1 | 2 | 3 | 4;
};

export type TrophicWebBrief = {
  kind: "trophic-web";
  organisms: TrophicOrganism[];
  /** [food, eater] pairs using exact organism names; eater.level > food.level. */
  eaten: [string, string][];
};

const SMALL = TEXT_SIZE["qf-small"]!;
const BOX_H = 26;
const PAD_X = 10;

function layout(b: TrophicWebBrief): { height: number; marks: Mark[]; words: Word[] } {
  const levels = [...new Set(b.organisms.map((o) => o.level))].sort((a, c) => a - c);
  const height = levels.length <= 3 ? 240 : 300;
  const topY = 30;
  const botY = height - 30;
  const yOf = (lv: number) => {
    const idx = levels.indexOf(lv as 1 | 2 | 3 | 4);
    return levels.length === 1 ? height / 2 : botY - (idx / (levels.length - 1)) * (botY - topY);
  };

  const pos = new Map<string, { x: number; y: number; w: number }>();
  const marks: Mark[] = [];
  const words: Word[] = [];

  for (const lv of levels) {
    const row = b.organisms.filter((o) => o.level === lv);
    const y = yOf(lv);
    const widths = row.map((o) => Math.max(46, textWidth(o.name, SMALL) + PAD_X * 2));
    const slot = 336 / row.length;
    row.forEach((o, i) => {
      const x = 12 + slot * (i + 0.5);
      const w = widths[i];
      pos.set(o.name, { x, y, w });
      // Draw box as a closed 4-corner polygon with class qf-box so marks.ts checks it cleanly
      const x0 = x - w / 2;
      const x1 = x + w / 2;
      const y0 = y - BOX_H / 2;
      const y1 = y + BOX_H / 2;
      marks.push({
        name: `box for ${o.name}`,
        tag: "polygon",
        cls: "qf-box",
        pts: [
          [x0, y0],
          [x1, y0],
          [x1, y1],
          [x0, y1],
        ],
      });
      words.push({
        text: o.name,
        cls: "qf-small",
        x,
        y: y + 5,
        anchor: "middle",
        name: `organism ${o.name}`,
      });
    });
  }

  for (const [food, eater] of b.eaten) {
    const a = pos.get(food)!;
    const c = pos.get(eater)!;
    const dx = c.x - a.x;
    const dy = c.y - a.y;
    const len = Math.hypot(dx, dy);
    const ux = dx / len;
    const uy = dy / len;
    // Start just outside top edge of food box, end just outside bottom edge of eater box
    const start: Pt = [a.x + ux * 16, a.y - BOX_H / 2 - 2];
    const end: Pt = [c.x - ux * 16, c.y + BOX_H / 2 + 4];
    marks.push({
      name: `energy arrow ${food} to ${eater}`,
      tag: "line",
      cls: "qf-line",
      pts: [start, end],
      head: "end",
    });
  }

  return { height, marks, words };
}

const isName = (v: unknown): v is string =>
  typeof v === "string" && v.trim().length > 0 && [...v.trim()].length <= 12;

export const trophicWeb: FigureKind<TrophicWebBrief> = {
  kind: "trophic-web",
  name: "a trophic food web",
  guide:
    "organisms: 3 to 9 {name (<=12 chars), level: 1|2|3|4}, at most 3 per level; eaten: [food, eater] pairs where every eater is on a strictly higher trophic level than its food. Code lays out every level cleanly.",
  read(b, fits) {
    const rawO = b.organisms as { name?: unknown; level?: unknown }[] | null;
    const rawE = b.eaten as [unknown, unknown][] | null;
    if (!Array.isArray(rawO) || rawO.length < 3 || rawO.length > 9)
      return { problem: "needs 3 to 9 organisms" };
    const organisms: TrophicOrganism[] = [];
    const byName = new Map<string, number>();
    const perLevel = new Map<number, number>();
    for (const o of rawO) {
      if (
        !o ||
        !isName(o.name) ||
        (o.level !== 1 && o.level !== 2 && o.level !== 3 && o.level !== 4)
      )
        return { problem: "each organism needs a name (<=12 chars) and level 1–4" };
      const name = o.name.trim();
      if (byName.has(name)) return { problem: `organism "${name}" is listed twice` };
      const count = (perLevel.get(o.level) ?? 0) + 1;
      if (count > 3) return { problem: `level ${o.level} has more than 3 organisms` };
      perLevel.set(o.level, count);
      byName.set(name, o.level);
      organisms.push({ name, level: o.level });
    }
    if (perLevel.size < 2) return { problem: "needs at least 2 trophic levels" };
    if (!Array.isArray(rawE) || rawE.length < 2 || rawE.length > 10)
      return { problem: "needs 2 to 10 feeding arrows" };
    const eaten: [string, string][] = [];
    const seen = new Set<string>();
    for (const pair of rawE) {
      if (!Array.isArray(pair) || pair.length !== 2 || !isName(pair[0]) || !isName(pair[1]))
        return { problem: "every feeding link must be [food, eater]" };
      const [f, e] = [pair[0].trim(), pair[1].trim()];
      const lf = byName.get(f);
      const le = byName.get(e);
      if (lf === undefined || le === undefined)
        return { problem: `feeding link [${f}, ${e}] names an unknown organism` };
      if (le <= lf)
        return { problem: `eater "${e}" must sit on a higher trophic level than "${f}"` };
      const key = `${f}->${e}`;
      if (seen.has(key)) return { problem: `duplicate feeding link ${f} → ${e}` };
      seen.add(key);
      eaten.push([f, e]);
    }
    const brief: TrophicWebBrief = { kind: "trophic-web", organisms, eaten };
    const problems = fits(brief);
    if (problems.length) return { problem: problems[0] };
    return { brief };
  },
  draw(b) {
    const { height, marks, words } = layout(b);
    const body = [ARROW_DEFS, ...marks.map(markSvg), ...words.map(wordSvg)];
    const links = b.eaten.map(([f, e]) => `${f} → ${e}`).join(", ");
    return {
      svg: svgOf(height, body),
      alt: `A food web showing energy flow arrows: ${links}.`,
    };
  },
  check(b, d, t) {
    const { marks, words } = layout(b);
    return heldToLayout(marks, words, d, t, "food web");
  },
  samples: [
    {
      subject: "biology",
      question:
        "The food web shows feeding relationships in a meadow ecosystem. Predict what would happen to the vole population if the foxes decreased.",
      brief: {
        kind: "trophic-web",
        organisms: [
          { name: "grass", level: 1 },
          { name: "clover", level: 1 },
          { name: "rabbit", level: 2 },
          { name: "vole", level: 2 },
          { name: "fox", level: 3 },
          { name: "owl", level: 3 },
        ],
        eaten: [
          ["grass", "rabbit"],
          ["grass", "vole"],
          ["clover", "rabbit"],
          ["rabbit", "fox"],
          ["vole", "fox"],
          ["vole", "owl"],
        ],
      },
    },
  ],
  random(r) {
    const l1 = r() < 0.5 ? ["grass", "algae"] : ["oak", "clover"];
    const l2 = r() < 0.5 ? ["rabbit", "vole"] : ["snail", "beetle"];
    const l3 = r() < 0.5 ? ["fox", "owl"] : ["hawk"];
    const organisms: TrophicOrganism[] = [
      ...l1.map((name) => ({ name, level: 1 as const })),
      ...l2.map((name) => ({ name, level: 2 as const })),
      ...l3.map((name) => ({ name, level: 3 as const })),
    ];
    const eaten: [string, string][] = [
      [l1[0], l2[0]],
      [l1[1], l2[1]],
      ...(r() < 0.6 ? [[l1[0], l2[1]] as [string, string]] : []),
      [l2[0], l3[0]],
      [l2[1], l3[l3.length - 1]],
    ];
    return { kind: "trophic-web", organisms, eaten };
  },
};
