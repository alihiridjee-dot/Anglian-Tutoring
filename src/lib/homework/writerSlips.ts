/**
 * Questions whose own words show that the writer slipped.
 *
 * A model writes a question from start to finish and can't go back. When it
 * notices a mistake it has already written, it sometimes corrects itself in
 * the text a student reads ("oxide... Correction of context: ...") or leaves a
 * note in the mark scheme ("this question contains a typographical fault and
 * should not be used"). Questions like that went live in Nov and Dec 2026.
 *
 * Every pattern here comes from one of them, and is kept narrow enough that no
 * sound question in the live bank matched when it was written (22 Dec 2026).
 * It finds only slips that show in the words: a mistake the writer never
 * noticed is for its own check (`self_check`) to find.
 */

/** Never right in a question, its answers, its explanation or its mark scheme. */
const ANYWHERE: RegExp[] = [
  // Thinking aloud: "Hmm: ...", "Re-check: ...", "Correct logic: ...", "Wait, ...".
  /\b(?:hmm+|oops)\b/i,
  /\b(?:re-?check|correct logic)\s*:/i,
  /(?:^|[.…:;]\s+)(?:no, )?wait\s*[,—–]/im,
  /\blet me (?:check|correct|fix|verify|re-?(?:calculate|check|consider|do|phrase|think|work|write))\b/i,
  // A sentence dropped half way and started again: "electrons... Calculate".
  // A blank or a sentence left open for the student has nothing after its dots.
  /[a-z)](?:\.{3}|…)[^\S\n]+\S/i,
  // The question described as faulty, or as replaced by another.
  /\b(?:typos?|misprint(?:s|ed)?)\b/i,
  /\b(?:typographical|typing) (?:error|fault|mistake|slip)s?\b/i,
  /\b(?:this|the) (?:item|prompt|question|stem)(?: itself| as [a-z]+)? (?:contains|has|includes|is) (?:an? |the )?(?:[a-z]+ )?(?:error|fault|faulty|flawed|inconsistent|invalid|mistake|slip|unanswerable|void)\b/i,
  /\b(?:this|the) (?:item|question) (?:must|should) not be (?:set|used)\b/i,
  /\b(?:this|the) (?:item|question|stem) (?:has been|is|was) (?:replaced|superseded|withdrawn)\b/i,
  /\bis not given[;:,.]? use the correct\b/i,
  // A word inside a number: "1.federal 8 × 10³ N".
  /\d\.[a-z]{3,}\s?\d/,
];

/**
 * Wrong in what a student is asked, but ordinary in a mark scheme, where
 * "Correction: ..." can be the answer to "correct the student's mistake".
 */
const ASKED: RegExp[] = [/(?:^|[.…]\s+)correction\b[^.:\n]{0,40}:/im];

/** How much of the text either side of a slip its message quotes. */
const AROUND = 40;

/**
 * What gives a question away as one its writer slipped on, quoted, or
 * undefined when nothing does. `asked` is what the student is asked (the
 * question and any options); `answer` is its explanation or mark scheme.
 */
export function writerSlip(asked: string[], answer: string[]): string | undefined {
  const find = (texts: string[], patterns: RegExp[]) => {
    for (const text of texts)
      for (const pattern of patterns) {
        const m = pattern.exec(text);
        if (!m) continue;
        const from = Math.max(0, m.index - AROUND);
        const quoted = text.slice(from, m.index + m[0].length + AROUND);
        return quoted.replace(/\s+/g, " ").trim();
      }
    return undefined;
  };
  return find(asked, [...ANYWHERE, ...ASKED]) ?? find(answer, ANYWHERE);
}
