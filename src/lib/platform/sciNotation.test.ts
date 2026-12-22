import { describe, expect, test } from "bun:test";
import {
  concentrationFractions,
  insertSymbol,
  sciRuns,
  scriptTyped,
  toSciNotation,
  toSciNotationTogether,
  toggleScript,
} from "./sciNotation";

const cases = (pairs: [string, string][]) => {
  for (const [input, want] of pairs) expect(toSciNotation(input)).toBe(want);
};

describe("toSciNotation", () => {
  test("formulas take small counts", () => {
    cases([
      ["Cl2", "Cl₂"],
      ["H2O", "H₂O"],
      ["CaCO3", "CaCO₃"],
      ["Al2(SO4)3", "Al₂(SO₄)₃"],
      ["(NH4)2SO4", "(NH₄)₂SO₄"],
      ["C2H4 and (C2H4)n", "C₂H₄ and (C₂H₄)n"],
      ["CH3CH2OH", "CH₃CH₂OH"],
      ["C60", "C₆₀"],
      ["C10H22", "C₁₀H₂₂"],
      ["Mg2O and MgO2", "Mg₂O and MgO₂"],
    ]);
  });

  test("coefficients and state symbols stay full size", () => {
    cases([
      ["2H2 + O2 -> 2H2O", "2H₂ + O₂ → 2H₂O"],
      ["2Cl", "2Cl"],
      ["NaCl(aq) + AgNO3(aq)", "NaCl(aq) + AgNO₃(aq)"],
      ["CO2(g)", "CO₂(g)"],
      ["CuSO4.xH2O and Na2SO4.7H2O", "CuSO₄.xH₂O and Na₂SO₄.7H₂O"],
      ["Mr [Fe2O3] = 160", "Mr [Fe₂O₃] = 160"],
    ]);
  });

  test("ions take a raised charge", () => {
    cases([
      ["Mg2+ and O2-.", "Mg²⁺ and O²⁻."],
      ["Al3+", "Al³⁺"],
      ["Na+, Cl- and H+", "Na⁺, Cl⁻ and H⁺"],
      ["OH-", "OH⁻"],
      ["NO3-", "NO₃⁻"],
      ["NH4+", "NH₄⁺"],
      ["SO4^2-", "SO₄²⁻"],
      ["SO42- and PO43-", "SO₄²⁻ and PO₄³⁻"],
      ["SO42– and O2– (en dashes)", "SO₄²⁻ and O²⁻ (en dashes)"],
      ["Cr2O72–", "Cr₂O₇²⁻"],
      ["2H+ + 2e– → H2", "2H⁺ + 2e⁻ → H₂"],
      ["Fe^{3+}", "Fe³⁺"],
      ["Cu2+ + 2e- -> Cu", "Cu²⁺ + 2e⁻ → Cu"],
    ]);
  });

  test("brackets around a formula are not part of it", () => {
    cases([
      ["ammonia (NH3) gas", "ammonia (NH₃) gas"],
      ["(NH3, a base)", "(NH₃, a base)"],
      ["methane, CH4.", "methane, CH₄."],
    ]);
  });

  test("units and powers", () => {
    cases([
      ["25 cm3 of acid", "25 cm³ of acid"],
      ["0.1 mol/dm3", "0.1 mol/dm³"],
      ["0.1 mol dm-3", "0.1 mol dm⁻³"],
      ["9.8 m/s2", "9.8 m/s²"],
      ["9.8 m s-2", "9.8 m s⁻²"],
      ["1000 kg m-3", "1000 kg m⁻³"],
      ["4200 J kg-1 K-1", "4200 J kg⁻¹ K⁻¹"],
      ["an area of 5 m2", "an area of 5 m²"],
      ["x^2 + y^2", "x² + y²"],
      ["3.0 x 10^8 m/s", "3.0 × 10⁸ m/s"],
      ["2.5 x 10-3 m", "2.5 × 10⁻³ m"],
      ["heated to 25 oC", "heated to 25 °C"],
    ]);
  });

  test("leaves look-alikes alone", () => {
    cases([
      ["Question 2", "Question 2"],
      ["AO1 and AO2", "AO1 and AO2"],
      ["H1N1 flu", "H1N1 flu"],
      ["forces F1 and F2", "forces F1 and F2"],
      ["V2 = (N2/N1) × V1", "V2 = (N2/N1) × V1"],
      ["[B2] speed decreases", "[B2] speed decreases"],
      ["Year 11 in KS4", "Year 11 in KS4"],
      ["set B2 and vitamin B12", "set B2 and vitamin B12"],
      ["masses m1 and m2", "masses m1 and m2"],
      ["v2 = u2 + 2as", "v2 = u2 + 2as"],
      ["Ar = 12 and Mr = 44", "Ar = 12 and Mr = 44"],
      ["A-level, a B+ grade", "A-level, a B+ grade"],
      ["CO2-rich air", "CO₂-rich air"],
      ["SPF30", "SPF30"],
      ["see you F2F, B2B or P2P", "see you F2F, B2B or P2P"],
      ["between 2-3 days", "between 2-3 days"],
    ]);
  });

  test("wrong answers are written like the right one", () => {
    expect(
      toSciNotationTogether(["Which is chlorine gas, Cl2?", "Cl", "Cl2", "Cl3", "2Cl"]),
    ).toEqual(["Which is chlorine gas, Cl₂?", "Cl", "Cl₂", "Cl₃", "2Cl"]);
    expect(toSciNotationTogether(["Fe2", "Fe2+", "2Fe+"])).toEqual(["Fe₂", "Fe²⁺", "2Fe⁺"]);
    expect(toSciNotation("Cl3", "Cl₂ is a gas")).toBe("Cl₃");
    expect(toSciNotation("Cl3")).toBe("Cl3");
  });

  test("acids and esters, whose COO has two oxygens side by side", () => {
    cases([
      ["CH3COOH", "CH₃COOH"],
      ["2CH3COOH + Na2CO3 -> 2CH3COONa", "2CH₃COOH + Na₂CO₃ → 2CH₃COONa"],
      ["HCOOC3H7 and CH3CH2COO–", "HCOOC₃H₇ and CH₃CH₂COO⁻"],
      ["Pb(CH3COO)2", "Pb(CH₃COO)₂"],
    ]);
  });

  test("state symbols still to be filled in, and marks, stay full size", () => {
    cases([
      ["H2O(___) + CO2(___)", "H₂O(___) + CO₂(___)"],
      ["ZnCl2( ) + H2O( )", "ZnCl₂( ) + H₂O( )"],
      ["CaCO3(s) → CO2(x)", "CaCO₃(s) → CO₂(x)"],
      ["M1 HNO3(1)", "M1 HNO₃(1)"],
    ]);
  });

  test("general formulas", () => {
    cases([
      ["Alkanes are CnH2n+2", "Alkanes are CₙH₂ₙ₊₂"],
      ["alkenes CnH2n, alcohols CnH2n+1OH", "alkenes CₙH₂ₙ, alcohols CₙH₂ₙ₊₁OH"],
      ["C8H18 → C2H4 + CxH14", "C₈H₁₈ → C₂H₄ + CₓH₁₄"],
    ]);
  });

  test("an unknown element's stand-in", () => {
    cases([
      ["X2CO3 and XO3", "X₂CO₃ and XO₃"],
      ["MSO4(aq) and A(NO3)2", "MSO₄(aq) and A(NO₃)₂"],
      ["the ion X2+", "the ion X²⁺"],
      ["labels X2 and MP3", "labels X2 and MP3"],
    ]);
  });

  test("molecules that need chemistry nearby to be read as one", () => {
    cases([
      ["Recall I2 = P / R", "Recall I2 = P / R"],
      ["P = I2/R", "P = I2/R"],
      ["iodine, I2, is a solid", "iodine, I₂, is a solid"],
      ["H2(g) + I2(g) ⇌ 2HI(g)", "H₂(g) + I₂(g) ⇌ 2HI(g)"],
      ["phosphorus, P4", "phosphorus, P₄"],
      ["Al + F2 -> AlF3", "Al + F₂ → AlF₃"],
    ]);
  });

  test("codes, labels and bonds are not formulas or charges", () => {
    cases([
      ["OCR C6.2b and OCR P4.1a", "OCR C6.2b and OCR P4.1a"],
      ["P1V1 = P2V2", "P1V1 = P2V2"],
      ["–CH₂–CHCl–", "–CH₂–CHCl–"],
      ["[–NHCH₂CO–]ₙ", "[–NHCH₂CO–]ₙ"],
      ["Na+ and Cl–", "Na⁺ and Cl⁻"],
      ["CuSO4.5H2O", "CuSO₄.5H₂O"],
    ]);
  });

  test("more units", () => {
    cases([
      ["2.3 × 10⁴ m3 of air", "2.3 × 10⁴ m³ of air"],
      ["Area = ___ m2", "Area = ___ m²"],
      ["4 m / s2", "4 m / s²"],
      ["rate (s-1)", "rate (s⁻¹)"],
      ["in cm³ s–1", "in cm³ s⁻¹"],
      ["kg ms-2", "kg ms⁻²"],
      ["cm³.min-1", "cm³.min⁻¹"],
      ["Area (m2)", "Area (m²)"],
      ["Answer (A-2)", "Answer (A-2)"],
    ]);
  });

  test("micrometres however they were typed, and per degree", () => {
    cases([
      ["20 um", "20 μm"],
      ["20um", "20μm"],
      ["5 um2", "5 μm²"],
      ["20 \u00b5m", "20 μm"],
      ["5 \u00b5m2", "5 μm²"],
      ["4200 J kg-1 oC-1", "4200 J kg⁻¹ °C⁻¹"],
      ["J/kg/°C-1", "J/kg/°C⁻¹"],
      ["um, I think 4 umbrellas", "um, I think 4 umbrellas"],
      ["medium", "medium"],
    ]);
  });

  test("a charge typed after a space", () => {
    cases([
      ["OH⁻ and SO₄ 2-", "OH⁻ and SO₄²⁻"],
      ["aluminium / Al 3+", "aluminium / Al³⁺"],
      ["brick red for Ca(2+) ions", "brick red for Ca(2+) ions"],
      ["For 3+ take away 3. A 2− ion", "For 3+ take away 3. A 2− ion"],
    ]);
  });

  test("is safe to run twice", () => {
    const once = toSciNotation("Al2(SO4)3, Mg2+, 25 cm3, 10^-3, SO4^2-");
    expect(toSciNotation(once)).toBe(once);
  });

  test("arrows take one space each side, however they were typed", () => {
    cases([
      ["O2->2MgO", "O₂ → 2MgO"],
      ["A  --->  B", "A → B"],
      ["N2 + 3H2 <=> 2NH3", "N₂ + 3H₂ ⇌ 2NH₃"],
      ["a -> -> b", "a →  → b"],
      ["a- -> b", "a- → b"],
      ["x <-> y", "x < → y"],
    ]);
  });

  test("a long run of spaces or line breaks is read in a moment", () => {
    // Each used to take seconds: the arrow patterns were tried from every space.
    for (const run of [" ", "\n", "-"]) {
      const text = `a${run.repeat(100_000)}b`;
      const started = performance.now();
      toSciNotation(text);
      expect(performance.now() - started).toBeLessThan(1_000);
    }
  });
});

describe("sciRuns", () => {
  test("splits small figures into their own runs, as ordinary characters", () => {
    expect(sciRuns("SO4^2-")).toEqual([
      { text: "SO", kind: "text" },
      { text: "4", kind: "sub" },
      { text: "2−", kind: "sup" },
    ]);
  });

  test("genetics letters (Iᴬ, Xʰ) are drawn small in the text's own face", () => {
    expect(sciRuns("IᴬIᴮ and Xʰ")).toEqual([
      { text: "I", kind: "text" },
      { text: "A", kind: "sup" },
      { text: "I", kind: "text" },
      { text: "B", kind: "sup" },
      { text: " and X", kind: "text" },
      { text: "h", kind: "sup" },
    ]);
  });

  test("the x² button still types ordinary capitals", () => {
    expect(scriptTyped("I", "IA", 2, "sup").value).toBe("IA");
  });

  test("a label written with _ after a raised one is drawn low (no small capital Z exists)", () => {
    expect(sciRuns("⁹⁰₃₈Sr → ᴬ_ZY + ᴮ_CX")).toEqual([
      { text: "90", kind: "sup" },
      { text: "38", kind: "sub" },
      { text: "Sr → ", kind: "text" },
      { text: "A", kind: "sup" },
      { text: "Z", kind: "sub" },
      { text: "Y + ", kind: "text" },
      { text: "B", kind: "sup" },
      { text: "C", kind: "sub" },
      { text: "X", kind: "text" },
    ]);
    // Typed with ^ too, and a nuclide sits against its symbol.
    expect(sciRuns("in the form ^A_Z X")).toEqual([
      { text: "in the form ", kind: "text" },
      { text: "A", kind: "sup" },
      { text: "Z", kind: "sub" },
      { text: "X", kind: "text" },
    ]);
    expect(sciRuns("²⁰⁶_X Pb")).toEqual([
      { text: "206", kind: "sup" },
      { text: "X", kind: "sub" },
      { text: "Pb", kind: "text" },
    ]);
    // Physics labels: v²_B − v²_A, ½mv²_max.
    expect(sciRuns("v²_B − v²_max")).toEqual([
      { text: "v", kind: "text" },
      { text: "2", kind: "sup" },
      { text: "B", kind: "sub" },
      { text: " − v", kind: "text" },
      { text: "2", kind: "sup" },
      { text: "max", kind: "sub" },
    ]);
    // The forms the question writer is told to use survive the tidy before
    // saving, and draw as nuclides.
    const told = "²³⁸₉₂U → ^234_ZTh + ^A_92U + ^A_ZY";
    expect(toSciNotation(told)).toBe(told);
    expect(sciRuns(told)).toEqual([
      { text: "238", kind: "sup" },
      { text: "92", kind: "sub" },
      { text: "U → ", kind: "text" },
      { text: "234", kind: "sup" },
      { text: "Z", kind: "sub" },
      { text: "Th + ", kind: "text" },
      { text: "A", kind: "sup" },
      { text: "92", kind: "sub" },
      { text: "U + ", kind: "text" },
      { text: "A", kind: "sup" },
      { text: "Z", kind: "sub" },
      { text: "Y", kind: "text" },
    ]);
    // A word's underscore, and a lone ^ letter, are left as typed.
    expect(sciRuns("E_k and file_name and x^A")).toEqual([
      { text: "E", kind: "text" },
      { text: "k", kind: "sub" },
      { text: " and file_name and x^A", kind: "text" },
    ]);
  });

  test("a label written with _ after a symbol is drawn low: K_c, M_r, pK_a, ∆_rH", () => {
    const low = (text: string) =>
      sciRuns(text)
        .map((r) => (r.kind === "sub" ? `{${r.text}}` : r.text))
        .join("");
    expect(low("The equilibrium constant is K_c = [C] / [A].")).toBe(
      "The equilibrium constant is K{c} = [C] / [A].",
    );
    expect(low("(M_r): 58.5, (A_r): 12, pK_a, K_sp, R_f, K_{c}")).toBe(
      "(M{r}): 58.5, (A{r}): 12, pK{a}, K{sp}, R{f}, K{c}",
    );
    expect(low("∆_rH, Σ∆_fH(reactants), ΔH_lattᶿ, ΔS_system, ∆_vapH")).toBe(
      "∆{r}H, Σ∆{f}H(reactants), ΔH{latt}ᶿ, ΔS{system}, ∆{vap}H",
    );
    expect(low("E_cell, E_k(max), L_Sun, E_Cu, I_DSS, S_N1, TeF_x, t_½, V_∞")).toBe(
      "E{cell}, E{k}(max), L{Sun}, E{Cu}, I{DSS}, S{N}1, TeF{x}, t{½}, V{∞}",
    );
    expect(low("r_s and c_rms (θ_R)")).toBe("r{s} and c{rms} (θ{R})");
    // Blanks, words and addresses keep every underscore.
    for (const kept of [
      "H2O(___) and ______ and C9H___",
      "my_file, file_name, snake_case, README_FILE",
      "j_smith@school.org and a_b.txt",
    ])
      expect(low(kept).replace(/[^_]/g, "")).toBe(kept.replace(/[^_]/g, ""));
    expect(low("my_file, README_FILE")).toBe("my_file, README_FILE");
  });

  test("plain text is one run", () => {
    expect(sciRuns("Left blank")).toEqual([{ text: "Left blank", kind: "text" }]);
    expect(sciRuns("")).toEqual([]);
  });

  test("relative masses take a small r, drawn in the text's own face", () => {
    expect(sciRuns("Mᵣ of NaCl = 58.5")).toEqual([
      { text: "M", kind: "text" },
      { text: "r", kind: "sub" },
      { text: " of NaCl = 58.5", kind: "text" },
    ]);
    // Only drawn small where it is stored small: an ordinary r is left alone.
    expect(sciRuns("Ar = 12")).toEqual([{ text: "Ar = 12", kind: "text" }]);
  });
});

describe("concentrationFractions", () => {
  /** Each fraction as {top|bottom}, so a case reads as one line. */
  const stacked = (text: string) =>
    concentrationFractions(toSciNotation(text))
      .map((p) => (p.kind === "text" ? p.text : `{${p.top}|${p.bottom}}`))
      .join("");

  test("a K expression is stacked, as exam papers print it", () => {
    expect(stacked("is K_c = [[Fe(SCN)]²⁺] / ([Fe³⁺][SCN⁻]).")).toBe(
      "is K_c = {[[Fe(SCN)]²⁺]|[Fe³⁺][SCN⁻]}.",
    );
    expect(stacked("Kc = [NH₃]² ÷ ([N₂][H₂]³). The units")).toBe(
      "Kc = {[NH₃]²|[N₂][H₂]³}. The units",
    );
    expect(stacked("K_c = [FeSCN²⁺(aq)] / ([Fe³⁺(aq)] × [SCN⁻(aq)])")).toBe(
      "K_c = {[FeSCN²⁺(aq)]|[Fe³⁺(aq)] × [SCN⁻(aq)]}",
    );
    expect(stacked("K_a = [CH₃COO⁻ ][H⁺ ] / [CH₃COOH]")).toBe("K_a = {[CH₃COO⁻ ][H⁺ ]|[CH₃COOH]}");
    expect(stacked("Kc = [C]ᶜ[D]ᵈ / ([A]ᵃ[B]ᵇ)")).toBe("Kc = {[C]ᶜ[D]ᵈ|[A]ᵃ[B]ᵇ}");
    // Typed powers are tidied first.
    expect(stacked("Kc = [NH3]^2/([N2][H2]^3)")).toBe("Kc = {[NH₃]²|[N₂][H₂]³}");
    // The sum after it is left as written.
    expect(stacked("The ratio = [HI]² / ([H₂][I₂]) = 0.64 / 0.010 = 64.")).toBe(
      "The ratio = {[HI]²|[H₂][I₂]} = 0.64 / 0.010 = 64.",
    );
  });

  test("keeps what was written between and after the halves", () => {
    expect(concentrationFractions("[A] / ([B][C]) and [D]÷[E]")).toEqual([
      { kind: "fraction", top: "[A]", bottom: "[B][C]", over: " / (", close: ")" },
      { kind: "text", text: " and " },
      { kind: "fraction", top: "[D]", bottom: "[E]", over: "÷", close: "" },
    ]);
  });

  test("anything that is not concentrations over concentrations is left as written", () => {
    for (const kept of [
      "0.64 / 0.010 = 64",
      "Award [1] / [2] marks",
      "pH = −log[H⁺] / 2",
      "([A][B])² / [C]",
      "[A] / ([B][C])²",
      "rate = k[A] and mol / dm³",
      "x[A] / [B]",
    ])
      expect(concentrationFractions(kept)).toEqual([{ kind: "text", text: kept }]);
  });
});

describe("toggleScript", () => {
  test("makes a selection small, and a second press undoes it", () => {
    const once = toggleScript("x 10-3", 4, 6, "sup");
    expect(once.value).toBe("x 10⁻³");
    expect(toggleScript(once.value, once.start, once.end, "sup").value).toBe("x 10-3");
    expect(toggleScript("C6H12O6", 0, 7, "sub").value).toBe("C₆H₁₂O₆");
  });

  test("switches a selection between subscript and superscript", () => {
    expect(toggleScript("Mg₂", 2, 3, "sup").value).toBe("Mg²");
  });

  test("with nothing selected it changes nothing: the button holds on instead", () => {
    expect(toggleScript("H2", 2, 2, "sub")).toEqual({ value: "H2", start: 2, end: 2 });
  });
});

describe("scriptTyped", () => {
  test("what is typed while the button is on comes out small", () => {
    expect(scriptTyped("Mg", "Mg2", 3, "sup")).toEqual({ value: "Mg²", done: false });
    expect(scriptTyped("Mg²", "Mg²+", 4, "sup")).toEqual({ value: "Mg²⁺", done: false });
    expect(scriptTyped("H₂", "H₂2", 3, "sub")).toEqual({ value: "H₂₂", done: false });
  });

  test("letters with no small form stay ordinary, so a whole formula can be typed", () => {
    expect(scriptTyped("", "C6H12O6", 7, "sub").value).toBe("C₆H₁₂O₆");
  });

  test("a space lets go, and stays ordinary itself", () => {
    expect(scriptTyped("10⁻³", "10⁻³ m", 6, "sup")).toEqual({ value: "10⁻³ m", done: true });
    expect(scriptTyped("x 10", "x 10-3 m", 8, "sup")).toEqual({ value: "x 10⁻³ m", done: true });
  });

  test("typing in the middle leaves the rest of the answer alone", () => {
    expect(scriptTyped("H O is water", "H2O is water", 2, "sub")).toEqual({
      value: "H₂O is water",
      done: false,
    });
    expect(scriptTyped("CO and 2 moles", "CO2 and 2 moles", 3, "sub").value).toBe(
      "CO₂ and 2 moles",
    );
  });

  test("deleting changes nothing", () => {
    expect(scriptTyped("H₂O", "H₂", 2, "sub")).toEqual({ value: "H₂", done: false });
  });
});

describe("insertSymbol", () => {
  test("a unit after a number or word takes a space; after a space it does not", () => {
    expect(insertSymbol("40", 2, 2, "cm³", true)).toEqual({ value: "40 cm³", caret: 6 });
    expect(insertSymbol("40 ", 3, 3, "cm³", true)).toEqual({ value: "40 cm³", caret: 6 });
    expect(insertSymbol("10⁻⁶", 4, 4, "m", true).value).toBe("10⁻⁶ m");
    expect(insertSymbol("", 0, 0, "Ω", true)).toEqual({ value: "Ω", caret: 1 });
  });

  test("a symbol goes in bare, in the middle too, over any selection", () => {
    expect(insertSymbol("20 m", 3, 3, "μ", false)).toEqual({ value: "20 μm", caret: 4 });
    expect(insertSymbol("20 xx", 3, 5, "°C", true)).toEqual({ value: "20 °C", caret: 5 });
  });
});
