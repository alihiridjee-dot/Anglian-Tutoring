import { describe, expect, test } from "bun:test";
import { flattenedLayout, questionLayout, rowOptions, spacedLines, textBlocks } from "./textBlocks";

const lines = (...l: string[]) => l.join("\n");

describe("question text as paragraphs and tables", () => {
  test("a key keeps its lines, between the paragraphs around it", () => {
    const q = lines(
      "A dichotomous key is shown below.",
      "",
      "1a Has legs - go to 2",
      "1b No legs - earthworm",
      "",
      "Which organism has no legs?",
    );
    expect(textBlocks(q)).toEqual([
      { kind: "text", text: "A dichotomous key is shown below." },
      { kind: "text", text: "1a Has legs - go to 2\n1b No legs - earthworm" },
      { kind: "text", text: "Which organism has no legs?" },
    ]);
  });

  test("rows of cells become a table, the first row its header", () => {
    const q = lines(
      "The results are shown.",
      "atom | protons | neutrons",
      "P | 3 | 4",
      "Q | 11 | 12",
    );
    expect(textBlocks(q)).toEqual([
      { kind: "text", text: "The results are shown." },
      {
        kind: "table",
        columns: ["atom", "protons", "neutrons"],
        rows: [
          ["P", "3", "4"],
          ["Q", "11", "12"],
        ],
      },
    ]);
  });

  test("blank cells stay blank: a table to complete", () => {
    const q = lines("particle | relative charge | relative mass", "proton | |", "electron | | ");
    expect(textBlocks(q)).toEqual([
      {
        kind: "table",
        columns: ["particle", "relative charge", "relative mass"],
        rows: [
          ["proton", "", ""],
          ["electron", "", ""],
        ],
      },
    ]);
  });

  test("fenced rows and a Markdown rule row are read the same way", () => {
    const q = lines(
      "| | Trial 1 | Trial 2 |",
      "| --- | --- | --- |",
      "| Temperature in °C | 37.6 | 37.2 |",
    );
    expect(textBlocks(q)).toEqual([
      {
        kind: "table",
        columns: ["", "Trial 1", "Trial 2"],
        rows: [["Temperature in °C", "37.6", "37.2"]],
      },
    ]);
  });

  test("a short row is padded to the header; a row with more cells keeps its lines", () => {
    expect(textBlocks(lines("a | b | c", "1 | 2"))).toEqual([
      { kind: "table", columns: ["a", "b", "c"], rows: [["1", "2", ""]] },
    ]);
    const ragged = lines("a | b", "1 | 2 | 3");
    expect(textBlocks(ragged)).toEqual([{ kind: "text", text: ragged }]);
  });

  test("rows that each name themselves stay lines rather than a muddled table", () => {
    const q = lines("Age in years: 37–39 | 48–72", "mean number of sperm in millions: 202 | 142");
    expect(textBlocks(q)).toEqual([{ kind: "text", text: q }]);
  });

  test("a lone row of headings, or a pipe in a formula, is ordinary text", () => {
    expect(textBlocks("arrangement | separation | motion")).toEqual([
      { kind: "text", text: "arrangement | separation | motion" },
    ]);
    expect(textBlocks("The magnitude |F| is 5 N.")).toEqual([
      { kind: "text", text: "The magnitude |F| is 5 N." },
    ]);
  });

  test("Windows line endings read the same", () => {
    expect(textBlocks("one\r\ntwo\r\n\r\nthree")).toEqual([
      { kind: "text", text: "one\ntwo" },
      { kind: "text", text: "three" },
    ]);
  });
});

describe("layout a generated question must keep", () => {
  test("a key run into one line is caught; a key one statement per line is fine", () => {
    expect(flattenedLayout("Key: 1a Has legs - go to 2 1b No legs - earthworm")).toMatch(
      "runs its key into one line",
    );
    expect(flattenedLayout(lines("1a Has legs - go to 2", "1b No legs - earthworm"))).toBeNull();
    // Statements named in a sentence are not a key.
    expect(flattenedLayout("Which pair of statements, 1a or 1b, is wrong?")).toBeNull();
  });

  test("rows that can't be drawn as a table are caught; a heading row alone is not", () => {
    expect(flattenedLayout(lines("a | b", "1 | 2 | 3"))).toMatch("has a table that can't be drawn");
    expect(flattenedLayout(lines("a | b", "1 | 2"))).toBeNull();
    expect(flattenedLayout(lines("Which row is correct?", "", "P | Q | R"))).toBeNull();
  });
});

describe("Which row…? questions", () => {
  const options = [
    "gas | liquid | solid",
    "liquid | gas | solid",
    "gas | solid | liquid",
    "solid | liquid | gas",
  ];

  test("headings ending the question, with every option a row, make a table of options", () => {
    expect(rowOptions(lines("Which row identifies P, Q and R?", "", "P | Q | R"), options)).toEqual(
      {
        question: "Which row identifies P, Q and R?",
        columns: ["P", "Q", "R"],
        rows: options.map((o) => o.split(" | ")),
      },
    );
  });

  test("any other question keeps its options as they are", () => {
    expect(rowOptions("Which state is P?", ["gas", "liquid", "solid", "plasma"])).toBeNull();
    // An option that isn't a row of this table.
    expect(
      rowOptions(lines("Which row?", "P | Q | R"), [...options.slice(0, 3), "gas"]),
    ).toBeNull();
    // A question whose last lines are a whole table.
    expect(rowOptions(lines("Results:", "P | Q | R", "1 | 2 | 3"), options)).toBeNull();
  });
});

describe("a task question in steps", () => {
  test("lettered parts come apart from the facts, each with its own marks", () => {
    const q = lines(
      "The gene for human ABO blood group has three alleles: Iᴬ, Iᴮ and i.",
      "The allele i is recessive to both Iᴬ and Iᴮ.",
      "(a) Give the genotype of a person with blood group O. (1 mark)",
      "(b) Explain why the ABO blood group gene is described as having multiple alleles. [1]",
    );
    expect(questionLayout(q)).toEqual({
      stem: lines(
        "The gene for human ABO blood group has three alleles: Iᴬ, Iᴮ and i.",
        "The allele i is recessive to both Iᴬ and Iᴮ.",
      ),
      parts: [
        { label: "a", text: "Give the genotype of a person with blood group O.", marks: 1 },
        {
          label: "b",
          text: "Explain why the ABO blood group gene is described as having multiple alleles.",
          marks: 1,
        },
      ],
      ask: null,
    });
  });

  test("a part keeps its own lines, and a mention of another part stays in it", () => {
    const q = lines(
      "An embryo's cells divide every 40 minutes.",
      "",
      "(a) Calculate the number of cells after 4 hours.",
      "",
      "(b) Use your answer to (a) to find how many have differentiated.",
      "number of cells = ________",
    );
    const { parts } = questionLayout(q);
    expect(parts.map((p) => p.label)).toEqual(["a", "b"]);
    expect(parts[1]).toEqual({
      label: "b",
      text: "Use your answer to (a) to find how many have differentiated.\nnumber of cells = ________",
      marks: null,
    });
  });

  test("an equation's number is not a mark", () => {
    const q = lines("Two parts.", "(a) Use equation (2)", "(b) Explain why.");
    expect(questionLayout(q).parts[0]).toEqual({
      label: "a",
      text: "Use equation (2)",
      marks: null,
    });
  });

  test("the last line that asks is set apart from the facts", () => {
    const q = lines(
      "A person with the genotype IᴬIᴮ has blood group AB.",
      "The alleles Iᴬ and Iᴮ are codominant.",
      "Explain why the person with genotype IᴬIᴮ has blood group AB.",
    );
    expect(questionLayout(q)).toEqual({
      stem: lines(
        "A person with the genotype IᴬIᴮ has blood group AB.",
        "The alleles Iᴬ and Iᴮ are codominant.",
      ),
      parts: [],
      ask: "Explain why the person with genotype IᴬIᴮ has blood group AB.",
    });
  });

  test("how to answer stays with the line that asks", () => {
    const q = lines(
      "In a study, 320 children were born.",
      "Calculate the number expected to have blood group A.",
      "",
      "Show your working.",
    );
    expect(questionLayout(q)).toEqual({
      stem: "In a study, 320 children were born.",
      parts: [],
      ask: "Calculate the number expected to have blood group A.\n\nShow your working.",
    });
  });

  test("anything else is drawn as stored", () => {
    // Parts run into one line, a lone part, a list of (i)s, one line, no command.
    for (const q of [
      "Two black mice are bred. (a) State the genotype. (b) Give the percentage.",
      lines("Facts.", "(a) Only one part."),
      lines("State the symbol for each element:", "(i) sodium", "(ii) chlorine"),
      "Explain why ice floats.",
      lines("Some facts.", "number of cells = ________"),
    ])
      expect(questionLayout(q)).toEqual({ stem: q, parts: [], ask: null });
  });

  test("each stated fact is its own paragraph, but a table stays a table", () => {
    expect(textBlocks(spacedLines(lines("Fact one.", "Fact two.")))).toEqual([
      { kind: "text", text: "Fact one." },
      { kind: "text", text: "Fact two." },
    ]);
    expect(textBlocks(spacedLines(lines("Results:", "a | b", "1 | 2")))).toEqual([
      { kind: "text", text: "Results:" },
      { kind: "table", columns: ["a", "b"], rows: [["1", "2"]] },
    ]);
  });
});

describe("equations lifted out of a question", () => {
  const arrow = (above: string[] = [], below: string[] = [], reversible = false) => ({
    reversible,
    above: above.map((text) => ({ text, catalyst: false })),
    below: below.map((text) => ({ text, catalyst: false })),
  });

  test("an equation on its own line stands between the sentences round it", () => {
    const q = lines(
      "Chlorine gas is bubbled through potassium bromide solution.",
      "Cl₂ + 2KBr → 2KCl + Br₂",
      "Which statement describes what happens to the bromide ions?",
    );
    expect(textBlocks(q)).toEqual([
      { kind: "text", text: "Chlorine gas is bubbled through potassium bromide solution." },
      { kind: "reaction", stops: ["Cl₂ + 2KBr", "2KCl + Br₂"], arrows: [arrow()] },
      { kind: "text", text: "Which statement describes what happens to the bromide ions?" },
    ]);
  });

  test("the words that lead into an equation stay words", () => {
    expect(
      textBlocks(
        "Hydrochloric acid reacts with calcium oxide: CaO(s) + 2HCl(aq) → CaCl₂(aq) + H₂O(l)",
      ),
    ).toEqual([
      { kind: "text", text: "Hydrochloric acid reacts with calcium oxide:" },
      { kind: "reaction", stops: ["CaO(s) + 2HCl(aq)", "CaCl₂(aq) + H₂O(l)"], arrows: [arrow()] },
    ]);
  });

  test("a sentence that mentions an equation stays a sentence", () => {
    for (const q of [
      "The reaction is C₆H₅OH + 3Br₂ → C₆H₂Br₃OH + 3HBr. The yield is 80%. What mass is obtained?",
      "The Haber process is represented by the equation N₂(g) + 3H₂(g) ⇌ 2NH₃(g)",
      "Aluminium reacts with acid: 2Al + 6HCl → 2AlCl₃ + 3H₂. Which statement is correct?",
    ])
      expect(textBlocks(q)).toEqual([{ kind: "text", text: q }]);
  });

  test("word equations and reversible reactions are equations too", () => {
    expect(textBlocks("calcium carbonate → calcium oxide + carbon dioxide")[0].kind).toBe(
      "reaction",
    );
    expect(textBlocks("N₂(g) + 3H₂(g) ⇌ 2NH₃(g)")).toEqual([
      { kind: "reaction", stops: ["N₂(g) + 3H₂(g)", "2NH₃(g)"], arrows: [arrow([], [], true)] },
    ]);
  });

  test("a side left for the student to write is a gap in the equation", () => {
    expect(
      textBlocks(
        lines(
          "Sodium hydroxide solution reacts with dilute nitric acid.",
          "",
          "sodium hydroxide + nitric acid →",
          "",
          "Complete the word equation.",
        ),
      ),
    ).toEqual([
      { kind: "text", text: "Sodium hydroxide solution reacts with dilute nitric acid." },
      { kind: "reaction", stops: ["sodium hydroxide + nitric acid", ""], arrows: [arrow()] },
      { kind: "text", text: "Complete the word equation." },
    ]);
    expect(textBlocks("→")).toEqual([{ kind: "text", text: "→" }]);
    expect(textBlocks("______ → ______")).toEqual([{ kind: "text", text: "______ → ______" }]);
  });

  test("an energy change on the end of the line goes with the equation", () => {
    expect(textBlocks("N₂(g) + 3H₂(g) ⇌ 2NH₃(g)   ΔH = −92 kJ/mol")).toEqual([
      {
        kind: "reaction",
        stops: ["N₂(g) + 3H₂(g)", "2NH₃(g)"],
        arrows: [arrow([], [], true)],
        energy: "ΔH = −92 kJ/mol",
      },
    ]);
    for (const [q, energy] of [
      ["N₂(g) + 3H₂(g) ⇌ 2NH₃(g)   ΔH = −92 kJ / mol", "ΔH = −92 kJ / mol"],
      ["CaCO₃(s) → CaO(s) + CO₂(g)  ΔH = +178 kJ mol⁻¹", "ΔH = +178 kJ mol⁻¹"],
      ["N₂H₄(g) → N₂(g) + 2H₂(g) ∆H = −95 kJ mol⁻¹", "∆H = −95 kJ mol⁻¹"],
      [
        "2H₂O₂(aq) → 2H₂O(l) + O₂(g)   ΔH = −196 kJ mol⁻¹ (for the equation as written)",
        "ΔH = −196 kJ mol⁻¹ (for the equation as written)",
      ],
      ["MgCO₃(s) → MgO(s) + CO₂(g)  ∆H = ?", "∆H = ?"],
      ["MgO(s) + 2HCl(aq) → MgCl₂(aq) + H₂O(l)  ∆H₁", "∆H₁"],
    ]) {
      const [block] = textBlocks(q);
      expect(block.kind === "reaction" && block.energy).toBe(energy);
    }
    expect(
      textBlocks(
        "Reaction 2: NaHCO₃(s) + HCl(aq) → NaCl(aq) + H₂O(l) + CO₂(g)   ΔH₂ = +27 kJ mol⁻¹",
      ),
    ).toEqual([
      { kind: "text", text: "Reaction 2:" },
      {
        kind: "reaction",
        stops: ["NaHCO₃(s) + HCl(aq)", "NaCl(aq) + H₂O(l) + CO₂(g)"],
        arrows: [arrow()],
        energy: "ΔH₂ = +27 kJ mol⁻¹",
      },
    ]);
  });

  test("a route's step lines go on its arrows, reagents over and conditions under", () => {
    const q = lines(
      "Propene is converted into propanone in three steps.",
      "propene → Y → propan-2-ol → propanone",
      "Step 1: HBr",
      "Step 2: NaOH(aq); heat under reflux",
      "Step 3: K₂Cr₂O₇, H₂SO₄; heat under reflux",
      "What is the structure of compound Y?",
    );
    expect(textBlocks(q)).toEqual([
      { kind: "text", text: "Propene is converted into propanone in three steps." },
      {
        kind: "reaction",
        stops: ["propene", "Y", "propan-2-ol", "propanone"],
        arrows: [
          arrow(["HBr"]),
          arrow(["NaOH(aq)"], ["heat under reflux"]),
          arrow(["K₂Cr₂O₇", "H₂SO₄"], ["heat under reflux"]),
        ],
      },
      { kind: "text", text: "What is the structure of compound Y?" },
    ]);
    // On a task sheet each line is its own paragraph, but the steps stay with their route.
    expect(textBlocks(spacedLines(q))).toEqual(textBlocks(q));
  });

  test("a catalyst is marked, by the word itself", () => {
    const [b] = textBlocks("C₂H₄ + H₂ → C₂H₆\nConditions: Ni catalyst, 150 °C");
    expect(b).toEqual({
      kind: "reaction",
      stops: ["C₂H₄ + H₂", "C₂H₆"],
      arrows: [
        {
          reversible: false,
          above: [
            { text: "Ni", catalyst: true },
            { text: "150 °C", catalyst: false },
          ],
          below: [],
        },
      ],
    });
  });

  test("a method's steps under an equation are not its arrows", () => {
    const q = "2Mg + O₂ → 2MgO\nStep 1: Weigh the crucible and lid.\nStep 3: Heat strongly";
    expect(textBlocks(q)).toEqual([
      { kind: "reaction", stops: ["2Mg + O₂", "2MgO"], arrows: [arrow()] },
      { kind: "text", text: "Step 1: Weigh the crucible and lid.\nStep 3: Heat strongly" },
    ]);
  });
});
