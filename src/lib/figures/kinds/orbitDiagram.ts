/**
 * Circular orbital mechanics diagram enforcing Kepler's 3rd Law (T^2 proportional
 * to r^3) and exact orbital speed v = sqrt(GM / r) with perpendicular velocity
 * tangent and radial centripetal gravitational force vectors.
 */
import { ARROW_DEFS } from "../figure";
import { label, svgOf } from "../figureSvg";
import type { FigureKind } from "./kind";
import { heldToLayout, markSvg, wordSvg, type Mark, type Word } from "./marks";

export type CentralBodyKey = "earth" | "sun" | "jupiter";

export type OrbitEntry = {
  name: string;
  /** Orbital radius from centre of central body, in km. */
  radiusKm: number;
};

export type OrbitDiagramBrief = {
  kind: "orbit-diagram";
  central: CentralBodyKey;
  orbits: OrbitEntry[];
};

/** Standard gravitational parameter GM (m^3 s^-2) and body radius (km). */
export const CENTRAL_BODIES: Record<
  CentralBodyKey,
  { label: string; gm: number; bodyRadiusKm: number; periodUnit: "h" | "d" }
> = {
  earth: { label: "Earth", gm: 3.986e14, bodyRadiusKm: 6371, periodUnit: "h" },
  sun: { label: "Sun", gm: 1.327e20, bodyRadiusKm: 696340, periodUnit: "d" },
  jupiter: { label: "Jupiter", gm: 1.267e17, bodyRadiusKm: 69911, periodUnit: "h" },
};

/** Exact circular orbit kinematics: v = sqrt(GM / r) and T = 2*pi*sqrt(r^3 / GM). */
export function solveOrbit(central: CentralBodyKey, radiusKm: number) {
  const body = CENTRAL_BODIES[central];
  const rM = radiusKm * 1000;
  const vMs = Math.sqrt(body.gm / rM);
  const vKmS = vMs / 1000;
  const periodSec = 2 * Math.PI * Math.sqrt((rM * rM * rM) / body.gm);
  const periodDisplay = body.periodUnit === "d" ? periodSec / 86400 : periodSec / 3600;
  const keplerRatio = (periodSec * periodSec) / (rM * rM * rM);
  return {
    vMs,
    vKmS,
    periodSec,
    periodDisplay,
    periodUnit: body.periodUnit,
    keplerRatio,
  };
}

const H = 240;
const CX = 108;
const CY = 114;

function fmtPeriod(val: number, unit: "h" | "d"): string {
  if (val >= 100) return `${Math.round(val)} ${unit}`;
  return `${label(Number(val.toFixed(1)))} ${unit}`;
}

function layout(b: OrbitDiagramBrief): { marks: Mark[]; words: Word[] } {
  const marks: Mark[] = [];
  const words: Word[] = [];
  const body = CENTRAL_BODIES[b.central];

  // Central body circle
  marks.push({
    name: `${body.label} body`,
    tag: "circle",
    cls: "qf-box",
    pts: [[CX, CY]],
    r: 13,
  });
  words.push({
    text: body.label,
    cls: "qf-small",
    x: CX,
    y: CY + 29,
    anchor: "middle",
  });

  // Draw 1 or 2 concentric circular orbit rings (inner r=50, outer r=84)
  const radii = b.orbits.length === 1 ? [66] : [50, 84];

  b.orbits.forEach((orb, idx) => {
    const r = radii[idx];
    const sol = solveOrbit(b.central, orb.radiusKm);
    marks.push({
      name: `${orb.name} orbit ring`,
      tag: "circle",
      cls: "qf-thin",
      pts: [[CX, CY]],
      r,
    });

    if (idx === 0) {
      // Top satellite: velocity tangent right, centripetal gravity downward
      const sy = CY - r;
      marks.push({ name: `${orb.name} dot`, tag: "circle", cls: "qf-dot", pts: [[CX, sy]], r: 4 });
      marks.push({
        name: `${orb.name} velocity vector`,
        tag: "line",
        cls: "qf-data",
        pts: [
          [CX, sy],
          [CX + 38, sy],
        ],
        head: "end",
      });
      marks.push({
        name: `${orb.name} gravity vector`,
        tag: "line",
        cls: "qf-data2",
        pts: [
          [CX, sy + 4],
          [CX, sy + 28],
        ],
        head: "end",
      });
      words.push({ text: "v", cls: "qf-strong", x: CX + 44, y: sy + 4, anchor: "start" });
      words.push({ text: "Fg", cls: "qf-small", x: CX - 10, y: sy + 20, anchor: "end" });
    } else {
      // Bottom satellite: velocity tangent left, centripetal gravity upward (stays clear of inner ring)
      const sy = CY + r;
      marks.push({ name: `${orb.name} dot`, tag: "circle", cls: "qf-dot", pts: [[CX, sy]], r: 4 });
      marks.push({
        name: `${orb.name} velocity vector`,
        tag: "line",
        cls: "qf-data",
        pts: [
          [CX, sy],
          [CX - 38, sy],
        ],
        head: "end",
      });
      marks.push({
        name: `${orb.name} gravity vector`,
        tag: "line",
        cls: "qf-data2",
        pts: [
          [CX, sy - 4],
          [CX, sy - 24],
        ],
        head: "end",
      });
      words.push({ text: "v₂", cls: "qf-strong", x: CX - 44, y: sy + 4, anchor: "end" });
    }

    // Clean right-column numerical readout (x = 206..354, totally clear of orbits)
    const yBase = b.orbits.length === 1 ? 82 : idx === 0 ? 44 : 132;
    words.push({ text: orb.name, cls: "qf-strong", x: 208, y: yBase, anchor: "start" });
    words.push({
      text: `v = ${label(Number(sol.vKmS.toFixed(2)))} km/s`,
      cls: "qf-small",
      x: 208,
      y: yBase + 20,
      anchor: "start",
    });
    words.push({
      text: `T = ${fmtPeriod(sol.periodDisplay, sol.periodUnit)}`,
      cls: "qf-small",
      x: 208,
      y: yBase + 40,
      anchor: "start",
    });
  });

  words.push({
    text: "Kepler: T² ∝ r³",
    cls: "qf-small",
    x: 280,
    y: 214,
    anchor: "middle",
  });

  return { marks, words };
}

export const orbitDiagram: FigureKind<OrbitDiagramBrief> = {
  kind: "orbit-diagram",
  name: "an orbital mechanics diagram",
  guide: `  orbit-diagram:
    {"kind":"orbit-diagram","central":"earth","orbits":[{"name":"LEO (ISS)","radiusKm":6771},{"name":"Geostationary","radiusKm":42164}]}
    Circular orbit diagram around "earth", "sun" or "jupiter" with 1–2 satellites (strictly increasing radiusKm > body radius). Code computes v = sqrt(GM/r) and T verifying Kepler's 3rd Law.`,
  read(raw) {
    const b = raw as Partial<OrbitDiagramBrief>;
    if (b.central !== "earth" && b.central !== "sun" && b.central !== "jupiter")
      return { problem: "central must be earth, sun or jupiter" };
    if (!Array.isArray(b.orbits) || b.orbits.length < 1 || b.orbits.length > 2)
      return { problem: "orbits must contain 1 or 2 entries" };
    const body = CENTRAL_BODIES[b.central];
    const clean: OrbitEntry[] = [];
    for (let i = 0; i < b.orbits.length; i++) {
      const o = b.orbits[i];
      if (!o || typeof o.name !== "string" || !o.name.trim() || o.name.trim().length > 18)
        return { problem: "each orbit needs a name (1–18 chars)" };
      if (typeof o.radiusKm !== "number" || !(o.radiusKm > body.bodyRadiusKm * 1.02))
        return { problem: `orbit ${o.name} radiusKm must exceed ${body.label} radius` };
      if (i > 0 && !(o.radiusKm > clean[i - 1].radiusKm * 1.15))
        return { problem: "outer orbit radiusKm must exceed inner orbit radiusKm" };
      clean.push({ name: o.name.trim(), radiusKm: o.radiusKm });
    }
    return { brief: { kind: "orbit-diagram", central: b.central, orbits: clean } };
  },
  draw(b) {
    const { marks, words } = layout(b);
    const body = CENTRAL_BODIES[b.central];
    const desc = b.orbits
      .map((o) => {
        const s = solveOrbit(b.central, o.radiusKm);
        return `${o.name} at r = ${o.radiusKm} km (v = ${s.vKmS.toFixed(2)} km/s, T = ${fmtPeriod(s.periodDisplay, s.periodUnit)})`;
      })
      .join(" and ");
    return {
      svg: svgOf(H, [ARROW_DEFS, ...marks.map(markSvg), ...words.map(wordSvg)]),
      alt: `Circular orbit diagram around ${body.label} showing perpendicular velocity and centripetal gravity vectors for ${desc}.`,
    };
  },
  check(b, d, t) {
    const { marks, words } = layout(b);
    const errs = heldToLayout(marks, words, d, t, "orbital mechanics diagram");
    if (b.orbits.length === 2) {
      const s1 = solveOrbit(b.central, b.orbits[0].radiusKm);
      const s2 = solveOrbit(b.central, b.orbits[1].radiusKm);
      if (Math.abs(s1.keplerRatio - s2.keplerRatio) / s1.keplerRatio > 1e-6)
        errs.push("Kepler ratio T²/r³ must be invariant across orbits");
      if (!(s1.vKmS > s2.vKmS)) errs.push("Inner orbit must travel faster than outer orbit");
    }
    return errs;
  },
  samples: [
    {
      subject: "physics",
      question:
        "Compare the orbital speed and time period of the ISS in low Earth orbit with a geostationary satellite. Use Kepler's third law to explain why the outer satellite takes longer.",
      brief: {
        kind: "orbit-diagram",
        central: "earth",
        orbits: [
          { name: "ISS (LEO)", radiusKm: 6771 },
          { name: "Geostationary", radiusKm: 42164 },
        ],
      },
    },
    {
      subject: "physics",
      question:
        "Earth orbits the Sun at 1.496 × 10⁸ km and Mars at 2.279 × 10⁸ km. Explain why Mars has a lower orbital speed and a longer year.",
      brief: {
        kind: "orbit-diagram",
        central: "sun",
        orbits: [
          { name: "Earth", radiusKm: 149_600_000 },
          { name: "Mars", radiusKm: 227_900_000 },
        ],
      },
    },
  ],
  random(rng) {
    const presets: OrbitDiagramBrief[] = [
      {
        kind: "orbit-diagram",
        central: "earth",
        orbits: [
          { name: "ISS (LEO)", radiusKm: 6771 },
          { name: "Geostationary", radiusKm: 42164 },
        ],
      },
      {
        kind: "orbit-diagram",
        central: "sun",
        orbits: [
          { name: "Earth", radiusKm: 149_600_000 },
          { name: "Mars", radiusKm: 227_900_000 },
        ],
      },
      {
        kind: "orbit-diagram",
        central: "jupiter",
        orbits: [
          { name: "Io", radiusKm: 421_700 },
          { name: "Europa", radiusKm: 671_034 },
        ],
      },
    ];
    return presets[Math.floor(rng() * presets.length)];
  },
};
