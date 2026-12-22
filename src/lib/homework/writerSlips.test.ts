import { describe, expect, test } from "bun:test";
import { writerSlip } from "./writerSlips";

/** Text from questions that went live with their writer's slip in them (Oct to Dec 2026). */
const ASKED = [
  "K_p = p(NH₃)² / (p(N₂) × p(H₃)³) is not given; use the correct K_p expression for the equation above.",
  "The tendon breaks when a force of 1.federal 8 × 10³ N is applied.",
  "(c) State the number of unpaired electrons... hmm: Calculate the total number of electrons in the 3d subshells of two Fe²⁺ ions.",
  "A hard drive stores 2.5 TB... \nCorrection: a different device is used.\nA phone has a battery that stores 4500 mAh.",
  "Each is one of silicon dioxide, sodium chloride or magnesium oxide... \nCorrection of context: the student is given three solids and tests their properties.",
  "when going across period 3 from X... Instead, explain why the first ionisation energy of X is slightly lower",
];
const ANSWERS = [
  "- Note: the printed K_p expression in the stem contains a typing slip (H₃)",
  "- This question contains a typographical fault in the supplied force value and should not be used.",
  "- Hmm: the oxidation number change on reduction by zinc must be accounted for. Correct logic: the manganate(VII) oxidises it",
  "- Q + R gives no change, so this table is inconsistent\nGuidance:\n- This item is replaced by the corrected version below",
  "- (29 / 100) × 480 (1)\nHmm",
  "- s: −a − c... shown as −a + (−0) − ... leading to s: −a − c = −2 so c = 1 (1)",
  "add CH₃MgBr then acid to give pentan... see note",
  "award the sixth mark for correct formula Mg(OH)₂ only if... not applicable",
  "- Allow 7.6 × 10⁵ if 1 × 10⁻¹⁰ is used... only if working is shown",
  "none of the first three statements are correct as written. Re-check: 10 m/s is less than 15 m/s",
  "P and S differ in protons, even though... they have different elements.",
  "The offspring are Bb, Bb... more precisely half Bb (black) and half bb (brown)",
];

/** Sound text, much of it from live questions, that sits close to a pattern. */
const SOUND = [
  "Write the electronic configuration of an iron atom in the form [Ar] ... using subshell notation.",
  "Write the electron configuration of X in the form 1s² 2s² ... (1)",
  "Complete the sentence: osmosis is the movement of...\n(b) Name the membrane.",
  "- = 754716... (1)",
  "Gas | ......\nLiquid | ...",
  "5. Wait and collect the white strands that form where the two liquids meet.",
  "- The wave speed and frequency do not change on reflection (1)",
  "Explain why dilute sulfuric acid should not be used to acidify the sample in this test.",
  "Each one contains a mistake in the unit or its symbol.",
  "Identify the two errors in the student's statement and give the correct version of each.",
  "- The value of one division has to be recalculated (1)",
  "- Absorbance has no unit, but the heading should say so",
  "(a) Calculate the percentage of patients with side effects in the stem cell group.",
  "Do not credit the mark if the value is not given; use of a ruler is required",
  "The pressure is 1.8 × 10³ Pa, 2.5 kJ is given out and the reading is 3.0 cm³.",
];

describe("a slip the writer left in its own words", () => {
  test("is found in every question that went live with one", () => {
    for (const text of ASKED) expect([text, writerSlip([text], [])]).not.toEqual([text, undefined]);
    for (const text of ANSWERS)
      expect([text, writerSlip([], [text])]).not.toEqual([text, undefined]);
  });
  test("is not seen in sound questions and mark schemes", () => {
    for (const text of SOUND) expect([text, writerSlip([text], [text])]).toEqual([text, undefined]);
  });
  test('"Correction:" is a slip in a question, but can be the answer in a mark scheme', () => {
    const text = "- Correction: the anode is the positive electrode (1)";
    expect(writerSlip(["Correction: a different device is used."], [])).toBeDefined();
    expect(writerSlip([], [text])).toBeUndefined();
  });
  test("is quoted with a little of what is around it, on one line", () => {
    expect(
      writerSlip(["The tendon breaks when a force of 1.federal 8 × 10³ N\nis applied."], []),
    ).toBe("The tendon breaks when a force of 1.federal 8 × 10³ N is applied.");
    expect(writerSlip([`${"a ".repeat(200)}hmm ${"b ".repeat(200)}`], [])!.length).toBeLessThan(
      100,
    );
  });
  test("a very long text is read quickly", () => {
    for (const text of [
      "the question ".repeat(20_000),
      " ".repeat(200_000),
      ". ".repeat(100_000),
    ]) {
      const started = performance.now();
      writerSlip([text], [text]);
      expect(performance.now() - started).toBeLessThan(1_000);
    }
  });
});
