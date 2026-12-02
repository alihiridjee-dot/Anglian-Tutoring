import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { isAnchorOption, quickCheckOrder, type QuickCheckLike } from "./quickCheckOrder";

const qc = (
  q: string,
  options: string[],
  right = "Right.",
  wrong = "Not quite.",
): QuickCheckLike => ({
  q,
  options,
  right,
  wrong,
});

const isPermutation = (order: number[], n: number) =>
  order.length === n && [...order].sort((a, b) => a - b).every((v, i) => v === i);

describe("quickCheckOrder", () => {
  test("is the same for the same question, every time", () => {
    const c = qc("Which gas relights a glowing splint?", ["Oxygen", "Hydrogen", "Carbon dioxide"]);
    const first = quickCheckOrder(c);
    for (let i = 0; i < 5; i++)
      expect(quickCheckOrder({ ...c, options: [...c.options] })).toEqual(first);
  });

  test("different questions usually get different orders", () => {
    const opts = ["Oxygen", "Hydrogen", "Carbon dioxide"];
    const orders = new Set(
      Array.from({ length: 30 }, (_, n) => quickCheckOrder(qc(`Question ${n}?`, opts)).join()),
    );
    expect(orders.size).toBeGreaterThan(3);
  });

  test("shows every stored option exactly once", () => {
    for (let n = 0; n < 50; n++) {
      for (const len of [2, 3, 4]) {
        const opts = Array.from({ length: len }, (_, i) => `Option ${n}-${i}`);
        expect(isPermutation(quickCheckOrder(qc(`Q${n}`, opts)), len)).toBe(true);
      }
    }
  });

  test("the shown option at the answer's place is still the right one", () => {
    const c = { ...qc("Which is a noble gas?", ["Argon", "Nitrogen", "Chlorine"]), answer: 0 };
    const shown = quickCheckOrder(c).map((i) => ({ text: c.options[i], right: i === c.answer }));
    expect(shown.filter((s) => s.right).map((s) => s.text)).toEqual(["Argon"]);
  });

  test("anchor options stay in their stored slot", () => {
    for (let n = 0; n < 40; n++) {
      const order = quickCheckOrder(
        qc(`Which way, ${n}?`, ["It rises", "It falls", "It stays the same"]),
      );
      expect(order[2]).toBe(2);
      const both = quickCheckOrder(qc(`Which one, ${n}?`, ["Neither", "Only A", "Only B"]));
      expect(both[0]).toBe(0);
    }
    for (const a of [
      "Both",
      "Neither",
      "No change",
      "They are the same",
      "All of the above",
      "Neither: they match",
    ])
      expect(isAnchorOption(a)).toBe(true);
    for (const a of ["Both atoms have the same electronegativity", "No units", "The same genes"])
      expect(isAnchorOption(a)).toBe(false);
  });

  test("two options are swapped for about half of questions", () => {
    let swapped = 0;
    for (let n = 0; n < 200; n++)
      if (quickCheckOrder(qc(`Q${n}?`, ["Left", "Right"]))[0] === 1) swapped++;
    expect(swapped).toBeGreaterThan(70);
    expect(swapped).toBeLessThan(130);
  });

  test("Yes comes before No", () => {
    for (let n = 0; n < 20; n++) {
      const order = quickCheckOrder(qc(`Is it ${n}?`, ["No", "Yes"]));
      expect(order).toEqual([1, 0]);
    }
  });

  test("plain numbers with the same unit go in rising order", () => {
    for (let n = 0; n < 20; n++) {
      expect(quickCheckOrder(qc(`How many environments, case ${n}?`, ["5", "2", "3"]))).toEqual([
        1, 2, 0,
      ]);
      expect(quickCheckOrder(qc(`What mass, case ${n}?`, ["0.50 g", "−4 g", "0.25 g"]))).toEqual([
        1, 2, 0,
      ]);
    }
    // Different units are not a number line, so they are mixed like any others.
    const mixedUnits = new Set(
      Array.from({ length: 30 }, (_, n) =>
        quickCheckOrder(qc(`Which is largest, case ${n}?`, ["5 cm", "2 m", "3 mm"])).join(),
      ),
    );
    expect(mixedUnits.size).toBeGreaterThan(1);
  });

  test("feedback that names an option by place keeps the stored order", () => {
    const c = qc(
      "Where is Ea measured from?",
      ["Products to peak", "Reactants to peak", "Reactants to products"],
      "Right.",
      "Not quite. The last option is ΔH.",
    );
    expect(quickCheckOrder(c)).toEqual([0, 1, 2]);
  });

  test("every quick check in the notes still marks its stored right answer", () => {
    const root = join(import.meta.dir, "../../..");
    const files = [...new Bun.Glob("scripts/notes/drafts/**/*.json").scanSync({ cwd: root })];
    const found: (QuickCheckLike & { answer: number })[] = [];
    const walk = (x: unknown): void => {
      if (!x || typeof x !== "object") return;
      if (Array.isArray(x)) return x.forEach(walk);
      const o = x as Record<string, unknown>;
      if (o.type === "quick-check") found.push(o as unknown as QuickCheckLike & { answer: number });
      else Object.values(o).forEach(walk);
    };
    for (const f of files) {
      const text = readFileSync(join(root, f), "utf8");
      if (text.includes('"quick-check"')) walk(JSON.parse(text));
    }
    expect(found.length).toBeGreaterThan(0);
    for (const c of found) {
      const order = quickCheckOrder(c);
      expect(isPermutation(order, c.options.length)).toBe(true);
      // As NoteRoad draws it: the button marked right is the one showing the stored answer.
      const shown = order.map((i) => ({ text: c.options[i], right: i === c.answer }));
      expect(shown.filter((s) => s.right).map((s) => s.text)).toEqual([c.options[c.answer]]);
    }
  });
});
