/**
 * Two bodies on circular orbits round the Sun or the Earth, not to scale: the
 * inner orbit clearly smaller, each body with its velocity arrow along its
 * orbit (the inner one longer: it moves faster) and the force on it pointing
 * at the centre. Orbits come from a table of real ones; the brief picks two
 * and says which of each one's radius and period are printed beside it and
 * which are asked for, shown as a letter.
 */
import type { Pt } from "../figureCheck";
import type { FigureKind } from "./kind";
import { isAskedLetter, printsExactly } from "./checked";
import { drawParts, partProblems, type Part } from "./parts";

export type Centre = "sun" | "earth";

/** Real orbits: radius and period as an exam paper would print them. */
export const ORBITS: Record<
  Centre,
  Record<string, { r: number; rUnit: "million km" | "km"; T: number; TUnit: "days" | "h" | "min" }>
> = {
  sun: {
    Mercury: { r: 57.9, rUnit: "million km", T: 88, TUnit: "days" },
    Venus: { r: 108.2, rUnit: "million km", T: 225, TUnit: "days" },
    Earth: { r: 149.6, rUnit: "million km", T: 365, TUnit: "days" },
    Mars: { r: 227.9, rUnit: "million km", T: 687, TUnit: "days" },
    Jupiter: { r: 778.5, rUnit: "million km", T: 4333, TUnit: "days" },
  },
  earth: {
    ISS: { r: 6800, rUnit: "km", T: 93, TUnit: "min" },
    "GPS satellite": { r: 26600, rUnit: "km", T: 12, TUnit: "h" },
    geostationary: { r: 42200, rUnit: "km", T: 24, TUnit: "h" },
    Moon: { r: 384000, rUnit: "km", T: 27.3, TUnit: "days" },
  },
};
const CENTRE_NAME: Record<Centre, string> = { sun: "Sun", earth: "Earth" };

type Shown = "value" | string | null;
export type OrbitBody = { name: string; radius: Shown; period: Shown; speed: string | null };
export type OrbitDiagramBrief = {
  kind: "orbit-diagram";
  centre: Centre;
  /** Two bodies from the centre's table, inner first (the website orders them). */
  bodies: [OrbitBody, OrbitBody];
};

const H = 220;
const C: Pt = [110, 110];
/** Not to scale: the inner orbit about half the outer. */
const RADII = [52, 100] as const;
/** Where each body sits on its orbit, in degrees anticlockwise from the right. */
const ANGLE = [50, -40] as const;
/** Velocity arrows: the inner body's longer, as it moves faster. */
const SPEED = [44, 28] as const;
const PULL = 20;
const COLUMN = 226;

/** A number as printed: 384 000, 6800, 57.9. */
const grouped = (v: number) => {
  const [whole, part] = String(v).split(".");
  return `${whole.length > 4 ? whole.replace(/\B(?=(\d{3})+$)/g, " ") : whole}${part ? `.${part}` : ""}`;
};
const radiusText = (c: Centre, b: OrbitBody) => {
  const o = ORBITS[c][b.name];
  return b.radius === "value" ? `${grouped(o.r)} ${o.rUnit}` : b.radius!;
};
const periodText = (c: Centre, b: OrbitBody) => {
  const o = ORBITS[c][b.name];
  return b.period === "value" ? `${grouped(o.T)} ${o.TUnit}` : b.period!;
};

/** A body's place on its orbit, and the outward and forward (anticlockwise on the card) directions there. */
function placeOf(i: 0 | 1) {
  const a = (ANGLE[i] * Math.PI) / 180;
  const out: Pt = [Math.cos(a), -Math.sin(a)];
  const along: Pt = [-Math.sin(a), -Math.cos(a)];
  return { at: [C[0] + RADII[i] * out[0], C[1] + RADII[i] * out[1]] as Pt, out, along };
}
const step = (p: Pt, d: Pt, by: number): Pt => [p[0] + d[0] * by, p[1] + d[1] * by];

function layout(b: OrbitDiagramBrief): Part[] {
  const parts: Part[] = [
    { what: `${CENTRE_NAME[b.centre]}`, el: "circle", cls: "qf-box", pts: [C], r: 12 },
    {
      what: "centre's name",
      el: "text",
      cls: "qf-text",
      pts: [[C[0], C[1] + 30]],
      anchor: "middle",
      lines: [CENTRE_NAME[b.centre]],
    },
  ];
  b.bodies.forEach((body, k) => {
    const i = k as 0 | 1;
    const { at, out, along } = placeOf(i);
    const v0 = step(at, along, 5);
    const v1 = step(at, along, 5 + SPEED[i]);
    parts.push(
      { what: `${body.name}'s orbit`, el: "circle", cls: "qf-line", pts: [C], r: RADII[i] },
      { what: `${body.name}`, el: "circle", cls: "qf-dot", pts: [at], r: 4.5 },
      {
        what: `${body.name}'s velocity arrow`,
        el: "line",
        cls: "qf-line",
        pts: [v0, v1],
        heads: "end",
      },
      {
        what: `force on ${body.name}`,
        el: "line",
        cls: "qf-line",
        pts: [step(at, out, -5), step(at, out, -5 - PULL)],
        heads: "end",
      },
    );
    if (body.speed) {
      const tip = step(step(at, along, 5 + SPEED[i] / 2), out, 18);
      parts.push({
        what: `${body.name}'s speed`,
        el: "text",
        cls: "qf-strong",
        pts: [[tip[0], tip[1] + 5]],
        anchor: "middle",
        lines: [body.speed],
      });
    }
    // Its name, then what is given or asked, in the column beside it.
    const lines: [string, "qf-text" | "qf-strong"][] = [[body.name, "qf-text"]];
    if (body.radius)
      lines.push([radiusText(b.centre, body), body.radius === "value" ? "qf-text" : "qf-strong"]);
    if (body.period)
      lines.push([periodText(b.centre, body), body.period === "value" ? "qf-text" : "qf-strong"]);
    lines.forEach(([text, cls], j) =>
      parts.push({
        what: j
          ? `${body.name}'s ${j === 1 && body.radius ? "radius" : "period"}`
          : `${body.name}'s name`,
        el: "text",
        cls,
        pts: [[COLUMN, at[1] + 5 + 20 * (j - (lines.length - 1) / 2)]],
        anchor: "start",
        lines: [text],
      }),
    );
  });
  return parts;
}

type Drawing = Parameters<FigureKind["check"]>[1];
type Tools = Parameters<FigureKind["check"]>[2];

/**
 * The orbits read back off the drawing: each body's circle and arrows, and
 * the body with the smaller real orbit on the smaller circle with the longer
 * velocity arrow, each velocity at right angles to its radius and each force
 * pointing at the centre.
 */
function measured(b: OrbitDiagramBrief, d: Drawing, t: Tools): string[] {
  const out: string[] = [];
  const centre = d.shapes.find((s) => s.name === "circle" && s.cls === "qf-box");
  if (!centre) return ["The diagram has no central body"];
  const c = centre.at;
  const orbits = d.shapes
    .filter(
      (s) =>
        s.name === "circle" &&
        s.cls === "qf-line" &&
        t.near(s.at[0], c[0]) &&
        t.near(s.at[1], c[1]),
    )
    .map((s) => s.r);
  if (orbits.length !== 2)
    return [`The diagram has ${orbits.length} orbits round its centre; it needs 2`];
  const dots = d.shapes.filter((s) => s.name === "circle" && s.cls === "qf-dot").map((s) => s.at);
  const pieces = t.pieces();
  const read = b.bodies.map((body) => {
    const name = pieces.find((p) => p.text === body.name);
    if (!name) return null;
    const mid = (name.box.y0 + name.box.y1) / 2;
    const dot = [...dots].sort((p, q) => Math.abs(p[1] - mid) - Math.abs(q[1] - mid))[0];
    if (!dot) return null;
    const r = Math.hypot(dot[0] - c[0], dot[1] - c[1]);
    const outward: Pt = [(dot[0] - c[0]) / r, (dot[1] - c[1]) / r];
    const arrows = d.arrows
      .filter((a) => a.end && Math.hypot(a.from[0] - dot[0], a.from[1] - dot[1]) < 7)
      .map((a) => {
        const len = Math.hypot(a.to[0] - a.from[0], a.to[1] - a.from[1]);
        const dir: Pt = [(a.to[0] - a.from[0]) / len, (a.to[1] - a.from[1]) / len];
        return {
          len,
          cos: dir[0] * outward[0] + dir[1] * outward[1],
          turn: outward[0] * dir[1] - outward[1] * dir[0],
        };
      });
    return {
      body,
      r,
      velocity: arrows.find((a) => Math.abs(a.cos) < 0.03),
      force: arrows.find((a) => a.cos < -0.999),
      arrows,
    };
  });
  read.forEach((m, i) => {
    const name = b.bodies[i].name;
    if (!m) return out.push(`${name} has no body beside its name`);
    if (!orbits.some((r) => Math.abs(r - m.r) <= 1)) out.push(`${name} is not on an orbit`);
    if (!m.velocity) out.push(`${name}'s velocity arrow is not at right angles to its radius`);
    if (!m.force) out.push(`The force on ${name} does not point at the centre`);
    if (m.arrows.length !== 2)
      out.push(`${name} has ${m.arrows.length} arrows; it needs a velocity and a force`);
  });
  const [p, q] = read;
  if (!p || !q || !p.velocity || !q.velocity) return out;
  const real = (body: OrbitBody) => ORBITS[b.centre][body.name].r;
  const [inner, outer] = real(p.body) < real(q.body) ? [p, q] : [q, p];
  if (!(inner.r < outer.r - 20))
    out.push(
      `${inner.body.name}'s orbit is smaller than ${outer.body.name}'s, so its circle must be clearly smaller`,
    );
  if (!(inner.velocity!.len > outer.velocity!.len + 5))
    out.push(
      `${inner.body.name} moves faster than ${outer.body.name}, so its velocity arrow must be longer`,
    );
  if (Math.sign(inner.velocity!.turn) !== Math.sign(outer.velocity!.turn))
    out.push("Both bodies must go round the same way");
  return out;
}

export const orbitDiagram: FigureKind<OrbitDiagramBrief> = {
  kind: "orbit-diagram",
  name: "two circular orbits",
  guide:
    'two circular orbits, not to scale: the inner one drawn smaller, each body with a velocity arrow along its orbit (the inner one longer) and the force on it pointing to the centre. centre: "sun" or "earth"; bodies: two {name: round the sun "Mercury", "Venus", "Earth", "Mars" or "Jupiter"; round the earth "ISS", "GPS satellite", "geostationary" or "Moon"; radius and period: "value" to print the real one beside it (the website writes e.g. "227.9 million km", "687 days"), a letter for one the question asks for ("r", "T₂"), or null to leave it off; speed: null, or a letter written at its velocity arrow ("v")}. Every letter different.',
  read(raw, fits) {
    if (raw.centre !== "sun" && raw.centre !== "earth")
      return { problem: 'needs centre: "sun" or "earth"' };
    const centre = raw.centre;
    const bodies = raw.bodies as Record<string, unknown>[];
    if (!Array.isArray(bodies) || bodies.length !== 2) return { problem: "needs two bodies" };
    const names = Object.keys(ORBITS[centre]);
    const letters = new Set<string>();
    const read: OrbitBody[] = [];
    for (const body of bodies) {
      const name = typeof body?.name === "string" ? body.name.trim() : "";
      if (!ORBITS[centre][name])
        return { problem: `has a body not round the ${centre}: use ${names.join(", ")}` };
      const shown = (v: unknown, valueOk: boolean): Shown | undefined => {
        if (v === null || v === undefined) return null;
        if (valueOk && v === "value") return "value";
        if (isAskedLetter(v) && !letters.has(v)) {
          letters.add(v);
          return v;
        }
        return undefined;
      };
      const radius = shown(body.radius, true);
      const period = shown(body.period, true);
      const speed = shown(body.speed, false);
      if (radius === undefined || period === undefined || speed === undefined)
        return {
          problem:
            'needs radius and period "value", a letter or null, and speed a letter or null; every letter different',
        };
      const o = ORBITS[centre][name];
      if (!printsExactly(o.r) || !printsExactly(o.T))
        return { problem: `${name}'s values do not print exactly` };
      read.push({ name, radius, period, speed });
    }
    if (read[0].name === read[1].name) return { problem: "needs two different bodies" };
    read.sort((p, q) => ORBITS[centre][p.name].r - ORBITS[centre][q.name].r);
    const brief: OrbitDiagramBrief = { kind: "orbit-diagram", centre, bodies: [read[0], read[1]] };
    const problems = fits(brief);
    if (problems.length) return { problem: problems[0] };
    return { brief };
  },
  draw(b) {
    const said = (body: OrbitBody) => {
      const bits = [
        body.radius && `orbit radius ${radiusText(b.centre, body)}`,
        body.period && `period ${periodText(b.centre, body)}`,
        body.speed && `speed ${body.speed}`,
      ].filter(Boolean);
      return bits.length ? ` (${bits.join(", ")})` : "";
    };
    const [inner, outer] = b.bodies;
    return {
      svg: drawParts(H, layout(b)),
      alt: `Two circular orbits round the ${CENTRE_NAME[b.centre]}, not to scale: ${inner.name}${said(inner)} on the inner orbit and ${outer.name}${said(outer)} on the outer. Each body has a velocity arrow along its orbit and a force arrow pointing to the ${CENTRE_NAME[b.centre]}.`,
    };
  },
  check(b, d, t) {
    const out: string[] = [];
    if (d.H !== H) out.push(`The canvas is ${d.H} high; the diagram is ${H}`);
    out.push(...measured(b, d, t));
    out.push(...partProblems(layout(b), d, t));
    return out;
  },
  samples: [
    {
      subject: "physics",
      question:
        "The diagram shows the orbits of the Earth and Mars around the Sun. Use Kepler's third law to calculate the orbital period T of Mars, in days.",
      brief: {
        kind: "orbit-diagram",
        centre: "sun",
        bodies: [
          { name: "Earth", radius: "value", period: "value", speed: null },
          { name: "Mars", radius: "value", period: "T", speed: null },
        ],
      },
    },
    {
      subject: "physics",
      question:
        "The diagram shows the International Space Station and a geostationary satellite orbiting the Earth. Calculate the orbital speed v of the geostationary satellite, and explain why the ISS travels faster.",
      brief: {
        kind: "orbit-diagram",
        centre: "earth",
        bodies: [
          { name: "ISS", radius: "value", period: "value", speed: null },
          { name: "geostationary", radius: "value", period: "value", speed: "v" },
        ],
      },
    },
    {
      subject: "physics",
      question:
        "A GPS satellite and the Moon orbit the Earth, as shown. Calculate the radius r of the Moon's orbit.",
      brief: {
        kind: "orbit-diagram",
        centre: "earth",
        bodies: [
          { name: "GPS satellite", radius: "value", period: "value", speed: null },
          { name: "Moon", radius: "r", period: "value", speed: null },
        ],
      },
    },
  ],
  random(r) {
    const centre: Centre = r() < 0.5 ? "sun" : "earth";
    const names = Object.keys(ORBITS[centre]);
    const first = names[Math.floor(r() * names.length)];
    const rest = names.filter((n) => n !== first);
    const second = r() < 0.05 ? first : rest[Math.floor(r() * rest.length)];
    const shown = (letter: string, value: boolean) => {
      const x = r();
      return x < 0.5 && value ? "value" : x < 0.75 ? letter : null;
    };
    return {
      kind: "orbit-diagram",
      centre,
      bodies: [first, second].map((name, i) => ({
        name,
        radius: shown(`r${"₁₂"[i]}`, true),
        period: shown(`T${"₁₂"[i]}`, true),
        speed: r() < 0.3 ? `v${"₁₂"[i]}` : null,
      })),
    };
  },
};
