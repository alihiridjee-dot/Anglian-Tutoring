import { describe, expect, test } from "bun:test";
import { readBrief } from "../figureBrief";
import { checkFigure } from "../figureCheck";
import { drawWithCode } from "../figureDraw";
import { ORBITS, orbitDiagram } from "./orbitDiagram";

const problem = (value: unknown) => {
  const read = readBrief(value);
  return "problem" in read ? read.problem : null;
};
const body = (name: string, more: Record<string, unknown> = {}) => ({
  name,
  radius: "value",
  period: "value",
  speed: null,
  ...more,
});
const drawn = (centre: string, bodies: unknown[]) => {
  const read = readBrief({ kind: "orbit-diagram", centre, bodies });
  if ("problem" in read) throw new Error(read.problem);
  return { brief: read.brief, ...drawWithCode(read.brief)! };
};
const problemsOf = (svg: string, brief: Parameters<typeof checkFigure>[1]) =>
  checkFigure(svg, brief).problems.join("\n");

describe("orbits come from the table, in their real order", () => {
  test("the table's radii and periods keep to Kepler's third law round each centre", () => {
    const toDays = { days: 1, h: 1 / 24, min: 1 / 1440 };
    for (const orbits of Object.values(ORBITS)) {
      const k = Object.values(orbits).map((o) => (o.T * toDays[o.TUnit]) ** 2 / o.r ** 3);
      for (const v of k) expect(Math.abs(v / k[0] - 1)).toBeLessThan(0.02);
    }
  });

  test("the audit's wrong orbits cannot be written", () => {
    // "Geostationary" at 7000 km, or 1e11 km: the brief no longer carries a radius.
    expect(
      problem({
        kind: "orbit-diagram",
        central: "earth",
        orbits: [{ name: "Geostationary", radiusKm: 7000 }],
      }),
    ).toBe('needs centre: "sun" or "earth"');
    expect(
      problem({
        kind: "orbit-diagram",
        centre: "earth",
        bodies: [body("Geostationary"), body("ISS")],
      }),
    ).toContain("has a body not round the earth");
    expect(
      problem({ kind: "orbit-diagram", centre: "sun", bodies: [body("Moon"), body("Earth")] }),
    ).toContain("has a body not round the sun");
  });

  test("Mars given first is still drawn outside the Earth", () => {
    const f = drawn("sun", [body("Mars"), body("Earth")]);
    const { bodies } = f.brief as unknown as { bodies: { name: string }[] };
    expect(bodies.map((b) => b.name)).toEqual(["Earth", "Mars"]);
    expect(f.alt).toContain(
      "Earth (orbit radius 149.6 million km, period 365 days) on the inner orbit",
    );
    expect(checkFigure(f.svg, f.brief).problems).toEqual([]);
  });

  test("read refuses whatever its drawing would fail", () => {
    const sample = orbitDiagram.samples[0].brief as Record<string, unknown>;
    expect(orbitDiagram.read(sample, () => ["the checker's problem"])).toEqual({
      problem: "the checker's problem",
    });
  });
});

describe("the check measures the orbits and arrows back", () => {
  const f = drawn("sun", [body("Earth"), body("Mars", { period: "T" })]);

  test("the sample passes, and no Kepler caption is drawn", () => {
    expect(checkFigure(f.svg, f.brief).problems).toEqual([]);
    expect(f.svg).not.toContain("Kepler");
  });

  test("names swapped puts the larger real orbit on the smaller circle", () => {
    const swapped = f.svg
      .replace(">Earth<", ">@<")
      .replace(">Mars<", ">Earth<")
      .replace(">@<", ">Mars<");
    const problems = problemsOf(swapped, f.brief);
    expect(problems).toContain(
      "Earth's orbit is smaller than Mars's, so its circle must be clearly smaller",
    );
    expect(problems).toContain(
      "Earth moves faster than Mars, so its velocity arrow must be longer",
    );
  });

  test("a velocity arrow turned off the tangent is caught", () => {
    const m = f.svg.match(
      /<line class="qf-line" x1="([^"]+)" y1="([^"]+)" x2="([^"]+)" y2="([^"]+)" marker-end/,
    )!;
    const turned = f.svg.replace(
      m[0],
      `<line class="qf-line" x1="${m[1]}" y1="${m[2]}" x2="${Number(m[3]) + 12}" y2="${m[4]}" marker-end`,
    );
    expect(problemsOf(turned, f.brief)).toContain(
      "Earth's velocity arrow is not at right angles to its radius",
    );
  });

  test("a force arrow pointing away from the centre is caught", () => {
    const force = [
      ...f.svg.matchAll(
        /<line class="qf-line" x1="([^"]+)" y1="([^"]+)" x2="([^"]+)" y2="([^"]+)" marker-end/g,
      ),
    ][1];
    const [x1, y1, x2, y2] = force.slice(1).map(Number);
    const away = f.svg.replace(
      force[0],
      `<line class="qf-line" x1="${x1}" y1="${y1}" x2="${2 * x1 - x2}" y2="${2 * y1 - y2}" marker-end`,
    );
    expect(problemsOf(away, f.brief)).toContain("The force on Earth does not point at the centre");
  });
});

describe("what is asked is a letter, printed nowhere", () => {
  test("Mars's period and the satellite's speed", () => {
    const f = drawn("sun", [body("Earth"), body("Mars", { period: "T" })]);
    expect(f.svg).not.toContain("687");
    expect(f.alt).not.toContain("687");
    const g = drawn("earth", [body("ISS"), body("geostationary", { speed: "v" })]);
    expect(g.svg).not.toContain("km/s");
    expect(g.alt).not.toContain("km/s");
    expect(g.svg).toContain(">v</text>");
    expect(checkFigure(g.svg, g.brief).problems).toEqual([]);
  });

  test("a radius left off is not printed, and letters must differ", () => {
    const f = drawn("earth", [
      body("GPS satellite", { radius: null }),
      body("Moon", { radius: "r" }),
    ]);
    expect(f.svg).not.toContain("26 600");
    expect(f.svg).not.toContain("384 000");
    expect(
      problem({
        kind: "orbit-diagram",
        centre: "sun",
        bodies: [body("Earth", { period: "T" }), body("Mars", { period: "T" })],
      }),
    ).toContain("every letter different");
  });
});
