/**
 * Two rules every figure whose science is worked out by code shares.
 *
 * A number is written with at most two decimal places, so a value that needs
 * more would be printed wrong (0.005 as "0.01") and the student would work
 * from a figure the brief never held: a kind refuses such a value rather than
 * print it. And the thing a question asks for is never printed: it is shown
 * as a letter the question names, in bold, the way an exam paper marks it.
 */
import { num } from "../figureSvg";

/** True when a value is written exactly as it is, with nothing rounded away. */
export const printsExactly = (v: unknown): v is number =>
  typeof v === "number" &&
  Number.isFinite(v) &&
  Math.abs(Number(num(v)) - v) <= 1e-9 * Math.max(1, Math.abs(v));

/**
 * A letter that stands for what the question asks for: one letter, Latin or
 * Greek, with at most one small letter or subscript digit after it ("V",
 * "x", "λ", "Vs", "T₂"). Never a word, a number or a unit.
 */
export const isAskedLetter = (v: unknown): v is string =>
  typeof v === "string" && /^[A-Za-zΑ-Ωα-ω][a-z₀-₉]?$/u.test(v);
