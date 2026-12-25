/**
 * Reads a student's typed answer in a "Practise the calculation" box: every
 * number it could fairly mean, or none when it isn't a number.
 *
 * Forgiving about how a number is written, so a right answer is never marked
 * wrong for its punctuation: a typographic minus or dash (from a phone, or
 * pasted) counts as a minus, spaces are ignored, commas before groups of three
 * digits group thousands ("1,234,567") and a lone comma otherwise is a decimal
 * point ("4,2" or "0,500", as in much of Europe). A lone comma before exactly
 * three digits could be either ("1,250" is 1250, or 1.250 typed on a phone that
 * writes a decimal comma), so both readings come back. The unit the box already
 * prints may be typed after it, and so may a power of ten ("4.5 × 10^4").
 */
export function answerReadings(text: string, unit = ""): number[] {
  const own = keyed(unit);
  const typed = /^([-+]?[\d.,]*\d[\d.,]*(?:e[-+]?\d+)?)(.*)$/i.exec(keyed(text));
  if (!typed) return [];
  const [, number, rest] = typed;
  const [, power, after] = /^×10(-?\d+)(.*)$/.exec(rest) ?? [];
  // "3.0 × 10^23" is 3.0 where the box prints "× 10²³ molecules" after it. The whole
  // power has to match: "3.0 × 10^2" is not.
  const [, printed] = /^×10(-?\d+)/.exec(own) ?? [];
  if (!rest || rest === own || (power && !after && power === printed)) return numbersIn(number);
  if (power && (!after || after === own))
    return numbersIn(number).map((n) => Number(`${n}e${power}`));
  return [];
}

/** Text as a keyboard types it, with no gaps: "m s⁻²" and "m s^-2" are both "ms-2". */
const keyed = (text: string) =>
  text
    .normalize("NFKC")
    .replace(/[\u2212\u2012\u2013\u2014]/g, "-")
    .replace(/[\s^]/g, "")
    .replace(/[x*×](?=10|$)/gi, "×");

/** Every number a run of digits, points and commas could fairly mean. */
function numbersIn(s: string): number[] {
  const commas = (s.match(/,/g) ?? []).length;
  const readings: number[] = [];
  if (commas === 1 && !s.includes(".")) {
    readings.push(Number(s.replace(",", ".")));
    if (/,\d{3}$/.test(s) && !/^[-+]?0,/.test(s)) readings.push(Number(s.replace(",", "")));
  } else {
    readings.push(Number(s.replace(/,/g, "")));
  }
  return readings.filter(Number.isFinite);
}

/**
 * The answer with its sign flipped, for the ± button: a phone's number pad has
 * no minus key, and an energy change or a potential can be negative.
 */
export function flipSign(text: string): string {
  const s = text.trimStart();
  return /^[-\u2212\u2012\u2013\u2014\uFE63\uFF0D]/.test(s) ? s.slice(1) : `-${s}`;
}

/**
 * An answer rounded the way a student rounds it: a half goes away from zero.
 * 7 ÷ 40 is 0.175 and rounds to 0.18, though the number a computer holds for
 * it sits a hair under and `toFixed` would print 0.17.
 */
export function roundAnswer(n: number, decimals: number): number {
  // Past a thousand million million a number has no decimal places left to round.
  if (!Number.isFinite(n) || Math.abs(n) >= 1e15) return n;
  // Twelve significant figures is past any note's working and short of the stray last digits.
  const clean = Math.abs(Number(n.toPrecision(12)));
  const text = String(clean);
  const shifted = text.includes("e") ? clean * 10 ** decimals : Number(`${text}e${decimals}`);
  const rounded = Number(`${Math.round(shifted)}e-${decimals}`);
  return n < 0 && rounded !== 0 ? -rounded : rounded;
}
