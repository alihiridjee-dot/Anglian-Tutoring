# Audit pass: make a finished note right, exact and easy to read

Every note in your list is finished, signed and live for students aged 14 to 18.
It has been written, audited against its source pack and checked once already.
This pass is a second, stricter reading. Its job is to find what is still wrong,
loose, unclear or awkward on the page, and to put exactly that right.

**`REREAD_BRIEF.md` changes two of the rules below** for every note read after the
first 56: missing pictures are now added, and every note is looked at in the
browser. Where the two briefs differ, that one wins.

It is not a rewrite. A good note comes out of this pass with a handful of small
changes, and some notes need none. `gate.ts` refuses a note that lost a picture,
an interactive, a quick check or a stop, or whose length moved by a fifth.

`WRITING_GUIDE.md` and `ROAD_BRIEF.md` say what a note is and how it is written
(`ALEVEL_BRIEF.md` for `abio-`, `achem-`, `aphys-` ids; `IGCSE_BRIEF.md` for
`iphys-`). Read them once before you start. One line in `ALEVEL_BRIEF.md` is out
of date: the library now holds A-level questions, and A-level notes have worked
examples.

## Read, for each note

- The note, whole: `scripts/notes/drafts/<subject>/<id>.json`.
- Its pack: `scripts/notes/.sources/<id>.road.json`. For each course it holds
  every spec point the note covers, with the board's full wording, and up to six
  past-paper questions with their mark schemes. `"cited_by_note": true` marks a
  question one of the note's worked examples quotes. `.sources/<id>.json` has
  every question: open it whenever a tip, an order of steps or a worked example
  can't be confirmed from the six. A multiple-choice question may be held
  without its options, with a letter for a mark scheme; check a worked example
  built on one by its science.
- Its pictures, as code draws them:
  `bun scripts/notes/figures-pass/figure-block.ts outline <id>` lists every block
  with its address, and `… figure-block.ts brief <id> <address>` prints a figure's
  brief and the sentence saying what is drawn from it. Addresses count from 0:
  `s0.b3` is the fourth block of the first stop, `aqa.e0.b1` the second block of
  the AQA layer's extra stop.

The pack is exam-board material and stays out of the repository. Never quote a
question or a mark scheme in an audit file, and never copy one into a note.

## The five readings

Read the note five times, once for each. They find different things.

**1. Accuracy: is every line true?**

- Every statement is correct at the note's level. Watch for reversed cause and
  effect, a rule stated without its condition, "always", "never" and "only" that
  are not so, an analogy that teaches something false, and a simplification that
  an examiner would mark wrong.
- Work out every number yourself: each line of every `worked` block, every sum
  written in a sentence, every value in a table, every unit conversion, every
  rounding. Do not trust a number because it has been checked before.
- Every equation: symbols, units, and for chemistry the atoms and the charge
  balanced on both sides, with the right state symbols and conditions.
- Every `quick-check`: exactly one option is right, `answer` (counting from 0)
  points at it, `right` explains it truly, and `wrong` nudges without saying
  anything false. No option is right "in a way".
- Every question in `checks`: the answer is correct and complete, `points` are
  its marking points, and `marks` matches them.
- Every interactive, worked through. `practice`: the answer at both ends of
  every range, the working, the units, `decimals`. `slider`: the formula is the
  real equation and the values are realistic. `sort`: every item is in the right
  group and belongs to one group only. `sequence`: one order is right, or `free`
  says which neighbours may swap. `predictor`, `explorer`, `punnett`: every
  result, part and cross.
- Every picture: a `trail` is in the right order; a `figure` draws what the
  stop says (read its "It draws" sentence word by word); its title and alt text
  are true; a `compare` or `table` has every cell right.
- Each board layer: the `extra` teaches what that course asks; a worked
  example's question matches the pack's question for its `exemplar_id` (wording,
  numbers, any table or figure data it needs), and its `answer_points`, `think`
  lines and `tip` follow that question's mark scheme.

**2. Precision: would an examiner credit the wording?**

- Hold each definition and each explanation against the mark schemes in the
  pack. Where the schemes insist on a word, the note teaches that word ("net",
  "partially permeable", "per unit time", "delocalised", "resultant"). Where a
  scheme refuses a phrase, the note does not teach it. Check a `tip` or a
  `mistakes` line against every scheme in the pack before trusting it.
- The exact word, where marks hang on it: in a definition, a rule, a worked
  answer, a check's marking points. Mass, volume, concentration or number of
  moles, not "amount", unless amount in moles is meant; ions, atoms or
  molecules, not "particles", where it matters which; rate, not "speed", of a
  reaction; energy is transferred, not "used up". In ordinary explanation a
  plain word that is true ("bigger", "goes up") stays: do not trade the note's
  friendly voice for a formal one.
- A unit with every quantity, the right one, written the standard way.
  Significant figures in an answer match the data given.
- One name for one thing through the whole note, unless two names are taught
  as the same thing where the second first appears.
- Notation as the writing guide says: H₂O, Mg²⁺, cm³, 3.0 × 10⁸, × for
  multiply, − (not a hyphen) for minus, ⇌ for reversible, °C.
- "(Higher tier)", "(Supplement)" and "(Physics only)" style marks sit where
  the spec points in the pack say, and nowhere else. A-level notes have none.

**3. Coverage: can each course's questions be answered from it?**

- Every primary spec point of every course is taught, in the shared stops or
  in that course's `extra`, to the depth its pack questions need.
- A real gap is filled with the lightest block that does it, in the stop where
  it belongs, or in the course's `extra` when only that course asks for it. A
  course with no `extra` may gain one stop for this, built as the road brief
  says; nothing else adds a stop.
- Nothing beyond the spec is presented as something a student must know.

**4. Readability: can a beginner follow it, in order, alone?**

- A word is explained before or where it is first used, never after.
- No missing step in an explanation: each "so" really follows from the line
  before it.
- Each stop opens by saying what it covers. One idea to a sentence. Plain
  words. No sentence a student has to read twice.
- Nothing said twice in a stop, and no block that only repeats the one above.
- Items of a list are built the same way. Bold marks only the words to
  remember.
- UK spelling. No typing, grammar or punctuation slips.
- A `rows` item reads on from its bold `lead`: either `text` carries the
  sentence on, or the lead ends in a full stop and `text` is a sentence of its
  own. Not a mix of the two in one block.
- A `steps` item is different: the page prints the `lead` as a small heading
  with `text` on the line below. So `text` is a full sentence that starts with a
  capital letter and does not lean on the lead to make sense.
- Quick-check options are alike in length and form, and none gives the answer
  away.

**5. The page: does it sit well on a phone?**

You read JSON; a student reads a page 390 pixels wide. From the JSON, check:

- The right block for the content: a formula in an `equation` box, never in a
  sentence; a calculation in `worked`; a method in `steps`; key words in
  `definitions`; facts and contrasts in `rows` or a `list`, not in a paragraph.
- A `table` reads well on a phone. The page turns each row into a block there
  (its first cell as a heading, then each cell after its column's name), so
  width is not the test: the first column must work as a heading, every column
  needs a short name, and the cells hold short entries, not sentences. A
  wordier one reads better as `rows`.
- A picture comes straight after the words that introduce it, and a quick
  check after what it tests, never before.
- Nothing empty or doubled: no heading with nothing under it, no subheading
  straight after another, no two pictures of one idea.
- Every stop has its own fitting emoji and a word of four words at most; every
  icon is a real emoji. Headings are plain, in sentence case.
- Equation `arrows`: each label is right for the exact characters it points at
  and is short enough for a phone (the writing guide gives the limits).

## What is worth changing

Change a line when it is **wrong**, when it is **looser** than a mark scheme
would accept, when a beginner would **stumble** on it, or when it breaks a rule
of the writing guide or the road brief. If you cannot say which in a few words,
leave the line alone: it was signed, and it stands.

- Do not restyle a sentence that is correct and clear. Your taste is not a
  finding.
- Keep the note's voice: short, friendly, "you", one idea at a time. A-level
  notes keep their depth; GCSE and IGCSE notes stay inside their spec.
- Keep it short. A fix replaces words; it rarely adds them. Fill a coverage gap
  with one block, not a new stop.
- A worked example's question is quoted from a past paper. Change it only to
  match the pack (a wrong number, a missing piece of context), never for style.
- A check or quick check restages a past question only when it borrows that
  question's scenario, data, numbers or wording. Asking a plain fact from the
  spec that a past paper also asks is not restaging: leave it, with no line.
- The pass adds no picture and no interactive, and removes none. Put a wrong
  one right in place. A figure is changed with the figure tool
  (`figure-block.ts guide <kind>`, `draw '<brief>'`, then `replace`), which
  writes its alt text; a molecule comes from `smiles-figure.ts`, as the road
  brief says. If a picture is wrong and cannot be made right, take it out and
  say so in a `[removed]` line.
- A block in the wrong place (a quick check or a self-test on something taught
  in a later stop, a picture ahead of the words that introduce it) may be moved,
  whole and unchanged, to where it belongs.
- Never touch `concept_id`, `title`, `subject`, `meta`, a layer's `spec_codes`,
  a worked example's `exemplar_id` or `source`, or the number of stops.
- If a note needs more than this pass allows (a stop rebuilt, a new picture, an
  interactive redesigned), do not do it. Write a `[left]` line so Ali sees it.
- If you think a line is wrong but are not sure, do not change it. Write a
  `[query]` line: the checker settles it with the pack.

## How to change a note

Edit the JSON by exact replacement, one value at a time, keeping the file's
layout as it is. Never write a note's file out whole, never reformat it, never
run prettier. Then, for each note:

`bun run scripts/notes/validate.ts <subject> --ids <id>` (fix every error and
every "notation" line your change caused) and
`bun scripts/notes/audit/gate.ts --ids <id>`.

`bun scripts/notes/audit/audit-note.ts restore <id>` puts a note back as it was.

## The audit file

Write `scripts/notes/audit/<subject>/<id>.md` for every note in your list, also
when nothing changed:

```
# <id> <title>

## Audit

- [accuracy] s3.b4, worked line 3: the product was given as 12; it is 10. Fixed, and the answer line with it.
- [precision] s1.b2 "Diffusion": the meaning left out "net". Added.
- [readability] s2.b5 steps: the text under each heading started in lower case. Now full sentences.
- [query] s4.b1: says the rate "always" doubles for 10 °C; the pack only supports "roughly". Not changed.
- [left] s3 would be clearer with a graph of rate against temperature.
```

One line for each thing found: a tag, where it is, what was wrong, and what
was done. Your own words, plain and short. "Where" is the address `outline`
prints for a block (a layer's key in it, as in `aqa.e0.b6`, is fine); for
anything `outline` does not list, name it plainly ("checks, question 2",
"the `ocr` worked example, tip").
Tags: `accuracy`, `precision`, `coverage`, `readability`, `page` for what you
changed; `query` for a line that may be wrong, which the checker must settle;
`left` for anything you saw and rightly left alone or could not do in this
pass; `removed` for a picture taken out. A note with nothing to change gets one line:
`- Nothing to change: <what you worked through, in a clause>.`

## The check (a different agent)

No person reads a note between this pass and the students, so the check is the
review. Be sceptical: a change is wrong until you have shown yourself it is
right. For each note in your list:

1. Read its audit file, then `bun scripts/notes/audit/audit-note.ts changes <id>`,
   which prints every value that changed, as it was and as it is now.
2. Read the whole note as it now stands (a change has to fit the rest of it),
   and the parts of its pack the changes rest on.
3. Judge every change:
   - **True?** The new line is correct, and agrees with the pack.
   - **Needed?** The old line really was wrong, loose, hard or against a rule.
     A restyle of a sound line goes back as it was.
   - **Nothing lost?** No fact, number, mark-scheme word or step went missing.
   - **Still fits?** It agrees with the rest of the note: the same names, the
     quick check after it, the worked example that uses it.
4. Put back, by hand, any change that fails. When in doubt the signed text
   stands.
5. Settle every `[query]` with the pack. Clearly wrong: fix it. Otherwise leave
   the note's line and retag the audit line `[left]`, so Ali sees it.
6. Then work through, yourself, everything a change touches: every number in a
   changed line and in any line that depends on it; a changed quick check with
   every option; a changed interactive or figure; a changed worked example from
   its question to its answer. A wrong fact that gets past both of you is live.
   You do not repeat the whole audit: the auditor read the lines it left alone,
   and in the pilot a second reading of all of them found nothing more. A plain
   error you do notice in an unchanged line is fixed and recorded all the same.
7. Add a `## Check` part to the audit file: one line for each change you put
   back, altered or made, with the reason; or `All <n> changes confirmed.`
8. Validate and gate the note, then
   `bun scripts/notes/audit/audit-note.ts sign <id>`.
   A note that cannot be made right is restored and not signed; say why.

Finish with `validate.ts <subject> --ids <ids>` and
`gate.ts --signed --ids <ids>`, both clean.

## Do not

- Touch a note outside your list, any file outside `scripts/notes/drafts/` and
  `scripts/notes/audit/<subject>/`, or any note listed in `HOLD`.
- Run git beyond reading (`git diff`, `git show`), load anything into the
  database, use the network, run prettier, or run a script that calls an AI model.
- Name a board, a paper, a year or an AI model anywhere a student reads. An
  audit file may give a layer's key, never a paper, a year or a question.
