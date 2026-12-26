import { describe, expect, test } from "bun:test";
import {
  arrowSpan,
  caseRuns,
  enzymeFactor,
  fillTemplate,
  fillWorking,
  headingIds,
  holdTogether,
  inlineRuns,
  noteLayerFor,
  partClue,
  plainLetters,
  smallRuns,
  pickNoteLayer,
  resultDecimals,
  sequencePlaces,
  sliderDecimals,
  unitAfter,
  stepsOf,
  subjectOfNoteId,
  validateNote,
  type NoteDiagram,
  type SliderDiagram,
} from "./noteFormat";

describe("unitAfter", () => {
  test("a unit that is a word is singular after 1, and only then", () => {
    expect(unitAfter("1", "minutes")).toBe("minute");
    expect(unitAfter("1", "arbitrary units")).toBe("arbitrary unit");
    expect(unitAfter("4", "minutes")).toBe("minutes");
    expect(unitAfter("1.0", "hours")).toBe("hours");
  });

  test("a symbol, and a number of times, are as the note wrote them", () => {
    for (const u of ["s", "ms", "m/s", "cm³/s", "m s⁻¹", "kg", "times", "beats per minute"])
      expect(unitAfter("1", u)).toBe(u);
  });
});

describe("sliderDecimals", () => {
  test("shows every value a slider can reach", () => {
    expect(sliderDecimals({ min: 0.03, step: 0.01 })).toBe(2);
    expect(sliderDecimals({ min: 0.01, step: 0.005 })).toBe(3);
    expect(sliderDecimals({ min: 0.005, step: 0.01 })).toBe(3);
    expect(sliderDecimals({ min: 1, step: 2.5 })).toBe(1);
  });

  test("keeps what it showed before for whole and tenth steps", () => {
    expect(sliderDecimals({ min: 0, step: 1 })).toBe(0);
    expect(sliderDecimals({ min: 10, step: 5 })).toBe(0);
    expect(sliderDecimals({ min: 0, step: 0.1 })).toBe(1);
    expect(sliderDecimals({ min: 0, step: 0.5 })).toBe(1);
  });
});

describe("resultDecimals", () => {
  test("a small result that isn't zero never reads as zero", () => {
    expect(resultDecimals(0.01, 1)).toBe(3);
    expect(resultDecimals(0.0045, 1)).toBe(4);
    expect(resultDecimals(-0.02, 0)).toBe(3);
  });

  test("leaves everything else at the note's own decimals", () => {
    expect(resultDecimals(0, 1)).toBe(1);
    expect(resultDecimals(0.06, 1)).toBe(1);
    expect(resultDecimals(12.345, 2)).toBe(2);
    expect(resultDecimals(5.5e-17, 1)).toBe(1);
    expect(resultDecimals(Number.NaN, 1)).toBe(1);
  });
});

describe("subjectOfNoteId", () => {
  test("reads the subject from every kind of note id", () => {
    expect(subjectOfNoteId("phys-031")).toBe("physics");
    expect(subjectOfNoteId("achem-008")).toBe("chemistry");
    expect(subjectOfNoteId("ibio-012")).toBe("biology");
  });

  test("anything else is not a note", () => {
    for (const id of ["garbage", "", "xbio-1", "bio-", "bio-12a", "chem-030/x"])
      expect(subjectOfNoteId(id)).toBeNull();
  });
});

describe("headingIds", () => {
  test("a repeated heading gets its own anchor", () => {
    expect(
      headingIds(["Detail this course asks for", "Detail this course asks for", "Worked example"]),
    ).toEqual(["detail-this-course-asks-for", "detail-this-course-asks-for-2", "worked-example"]);
  });

  test("never hands out the same anchor twice", () => {
    expect(headingIds(["Section 2", "Section", "Section", "∆"])).toEqual([
      "section-2",
      "section",
      "section-3",
      "section-4",
    ]);
  });
});

const noteWith = (diagram: NoteDiagram) => ({
  format: 1,
  concept_id: "bio-002",
  subject: "biology",
  title: "Test",
  key_idea: "A short key idea.",
  sections: [{ heading: "A", blocks: [{ type: "diagram", diagram }] }],
  checks: [
    { q: "q1", a: "a1" },
    { q: "q2", a: "a2" },
  ],
  boards: { aqa: { spec_codes: ["AQA 1.2"], exam_phrases: ["one", "two"], mistakes: [] } },
  meta: {
    status: "draft",
    written_by: "test",
    written_at: "2026-10-01",
    spec_point_ids: ["x"],
    exemplar_ids: [],
  },
});
const errorsFor = (d: unknown) => validateNote(noteWith(d as NoteDiagram));

describe("interactive diagrams are checked before they can render", () => {
  test("practice: unknown placeholder, unknown variable, division by zero", () => {
    const base = {
      kind: "practice",
      alt: "a",
      question: "Image {I} mm",
      variables: [{ id: "I", min: 1, max: 5, step: 1 }],
      answer: { formula: "I * 2", decimals: 0 },
      working: ["{answer}"],
    };
    expect(errorsFor(base)).toEqual([]);
    expect(errorsFor({ ...base, question: "Image {X} mm" }).join()).toContain(
      '"{X}" is not a variable',
    );
    expect(errorsFor({ ...base, answer: { formula: "I * k", decimals: 0 } }).join()).toContain(
      "k, which are not variables",
    );
    expect(
      errorsFor({
        ...base,
        variables: [{ id: "I", min: 0, max: 5, step: 1 }],
        answer: { formula: "10 / I", decimals: 0 },
      }).join(),
    ).toContain("not a finite number");
  });

  test("punnett: genotypes must use the two alleles", () => {
    const base = {
      kind: "punnett",
      alt: "a",
      alleles: { dominant: "B", recessive: "b" },
      phenotypes: { dominant: "Brown", recessive: "Blue" },
      parent_options: [["Bb"], ["bb"]],
    };
    expect(errorsFor(base)).toEqual([]);
    expect(errorsFor({ ...base, parent_options: [["Bc"], ["bb"]] }).join()).toContain(
      "two letters",
    );
  });

  test("sort: every group needs an item, every item a valid group", () => {
    const items = [
      { text: "a", group: 0 },
      { text: "b", group: 1 },
      { text: "c", group: 0 },
      { text: "d", group: 1 },
    ];
    expect(errorsFor({ kind: "sort", alt: "a", prompt: "p", groups: ["X", "Y"], items })).toEqual(
      [],
    );
    expect(
      errorsFor({ kind: "sort", alt: "a", prompt: "p", groups: ["X", "Y", "Z"], items }).join(),
    ).toContain("every sort group");
    expect(
      errorsFor({
        kind: "sort",
        alt: "a",
        prompt: "p",
        groups: ["X", "Y"],
        items: [...items.slice(1), { text: "e", group: 2 }],
      }).join(),
    ).toContain("group index");
  });

  test("sequence and explorer reject duplicates", () => {
    expect(
      errorsFor({ kind: "sequence", alt: "a", prompt: "p", steps: ["a", "b", "a"] }).join(),
    ).toContain("different");
    expect(
      errorsFor({
        kind: "explorer",
        alt: "a",
        prompt: "p",
        parts: [
          { name: "x", detail: "1" },
          { name: "x", detail: "2" },
          { name: "y", detail: "3" },
        ],
      }).join(),
    ).toContain("different");
  });
});

describe("helpers", () => {
  test("fillTemplate leaves unknown names alone", () => {
    expect(fillTemplate("{a} and {b}", { a: "1" })).toBe("1 and {b}");
  });
  test("stepsOf avoids float drift", () => {
    expect(stepsOf({ min: 0.1, max: 0.5, step: 0.1 })).toEqual([0.1, 0.2, 0.3, 0.4, 0.5]);
  });
});

describe("a heading set in capitals", () => {
  const drawn = (label: string) =>
    caseRuns(label)
      .map((r) => (r.own ? r.text : r.text.toUpperCase()))
      .join("");

  test("a formula, a symbol and a unit keep their own case", () => {
    expect(drawn("Chlorine with hot NaOH")).toBe("CHLORINE WITH HOT NaOH");
    expect(drawn("With SOCl₂, then HCl")).toBe("WITH SOCl₂, THEN HCl");
    expect(drawn("Fission of a C–Br bond")).toBe("FISSION OF A C–Br BOND");
    expect(drawn("Kp for aA(g) + bB(g)")).toBe("Kp FOR aA(g) + bB(g)");
    expect(drawn("pKa")).toBe("pKa");
    expect(drawn("β⁻ decay")).toBe("β⁻ DECAY");
    expect(drawn("mol/dm³ to g/dm³")).toBe("mol/dm³ TO g/dm³");
    expect(drawn("Displacement without v")).toBe("DISPLACEMENT WITHOUT v");
    expect(drawn("t-test")).toBe("t-TEST");
    expect(drawn("No a")).toBe("NO a");
  });

  test("words are still in capitals", () => {
    for (const s of ["Born–Haber cycle", "Copper(II) and a base", "E.m.f. of a coil", "Fick's law"])
      expect(drawn(s)).toBe(s.toUpperCase());
  });
});

describe("partClue", () => {
  test("a clue never prints its own answer", () => {
    const clue = (name: string, detail: string) => partClue({ name, detail });
    expect(clue("Starch", "Glucose is stored as insoluble starch.")).toBe(
      "Glucose is stored as insoluble ______.",
    );
    expect(clue("Base", "A, T, C or G. Pairs of bases hold the strands.")).toBe(
      "A, T, C or G. Pairs of ______ hold the strands.",
    );
    expect(clue("Rectum and anus", "The rectum stores faeces, which leave by the anus.")).toBe(
      "The ______ stores faeces, which leave by the ______.",
    );
  });

  test("any other clue is as the note wrote it", () => {
    for (const [name, detail] of [
      ["Central carbon", "The carbon atom the four other groups are bonded to."],
      ["Amine group (–NH₂)", "Loses H when a peptide bond forms."],
      ["Cell", "It stores the cellulose."],
      ["Ca²⁺ calcium", "Two Ca²⁺ ions bind to troponin."],
    ])
      expect(partClue({ name, detail })).toBe(detail);
  });
});

describe("small letters typed with _ or ^", () => {
  // What a student sees: ⌄ before a low run and ⌃ before a high one.
  const seen = (text: string) =>
    smallRuns(text)
      .map(
        (r) =>
          ({
            text: r.text,
            sub: `⌄${r.text}|`,
            sup: `⌃${r.text}|`,
            typed: "",
            standard: "⦵",
            particle: `[${r.text}]`,
            held: r.text,
          })[r.kind],
      )
      .join("");

  test("a label is drawn low, and stops at its own end", () => {
    expect(seen("N = nN_A")).toBe("N = nN⌄A|");
    expect(seen("c_rms = 500 m/s")).toBe("c⌄rms| = 500 m/s");
    expect(seen("A_OL(V₊ − V₋)")).toBe("A⌄OL|(V₊ − V₋)");
    expect(seen("I_Aω_A")).toBe("I⌄A|ω⌄A|");
    expect(seen("ν̄_μ and v_B²")).toBe("ν̄⌄μ| and v⌄B|²");
  });

  test("a power is drawn high, without its brackets", () => {
    expect(seen("k = Ae^(−Eₐ/RT)")).toBe("k = Ae⌃−Eₐ/RT|");
    expect(seen("10^((8 − 3 + 5) ÷ 5) pc")).toBe("10⌃(8 − 3 + 5) ÷ 5| pc");
    expect(seen("R = r₀A^⅓, and 5^1.4 = 9.5")).toBe("R = r₀A⌃⅓|, and 5⌃1.4| = 9.5");
  });

  test("a small letter with a character is drawn small as well, not left to another font", () => {
    expect(seen("Eₖ = ½mv²")).toBe("E⌄k| = ½mv²");
    expect(seen("vₘₐₓ and Rᵢₙ")).toBe("v⌄max| and R⌄in|");
    expect(seen("pVᵞ and vᵧ")).toBe("pV⌃γ| and v⌄y|");
    expect(seen("CₙH₂ₙ₊₂ and Mᵣ")).toBe("CₙH₂ₙ₊₂ and Mᵣ");
    expect(plainLetters("−Eₐ/RT")).toBe("−Ea/RT");
  });

  test("an energy change's letters are drawn low, and its standard sign as one", () => {
    expect(seen("ΔfH⦵(CO₂) and ΔLEH")).toBe("Δ⌄f|H⦵(CO₂) and Δ⌄LE|H");
    expect(seen("ΔSsystem + ΔSsurroundings")).toBe("ΔS⌄system| + ΔS⌄surroundings|");
    expect(seen("ΔG = −nEᶿcellF")).toBe("ΔG = −nE⦵⌄cell|F");
    for (const text of ["ΔH is negative", "TΔS", "ΔE = hf", "ΔpH = 0.5"])
      expect(smallRuns(text)).toEqual([{ text, kind: "text" }]);
  });

  test("a label's letters typed at full size are drawn low", () => {
    expect(seen("Kc, Kp and pKa")).toBe("K⌄c|, K⌄p| and pK⌄a|");
    expect(seen("Ksp, Kpc and Kstab")).toBe("K⌄sp|, K⌄pc| and K⌄stab|");
    expect(seen("Rf = 0.6, λt½ = ln 2")).toBe("R⌄f| = 0.6, λt⌄½| = ln 2");
    expect(seen("Vout ÷ Vin, then Vmax")).toBe("V⌄out| ÷ V⌄in|, then V⌄max|");
    expect(seen("ADP + Pi, not Pipette")).toBe("ADP + P⌄i|, not Pipette");
    for (const text of ["3 K", "½mv²", "Kr, Mr and Ar", "KCl", "Each Vein"])
      expect(smallRuns(text)).toEqual([{ text, kind: "text" }]);
  });

  test("a particle's two numbers are stacked", () => {
    expect(seen("¹₁p → ¹₀n + ⁰₊₁e + ⁰₀νₑ")).toBe("[¹₁]p → [¹₀]n + [⁰₊₁]e + [⁰₀]ν⌄e|");
    expect(seen("²³⁸₉₂U → ²³⁴₉₀Th + ⁴₂α")).toBe("²³⁸₉₂U → ²³⁴₉₀Th + [⁴₂]α");
    expect(seen("⁰₋₁X, x²₁")).toBe("[⁰₋₁]X, x²₁");
  });

  test("a gap to fill in, and what SciText draws, are left alone", () => {
    for (const text of [
      "called ______.",
      "a ____m wire",
      "ᴬ_ZY",
      "v²_max",
      "SO4^2-",
      "10^-3",
      "f(x)",
    ])
      expect(smallRuns(text)).toEqual([{ text, kind: "text" }]);
    expect(
      smallRuns("I₀e^(−μx)")
        .map((r) => r.text)
        .join(""),
    ).toBe("I₀e^(−μx)");
  });
});

describe("a value stays on one line", () => {
  /** Where a line can end, once the value is held. */
  const parts = (text: string) => holdTogether(text).split(" ");

  test("a number keeps its unit, however the unit is written", () => {
    expect(parts("Use 720 cm³ of gas")).toEqual(["Use", "720\u00a0cm³", "of", "gas"]);
    expect(parts("at 0.150 mol/dm³ now")[1]).toBe("0.150\u00a0mol/dm³");
    expect(parts("is 8.31 J mol⁻¹ K⁻¹ here")[1]).toBe("8.31\u00a0J\u00a0mol⁻¹\u00a0K⁻¹");
    expect(parts("a mass of **12** g")[3]).toBe("**12**\u00a0g");
    expect(parts("a 30 \u00b5m cell")[1]).toBe("30\u00a0\u00b5m");
    expect(parts("4200 J/kg °C")).toEqual(["4200\u00a0J/kg\u00a0°C"]);
    expect(parts("in J/(kg °C)")[1]).toBe("J/(kg\u00a0°C)");
    expect(parts("18.0 counts/s")).toEqual(["18.0\u00a0counts/s"]);
    expect(parts("12 kg m/s east")).toEqual(["12\u00a0kg\u00a0m/s", "east"]);
    expect(parts("in kg m² s⁻²")[1]).toBe("kg\u00a0m²\u00a0s⁻²");
    expect(parts("6.63 × 10⁻³⁴ J s")).toEqual(["6.63\u00a0×\u00a010⁻³⁴\u00a0J\u00a0s"]);
  });

  test("so do standard form, a ratio, a long number and a symbol with its value", () => {
    expect(parts("6.02 × 10²³ atoms")[0]).toBe("6.02\u00a0×\u00a010²³");
    expect(parts("a 1 : 1.5 ratio")[1]).toBe("1\u00a0:\u00a01.5");
    expect(parts("24 000 cm³")).toEqual(["24\u00a0000\u00a0cm³"]);
    expect(parts("(Aᵣ = 32)")).toEqual(["(Aᵣ\u00a0=\u00a032)"]);
    expect(parts("C=C **612**")).toEqual(["C=C\u00a0**612**"]);
    expect(parts("so θ = **30°** to")).toEqual(["so", "θ\u00a0=\u00a0**30°**", "to"]);
    expect(parts("λ = **6.3** × 10⁻⁷ m")).toEqual(["λ", "=", "**6.3**\u00a0×\u00a010⁻⁷\u00a0m"]);
    expect(parts("ΔH = +**178** kJ")[0]).toBe("ΔH\u00a0=\u00a0+**178**\u00a0kJ");
    expect(holdTogether("Br⁻(aq)")).toBe("Br⁻\u2060(aq)");
    expect(parts("C–H 413, O=O 498")).toEqual(["C–H\u00a0413,", "O=O\u00a0498"]);
    expect(parts("n = sin i ÷ sin r")).toEqual(["n\u00a0=\u00a0sin\u00a0i", "÷", "sin\u00a0r"]);
    expect(parts("Use F = ma, then")).toEqual(["Use", "F\u00a0=\u00a0ma,", "then"]);
    expect(parts("**Kw** = [H⁺][OH⁻]")).toEqual(["**Kw**\u00a0=\u00a0[H⁺][OH⁻]"]);
    expect(parts("p = F ÷ A, or Q = heat")[0]).toBe("p");
    expect(parts("E = (3.0 × 10⁸)²")[0]).toBe("E");
    expect(parts("d sin θ = nλ")).toEqual(["d", "sin\u00a0θ", "=", "nλ"]);
    expect(parts("F cos 30° or ln **k₂**")).toEqual(["F", "cos\u00a030°", "or", "ln\u00a0**k₂**"]);
    expect(parts("pH **13** or pH 7")).toEqual(["pH\u00a0**13**", "or", "pH\u00a07"]);
    expect(parts("Group 2 at m/z 43")).toEqual(["Group\u00a02", "at", "m/z\u00a043"]);
    expect(parts("60–70 atm")).toEqual(["60–\u206070\u00a0atm"]);
    expect(parts("(0, 0) to (0.70, −1.2)")).toEqual(["(0,\u00a00)", "to", "(0.70,\u00a0−1.2)"]);
    expect(parts("(8 − 2) ÷ (3² + 4²)")).toEqual(["(8\u00a0−\u00a02)", "÷", "(3²\u00a0+\u00a04²)"]);
    expect(parts("one group 3 cm wide")).toEqual(["one", "group", "3\u00a0cm", "wide"]);
  });

  test("a bond, a group, an isotope and a letter with its word are held, with nothing typed in", () => {
    const held = (text: string) =>
      smallRuns(holdTogether(text))
        .filter((r) => r.kind === "held")
        .map((r) => r.text);
    expect(held("the C–H bond, R–O–H and C–Br 290")).toEqual(["C–H", "R–O–H", "C–Br"]);
    expect(held("the –OH group (–COOH), –NH₂")).toEqual(["–OH", "–COOH", "–NH₂"]);
    expect(held("the C–OH carbon, R–NH₂ or GC–MS")).toEqual(["C–OH", "R–NH₂", "GC–MS"]);
    expect(held("carbon-14, Cl-37 and U-235")).toEqual(["carbon-14", "Cl-37", "U-235"]);
    expect(held("S-waves, β-glucose, an I-V graph")).toEqual(["S-waves", "β-glucose", "I-V"]);
    // A name parts only before a number, and an ending keeps its hyphen.
    expect(held("2,3-dibromobutane, propan-1-ol")).toEqual(["3-d", "1-o"]);
    expect(held("ethane-1,2-diol and an N-methyl amide")).toEqual(["2-d", "N-methyl"]);
    expect(held("the ending is -one (not -al)")).toEqual(["-o", "-a"]);
    for (const s of [
      "CH₃–CH₂–CH₃",
      "the Born–Haber cycle",
      "Biuret – heat it",
      "days 2–3",
      "–NH–(CH₂)₃CO–",
      "–COO⁻",
      "NaOOC–R–COONa",
      "x – y",
    ])
      expect(held(s)).toEqual([]);
    expect(holdTogether("an H-bond and Cl-37")).toBe("an H-bond and Cl-37");
  });

  test("a number of five figures or more is spaced in threes", () => {
    expect(holdTogether("21000 ÷ 35")).toBe("21\u00a0000 ÷ 35");
    expect(holdTogether("= **1234567** cells")).toBe("= **1\u00a0234\u00a0567** cells");
    expect(holdTogether("−212300.5 J")).toBe("−212\u00a0300.5\u00a0J");
    for (const s of ["7500", "1859", "0.00012345", "3.14159", "9999.123456"])
      expect(holdTogether(s)).toBe(s);
  });

  test("a line can still end between words, and in a sum", () => {
    for (const s of [
      "8 atoms of 3 kinds",
      "2 metals",
      "moles = 4 ÷ 2",
      "3 × 24 = 72",
      "2 C₆H₆",
      "propan-1-ol",
      "N-ethylbutanamide",
      "the mass in kg must be known",
      "a C–C bond",
      "heat in °C",
      "the log phase",
    ])
      expect(holdTogether(s)).toBe(s);
  });

  test("bold runs are still found", () => {
    expect(inlineRuns("Add **25 cm³** of acid")).toEqual([
      { text: "Add ", bold: false },
      { text: "25\u00a0cm³", bold: true },
      { text: " of acid", bold: false },
    ]);
  });
});

describe("a student reads the layer for their own course", () => {
  test("board and level give the layer key", () => {
    expect(noteLayerFor("edexcel", "gcse")).toBe("edexcel");
    expect(noteLayerFor("edexcel", "igcse")).toBe("edexcel_igcse");
    expect(noteLayerFor("cambridge", "igcse")).toBe("cambridge_igcse");
    expect(noteLayerFor("aqa", "gcse_trilogy")).toBe("aqa");
    expect(noteLayerFor("cambridge", "gcse")).toBeUndefined();
    expect(noteLayerFor("oxford_aqa", "igcse")).toBeUndefined();
    expect(noteLayerFor(undefined, "igcse")).toBeUndefined();
    expect(noteLayerFor("ocr", "alevel")).toBe("ocr_alevel");
    expect(noteLayerFor("cambridge", "alevel")).toBe("cambridge_alevel");
    expect(noteLayerFor("oxford_aqa", "alevel")).toBeUndefined();
  });

  test("a student reads their own layer or none, never another board's", () => {
    expect(pickNoteLayer(["cambridge_igcse", "edexcel_igcse"], "edexcel_igcse", "igcse")).toBe(
      "edexcel_igcse",
    );
    expect(pickNoteLayer(["aqa", "cambridge_igcse"], "edexcel_igcse", "igcse")).toBeUndefined();
    expect(pickNoteLayer(["aqa", "ocr_alevel"], "aqa_alevel", "alevel")).toBeUndefined();
    expect(pickNoteLayer(["aqa"], "cambridge_igcse", "igcse")).toBeUndefined();
    // A board notes have no layer for at all (OxfordAQA) still sits the subject.
    expect(pickNoteLayer(["cambridge_igcse"], undefined, "igcse", true)).toBeUndefined();
  });

  test("a reader with no course falls back within the level, never across it", () => {
    expect(pickNoteLayer(["aqa", "edexcel_igcse"], undefined, "gcse")).toBe("aqa");
    expect(pickNoteLayer(["aqa", "edexcel_igcse"], undefined, "igcse")).toBe("edexcel_igcse");
    expect(pickNoteLayer(["aqa", "ocr_alevel"], undefined, "gcse")).toBe("aqa");
    expect(pickNoteLayer(["aqa"], undefined, "alevel")).toBeUndefined();
  });

  test("IGCSE layers validate", () => {
    const n = {
      ...noteWith({ kind: "flow", alt: "a", steps: ["a", "b"] }),
      boards: {
        cambridge_igcse: { spec_codes: ["CAIE 1.1.1"] },
        edexcel_igcse: { spec_codes: ["IGCSE 1.1"] },
      },
    };
    expect(validateNote(n)).toEqual([]);
  });

  test("A-level layers validate", () => {
    const n = {
      ...noteWith({ kind: "flow", alt: "a", steps: ["a", "b"] }),
      boards: {
        aqa_alevel: { spec_codes: ["AQA 3.1.1"] },
        cambridge_alevel: { spec_codes: ["CAIE 1.1"] },
      },
    };
    expect(validateNote(n)).toEqual([]);
  });
});

describe("a worked answer shows its unit once", () => {
  const v = { m: "0.2", answer: "226000 J" };
  const fill = (line: string, unit?: string) => fillWorking(line, v, "226000", unit);

  test("a line that writes the unit gets the bare number", () => {
    expect(fill("E = {answer} J", "J")).toBe("E = 226000 J");
    expect(fill("E = **{answer} J**", "J")).toBe("E = **226000 J**");
    expect(fill("efficiency = {answer}%", "%")).toBe("efficiency = 226000%");
    expect(fill("Magnification = ×{answer}", "×")).toBe("Magnification = ×226000");
    expect(fill("= **{answer} × 10²³**", "× 10²³ atoms")).toBe("= **226000 × 10²³**");
  });

  test("a line without the unit gets it added", () => {
    expect(fill("Real length = **{answer}**", "µm")).toBe("Real length = **226000 J**");
    expect(fill("Divide by 2 to get the mean: {answer}", "cm³")).toBe(
      "Divide by 2 to get the mean: 226000 J",
    );
    expect(fill("{answer}")).toBe("226000 J");
  });

  test("a word that only starts like the unit is not the unit", () => {
    expect(fill("{answer} gives the mass", "g")).toBe("226000 J gives the mass");
  });
});

describe("steps that may come in either order", () => {
  test("a swap inside a free run is right, outside it is wrong", () => {
    expect(sequencePlaces([0, 2, 1, 3], [[1, 2]])).toEqual([true, true, true, true]);
    expect(sequencePlaces([0, 2, 1, 3])).toEqual([true, false, false, true]);
    expect(sequencePlaces([1, 0, 2, 3], [[2, 3]])).toEqual([false, false, true, true]);
  });

  test("free runs are checked", () => {
    const base = { kind: "sequence", alt: "a", prompt: "p", steps: ["a", "b", "c", "d"] };
    expect(errorsFor({ ...base, free: [[1, 2]] })).toEqual([]);
    expect(errorsFor({ ...base, free: [[2, 1]] }).join()).toContain("free must be");
    expect(
      errorsFor({
        ...base,
        free: [
          [0, 2],
          [2, 3],
        ],
      }).join(),
    ).toContain("free must be");
    expect(errorsFor({ ...base, free: [[0, 3]] }).join()).toContain("can't cover every step");
  });
});

describe("a cold enzyme is slow, not denatured", () => {
  const slider = (unit: string, label: string): SliderDiagram => ({
    kind: "slider",
    alt: "a",
    inputs: [{ id: "T", label, unit, min: 0, max: 70, step: 5, value: 37 }],
    outputs: [{ label: "Rate", formula: "T" }],
    scene: { kind: "enzyme", condition: "T", optimum: 37, denatures_at: 17 },
  });
  const scene = (d: SliderDiagram) => d.scene as Parameters<typeof enzymeFactor>[1];

  test("a °C or temperature slider counts as temperature, anything else as pH", () => {
    const t = slider("°C", "Temperature");
    expect(enzymeFactor(t, scene(t))).toBe("temperature");
    const p = slider("", "pH");
    expect(enzymeFactor(p, scene(p))).toBe("ph");
    expect(enzymeFactor(p, { ...scene(p), factor: "temperature" })).toBe("temperature");
  });

  test("factor is checked", () => {
    const t = slider("°C", "Temperature");
    expect(errorsFor(t)).toEqual([]);
    expect(
      errorsFor({ ...t, scene: { ...scene(t), factor: "heat" } } as unknown as NoteDiagram).join(),
    ).toContain("factor must be temperature or ph");
  });
});

describe("an equation's arrows each find their part once", () => {
  const withEquation = (eq: Record<string, unknown>) =>
    validateNote({
      ...noteWith({ kind: "figure", alt: "a", brief: { kind: "x" } } as NoteDiagram),
      sections: [{ heading: "A", blocks: [{ type: "equation", ...eq }] }],
    });

  test("arrowSpan finds the part, inside its stretch when one is given", () => {
    expect(arrowSpan("2H₂O", { point: "₂" })).toEqual({ start: 2, end: 3 });
    expect(arrowSpan("2H₂ + O₂ → 2H₂O", { point: "₂", in: "2H₂O" })).toEqual({
      start: 13,
      end: 14,
    });
    expect(arrowSpan("Kc = [C]ᶜ / [A]ᵃ", { point: "[C]" })).toEqual({ start: 5, end: 8 });
  });

  test("a part found twice, or not at all, is refused with the reason", () => {
    expect(arrowSpan("2H₂ + O₂ → 2H₂O", { point: "₂" })).toEqual({
      problem:
        '"₂" is in the formula 3 times; give "in" a stretch of the formula around it that is found once',
    });
    expect(arrowSpan("2H₂O", { point: "₃" })).toEqual({
      problem: '"₃" is not in the formula "2H₂O"',
    });
    expect(arrowSpan("H₂O₂", { point: "₂", in: "H₂O₂" })).toEqual({
      problem: '"₂" is in "H₂O₂" 2 times; "in" must hold it once',
    });
  });

  test("a good box passes; long labels, clashes and a long where list don't", () => {
    const good = {
      formula: "2H₂O",
      arrows: [
        { point: "2", in: "2H", label: "Balancing number: you can change it" },
        { point: "₂", label: "Part of the formula: never change it" },
      ],
    };
    expect(withEquation(good)).toEqual([]);
    expect(
      withEquation({
        ...good,
        arrows: [
          { point: "2", in: "2H", label: "a label that runs on far longer than seven words" },
        ],
      }).join(),
    ).toContain("too long");
    expect(
      withEquation({
        ...good,
        arrows: [
          { point: "2H", label: "Two waters" },
          { point: "H", label: "Hydrogen" },
        ],
      }).join(),
    ).toContain("same characters as arrows[0]");
    expect(withEquation({ ...good, where: ["one", "two", "three"] }).join()).toContain(
      'at most 2 "where" lines',
    );
    expect(withEquation({ ...good, arrows: [] }).join()).toContain("needs 1–4 arrows");
  });
});
