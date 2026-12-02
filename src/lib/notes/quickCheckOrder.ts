/**
 * The order a quick check shows its options in.
 *
 * Note writers nearly always put the right answer first, so drawing options in
 * stored order teaches students to tap the first one. This mixes them, the same
 * way on every render, on the server and in the browser: the order is picked by
 * a hash of the question's own words, never by Math.random().
 *
 * The rule:
 * - A catch-all option ("Both", "Neither", "All of the above", "No change",
 *   "It stays the same", "They are the same"…) is an anchor: it stays in the
 *   slot it was stored in. Every other option is mixed into the other slots.
 * - When every mixed option starts with Yes/No (or True/False), the Yes/True
 *   ones go first, the way the pair is always said.
 * - When every mixed option is a plain number with the same unit ("2", "3",
 *   "5"), they go in rising order, the way an exam paper lists them.
 * - A question whose feedback points at an option by place ("the last option",
 *   "option B") is shown as stored, so the feedback stays true.
 *
 * The result lists stored indexes in shown order, so `answer` keeps meaning an
 * index into the stored `options`.
 */

export interface QuickCheckLike {
  q: string;
  options: string[];
  right: string;
  wrong: string;
}

const ANCHOR =
  /^(?:(?:both|neither|either)(?: of (?:them|these|those|the above))?(?: one| ways?| sets?| kinds?| equally| the same)?(?:[:;,].*)?|(?:all|none) of (?:the above|these|them|those)|no (?:change|difference)(?: at all)?|no different|(?:it |they )?(?:stays?|remains?) (?:the same|unchanged)|unchanged|the same|(?:they are|they're) (?:all )?(?:the same|equal)|both the same)[.!]?$/i;

/** Feedback that names an option by its place in the list. */
const PLACE_IN_FEEDBACK =
  /\b(?:first|second|third|fourth|last|top|bottom) (?:option|choice|answer)\b|\bthe (?:first|second|third|fourth|last) one is\b|\b(?:option|answer|choice) [A-D1-4]\b/i;

/** A plain number and whatever follows it: "3", "0.25 mol", "−4 °C". */
const NUMBER = /^([−-]?\d+(?:\.\d+)?)\s*(.*)$/;

const YES = /^(?:yes|true)\b/i;
const NO = /^(?:no|false)\b/i;

export const isAnchorOption = (option: string) => ANCHOR.test(option.trim());

/** FNV-1a, then a final avalanche so the low bits are well spread. */
function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}

/** Stored option indexes, in the order the options are shown. */
export function quickCheckOrder(qc: QuickCheckLike): number[] {
  const stored = qc.options.map((_, i) => i);
  if (PLACE_IN_FEEDBACK.test(`${qc.right} ${qc.wrong}`)) return stored;

  const free = stored.filter((i) => !isAnchorOption(qc.options[i]));
  // Pick one of the free options' n! orders from the hash (n ≤ 4, so ≤ 24).
  let pick = hash([qc.q, ...qc.options].join("\u0001"));
  const pool = [...free];
  const mixed: number[] = [];
  while (pool.length) {
    mixed.push(pool.splice(pick % pool.length, 1)[0]);
    pick = Math.floor(pick / (pool.length + 1));
  }
  // Plain numbers with the same unit read in rising order, as on an exam paper.
  const numbers = mixed.map((i) => NUMBER.exec(qc.options[i].trim()));
  if (mixed.length > 1 && numbers.every((m) => m && m[2] === numbers[0]?.[2])) {
    const value = new Map(mixed.map((i, n) => [i, Number(numbers[n]![1].replace("−", "-"))]));
    mixed.sort((a, b) => value.get(a)! - value.get(b)!);
  }
  const isYes = (i: number) => YES.test(qc.options[i].trim());
  const isNo = (i: number) => NO.test(qc.options[i].trim());
  if (mixed.some(isYes) && mixed.every((i) => isYes(i) || isNo(i))) {
    mixed.sort((a, b) => Number(isNo(a)) - Number(isNo(b)));
  }

  // Anchors keep their stored slot; the mixed options fill the rest in turn.
  let next = 0;
  return stored.map((i) => (isAnchorOption(qc.options[i]) ? i : mixed[next++]));
}
