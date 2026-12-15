import { describe, expect, test } from "bun:test";
import { readBrief } from "../figureBrief";
import { checkFigure } from "../figureCheck";
import { drawWithCode } from "../figureDraw";
import { fillOrbitals } from "./orbitalBox";

const brief = (z: number, more: object = {}) => ({
  kind: "orbital-box",
  z,
  charge: 0,
  showConfig: false,
  letter: null,
  ...more,
});
const problem = (value: unknown) => {
  const read = readBrief(value);
  return "problem" in read ? read.problem : null;
};
const drawn = (value: object) => {
  const read = readBrief(value);
  if ("problem" in read) throw new Error(read.problem);
  return { brief: read.brief, ...drawWithCode(read.brief)! };
};
const texts = (svg: string) => [...svg.matchAll(/>([^<]+)<\/text>/g)].map((m) => m[1]);

describe("only real species, with a real yes or no for the configuration", () => {
  test("the audit's impossible ions are refused", () => {
    expect(problem(brief(2, { charge: -3 }))).toBe("needs charge 0 for He");
    expect(problem(brief(10, { charge: 4 }))).toBe("needs charge 0 for Ne");
    expect(problem(brief(11, { charge: -1 }))).toBe("needs charge 0 or 1 for Na");
    expect(problem(brief(17, { charge: 1 }))).toBe("needs charge 0 or -1 for Cl");
    expect(problem(brief(26, { charge: 4 }))).toBe("needs charge 0 or 2 or 3 for Fe");
    expect(problem(brief(26, { charge: 2 }))).toBeNull();
  });

  test('showConfig "no" is not true', () => {
    expect(problem(brief(7, { showConfig: "no" }))).toBe("needs showConfig true or false");
    const { kind, z, charge, letter } = brief(7);
    expect(problem({ kind, z, charge, letter })).toBe("needs showConfig true or false");
  });

  test("the configurations keep the Cr, Cu and 4s-first rules", () => {
    expect(fillOrbitals(24).config).toBe("1s² 2s² 2p⁶ 3s² 3p⁶ 3d⁵ 4s¹");
    expect(fillOrbitals(29).config).toBe("1s² 2s² 2p⁶ 3s² 3p⁶ 3d¹⁰ 4s¹");
    expect(fillOrbitals(26, 2).config).toBe("1s² 2s² 2p⁶ 3s² 3p⁶ 3d⁶");
    expect(fillOrbitals(29, 2).config).toBe("1s² 2s² 2p⁶ 3s² 3p⁶ 3d⁹");
    expect(fillOrbitals(17, -1).config).toBe("1s² 2s² 2p⁶ 3s² 3p⁶");
  });
});

describe("the picture is plain and hides what is asked", () => {
  test("nitrogen draws only 1s, 2s and 2p, and no electron count", () => {
    const { svg } = drawn(brief(7));
    expect(texts(svg)).toEqual(["N", "1s", "2s", "2p"]);
    expect(svg.match(/<polygon class="qf-box"/g)!.length).toBe(5);
  });

  test("Fe²⁺ still shows its empty 4s box", () => {
    const { svg } = drawn(brief(26, { charge: 2 }));
    expect(texts(svg)).toEqual(["Fe²⁺", "1s", "2s", "2p", "3s", "3p", "4s", "3d"]);
  });

  test("the configuration is written only when asked to, and never in the alt otherwise", () => {
    const off = drawn(brief(24));
    for (const s of [off.svg, off.alt]) expect(s).not.toContain("3d⁵");
    expect(texts(drawn(brief(24, { showConfig: true })).svg)).toContain(
      "1s² 2s² 2p⁶ 3s² 3p⁶ 3d⁵ 4s¹",
    );
  });

  test("a species asked for is a bold letter and named nowhere", () => {
    const { svg, alt } = drawn(brief(24, { letter: "X" }));
    expect(svg).toContain('class="qf-strong" x="180" y="35" text-anchor="middle">X<');
    for (const s of [svg, alt]) expect(s).not.toMatch(/Cr|chromium/);
  });
});

describe("the check counts the arrows box by box", () => {
  const { svg, brief: b } = drawn(brief(7));
  const problemsOf = (s: string) => checkFigure(s, b).problems;
  // Nitrogen's first 2p box, its single up arrow at its middle.
  const box = svg.match(/<polygon class="qf-box" points="([\d.]+),([\d.]+) [^"]*"\/>/g)![2];
  const [x, y] = box
    .match(/points="([\d.]+),([\d.]+)/)!
    .slice(1)
    .map(Number);
  const arrow = (ax: number, from: number, to: number) =>
    `<line class="qf-data" x1="${ax}" y1="${from}" x2="${ax}" y2="${to}" marker-end="url(#qf-head)"/>`;

  test("the drawing passes", () => expect(problemsOf(svg)).toEqual([]));

  test("a second spin-up arrow in one box breaks Pauli", () => {
    expect(problemsOf(svg.replace("</svg>", `${arrow(x + 30, y + 35, y + 5)}</svg>`))).toContain(
      "A box holds two electrons with the same spin (Pauli)",
    );
  });

  test("pairing in a 2p box while another is empty breaks Hund", () => {
    const paired = svg.replace("</svg>", `${arrow(x + 30, y + 5, y + 35)}</svg>`);
    const out = problemsOf(paired);
    expect(out).toContain("The boxes hold 8 electrons; N has 7");
    // Move the third 2p electron into the first box: two paired, one empty.
    const third = svg.match(new RegExp(`<line class="qf-data" x1="${x + 100}"[^>]*/>`))![0];
    expect(problemsOf(paired.replace(third, ""))).toContain(
      "A subshell pairs electrons while one of its boxes is empty (Hund)",
    );
  });

  test("an arrow taken away, or turned upside down", () => {
    const first = svg.match(/<line class="qf-data"[^>]*\/>/)![0];
    expect(problemsOf(svg.replace(first, ""))).toContain("The boxes hold 6 electrons; N has 7");
    const single = svg.match(
      new RegExp(
        `<line class="qf-data" x1="${x + 20}" y1="([\\d.]+)" x2="${x + 20}" y2="([\\d.]+)"`,
      ),
    )!;
    const flipped = svg.replace(
      single[0],
      `<line class="qf-data" x1="${x + 20}" y1="${single[2]}" x2="${x + 20}" y2="${single[1]}"`,
    );
    expect(problemsOf(flipped)).toContain(
      "A single electron is drawn spin down: unpaired electrons are parallel, spin up",
    );
  });
});
