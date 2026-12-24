import { describe, expect, test } from "bun:test";
import { KINDS } from "../figures/kinds";
import { drawNoteFigure, noteFigureProblems, trimmed } from "./noteFigures";
import { validateNote, type Note } from "./noteFormat";

const graph = {
  kind: "line-graph",
  x: { title: "time in s", min: 0, max: 10, step: 2 },
  y: { title: "distance in m", min: 0, max: 50, step: 10 },
  series: [
    {
      name: "car",
      points: [
        [0, 0],
        [10, 50],
      ],
    },
  ],
};

const noteWith = (brief: unknown, where: "section" | "layer" = "section"): Note => {
  const figure = { type: "diagram", diagram: { kind: "figure", alt: "A graph", brief } };
  const para = { type: "paragraph", text: "Text." };
  return {
    format: 1,
    concept_id: "phys-001",
    subject: "physics",
    title: "T",
    key_idea: "K",
    sections: [{ heading: "H", blocks: where === "section" ? [para, figure] : [para] }],
    checks: [
      { q: "a", a: "b" },
      { q: "c", a: "d" },
    ],
    boards: {
      aqa: {
        spec_codes: ["AQA 1"],
        ...(where === "layer" ? { extra: [{ heading: "E", blocks: [figure] }] } : {}),
      },
    },
    meta: {
      status: "draft",
      written_by: "test",
      written_at: "",
      spec_point_ids: ["x"],
      exemplar_ids: [],
    },
  } as unknown as Note;
};

describe("a note's figure is drawn and checked as a question's is", () => {
  test("a good brief draws a checked figure", () => {
    const r = drawNoteFigure(graph);
    expect("svg" in r && r.svg.startsWith("<svg")).toBe(true);
    expect(validateNote(noteWith(graph))).toEqual([]);
    expect(noteFigureProblems(noteWith(graph))).toEqual([]);
  });

  test("every built kind's samples draw for a note", () => {
    for (const k of KINDS)
      for (const s of k.samples)
        expect([k.kind, drawNoteFigure(s.brief)]).not.toHaveProperty("1.problem");
  });

  test("a bad brief is refused, in a section or a board layer", () => {
    const bad = {
      ...graph,
      series: [
        {
          name: "car",
          points: [
            [0, 0],
            [20, 90],
          ],
        },
      ],
    };
    expect(noteFigureProblems(noteWith(bad)).join()).toContain("sections[0].blocks[1]");
    expect(noteFigureProblems(noteWith(bad, "layer")).join()).toContain("boards.aqa.extra[0]");
  });

  test("a model-drawn kind is refused", () => {
    const circuit = {
      kind: "circuit",
      components: [
        { type: "cell", label: null },
        { type: "lamp", label: null },
      ],
      loop: [0, 1],
      layout: "the cell on the top wire, the lamp on the bottom wire",
    };
    const r = drawNoteFigure(circuit);
    expect("problem" in r && r.problem).toContain("drawn by a model");
  });

  test("a figure with no brief fails the note's shape check", () => {
    expect(validateNote(noteWith(undefined)).join()).toContain("figure needs a brief");
  });
});

describe("a drawing is shown without the empty bands above and below it", () => {
  const canvas = (body: string, H = 200) =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 ${H}" class="qf" role="img">${body}</svg>`;
  const box = (svg: string) => / viewBox="([^"]*)"/.exec(svg)?.[1];

  test("the window closes to 12 units past what is drawn, and the drawing is untouched", () => {
    const body = '<line class="qf-line" x1="150" y1="90" x2="210" y2="110"/>';
    expect(box(trimmed(canvas(body)))).toBe("0 78 360 44");
    expect(trimmed(canvas(body))).toContain(body);
  });

  test("every line of a label is counted, with room for its letters", () => {
    const text = '<text class="qf-text" x="180" y="80" text-anchor="middle">a';
    expect(box(trimmed(canvas(`${text}</text>`)))).toBe("0 52 360 44");
    expect(box(trimmed(canvas(`${text}<tspan x="180" dy="18">b</tspan></text>`)))).toBe(
      "0 52 360 62",
    );
  });

  test("a drawing that fills its canvas, or that can't be measured, keeps all of it", () => {
    const r = drawNoteFigure(graph);
    expect("svg" in r && box(r.svg)).toBe("0 0 360 280");
    for (const body of [
      '<path class="qf-line" d="M10 90 V110"/>',
      '<g transform="translate(180 100)"><circle class="qf-ink" cx="0" cy="0" r="4"/></g>',
      "",
    ])
      expect(trimmed(canvas(body))).toBe(canvas(body));
  });
});
