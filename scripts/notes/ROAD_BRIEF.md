# Road brief: audit and rebuild an A-level note as a road

Ali chose "the road" for every revision note. The model to copy is
`scripts/notes/drafts/chemistry/achem-093.json` (Chromatography): read it whole
before you start. It is live, and it is what good looks like.

A road note teaches a student who understands nothing. They follow it stop by
stop, from the big picture to real exam questions. Think CGP and Save My Exams
for clarity and completeness, and playful minimalism for the feel: short,
friendly, one idea at a time, a picture wherever one helps.

`ALEVEL_BRIEF.md` and `WRITING_GUIDE.md` still apply: A-level depth, UK
spelling, Unicode notation, the spec as the only source of content. Where they
and this brief disagree, this brief wins for road notes. The format is
`src/lib/notes/noteFormat.ts` (read its `NoteBlock` and diagram types).

## Read, for each note

- The current note: `scripts/notes/drafts/<subject>/<id>.json`
- Its source pack: `scripts/notes/.sources/<id>.road.json`. It holds every spec
  point the note covers, per course, with full wording, and up to eight past-paper
  questions per course with their mark schemes. `.sources/<id>.json` is the full
  pack; open it only if you need more questions.

## 1. Audit first

Write `scripts/notes/road-audit/<subject>/<id>.md`: 4 to 12 short bullet lines,
in your own words, never quoting a question or mark scheme. Cover:

- **Wrong science**: anything incorrect, reversed, or not what the mark schemes credit.
- **Gaps**: each primary spec point, per course, that the note doesn't teach
  well enough to answer that course's questions. Name the spec code.
- **Misplaced**: course-only detail in the shared sections, or shared content
  hidden in one course's extra.
- **Hard for a beginner**: jargon used before it is explained, a jump in
  reasoning, a missing picture.
- **Maths**: a wrong sum, a wrong interactive, unrealistic numbers.

The rebuild must fix every line of the audit.

## 2. Rebuild as a road

**Stops.** Every section is a stop: `"stop": {"emoji": "…", "word": "…"}`. The
word is 4 words at most ("Measure, divide"). Use a different, fitting emoji for
each stop. Every icon (stops, rows, trails) is a real emoji, never a symbol
such as ⇅ or ⬡, which may not show on a phone. Keycap numbers (1️⃣) and arrow
emoji (⬆️ ➡️) are real emoji and are fine. Headings are plain ("Why things separate"). Shared sections: usually
4 to 6 stops. Don't write the exam stop: the page adds it from the worked
example and the checks.

**First stop, "Start here".** Say in two or three sentences what this topic is
and why it matters. Give an `analogy` when a genuinely apt everyday picture
exists: `text`, then `map` rows saying what each part stands for. Never force
one. Then the key words as `definitions`.

**Each stop** opens with one sentence on what it covers. Then teach with the
lightest block that fits:

- `rows`: emoji-led facts or contrasts. The bold `lead` comes first.
- `list`: plain bullet facts.
- `definitions`: key words where they are first needed.
- `steps`: a method, with `why` where the reason earns marks.
- `equation` with `arrows`: any formula whose symbols need naming (physics, and
  chemistry with units). `fraction` is for a word equation that is a ratio.
- `worked`: every calculation, one numbered line at a time, with real numbers.
- `mistakes`: 2 to 4 slips students really make, each beside the fix.
- `tip`: at most one per stop, and only what the pack's mark schemes reward
  or refuse ("Mark schemes give no mark for…"). Check it against every scheme
  in the pack: if any of them accepts the wording, don't say it is refused.
- `quick-check`: end most stops with one. Use 2 to 4 options, `right` saying
  why, and `wrong` giving a nudge rather than the answer.
- `subheading` to split a stop into two parts.

Don't use `key-points`: the stops and quick checks do that job.

**Pictures.** Keep every existing diagram and interactive that is right. Fix
one that is wrong. Add where a picture genuinely helps:

- `trail` for a process or sequence of 2 to 6 stages (emoji, label, word).
- `figure` wherever an exam paper would show that picture, with the note's own
  numbers (`src/lib/figures`; see WRITING_GUIDE).
- `practice` for every equation students must apply. `slider`, `predictor`,
  `sequence`, `sort` and `explorer` as WRITING_GUIDE says.

**Molecules come from SMILES.** Draw every organic molecule, every covalent
dot-and-cross diagram and every ionic compound from its SMILES, never as text
art or a hand-placed drawing. Run
`bun run scripts/notes/smiles-figure.ts <kind> "<SMILES>" "<alt text>"` with the
kind `skeletal-formula`, `dot-and-cross` or `ionic-bonding`. It prints a checked
`diagram` block to paste into `blocks` as it stands, so never edit its atoms or
bonds by hand. Write SMILES with stereo marks where they matter: `C/C=C/C` for
E, `C/C=C\C` for Z, `@` and `@@` for chiral centres. Organic notes need a
structure for every compound they name in a reaction or mechanism step that a
student must draw or recognise. A grid of skeletal formulae is several figures
in one stop.

`tlc` and `chromatogram` are only for chromatography. The `animation` kinds
(walkway, two-pulls, column) and step `picture`s are chromatography drawings,
so don't use them elsewhere. Aim for 2 to 5 pictures in a note.

**Board extras.** Content that two or more courses ask for goes in the shared
stops. Detail only one course asks for goes in that course's `extra`: one
section, itself a stop with a plain heading (never "Detail this course asks
for"). Taught in the same road style, with a quick check where it helps. A
course with nothing extra has no `extra`.

**Exam stop data**, for each course layer:

- `worked_example`: one question from that course's questions in the pack.
  Prefer 2 to 6 marks and no image needed. Give the question accurately, with
  any context it needs, the command sentence in **bold**, and paragraphs
  separated by a blank line. Give `answer_points` that follow its mark scheme,
  `think` (2 to 4 numbered lines on how to reason it out), and a `tip` from the
  scheme's guidance. Use `exemplar_id` and `source` exactly as the pack has
  them. No board, year or paper anywhere a student reads. A course with no
  usable question gets no worked example: never invent one.
- `checks` (shared): 4 to 6 questions in your own words, never a copied exam
  question or a past paper's numbers. The same goes for every `quick-check`.
  A canonical fact the spec itself teaches (Mendeleev swapping tellurium and
  iodine, eka-silicon becoming germanium) is still taught in the stops even
  when a past question uses it; only checks and quick checks must not restage
  that question. Mix recall, explain and calculate. Each has `q`, `a`, `marks`
  (1 to 3) and `points`, its marking points one per line.

**Rules the validator holds you to.**

- A paragraph is at most 45 words, and never more than two run in a row.
- `key_idea` is under 50 words.
- A stop's word is at most 4 words.
- Every sum written in the text, like `6.0 ÷ 8.0 = 0.75` or
  `50 ÷ (20 + 50 + 30) × 100 = 50%`, must be right.

Work every number out. Don't trust the old note's numbers.

**Voice.** Talk to the student ("you"). Short sentences, plain words, one idea
each. Bold only the words a student must remember. No exclamation marks except
the page's own. A-level depth: never water the science down to make it easy.
Make it easy by explaining it in order.

**Meta.**

- `written_by`: `"claude-opus-5-5-road-2026-11-28"`, `written_at`: today.
- Keep `spec_point_ids`.
- `exemplar_ids`: every question you used.
- **Delete `checked_by` and `checked_at`.** A note goes live only once the road
  check signs it.

Validate with exactly
`bun run scripts/notes/validate.ts <subject> --ids <id>` and fix every error
and every "notation" line until it passes. Save each note as soon as it passes,
then move on to the next.

## GCSE and IGCSE road notes

The same road, for a student aged 14 to 16 (ids `bio-`, `chem-`, `phys-`,
`ibio-`, `ichem-`, `iphys-`). For these notes this section wins over the rest
of the brief:

- Depth, voice and vocabulary come from `WRITING_GUIDE.md`, never
  `ALEVEL_BRIEF.md`. Teach to the spec and stop there; nothing from A-level.
  The IGCSE layers also follow `IGCSE_BRIEF.md`.
- Layers are keyed `aqa`, `edexcel`, `ocr`, `cambridge_igcse`, `edexcel_igcse`.
  Each layer with spec points gets its own worked example and extra as above.
- Higher-tier-only content stays in, with "(Higher tier)" at the start of the
  sentence or in the stop's heading. Cambridge Supplement content is marked
  "(Supplement)".
- Shared stops: usually 3 to 5. Shorter sentences than A-level, and a picture or
  a quick check in nearly every stop.
- Worked examples: prefer 2 to 6 marks, but a clear 1- or 2-mark question is
  fine where the pack has nothing longer.

## 3. Road check (the checker, a different agent)

No person reviews a note before students see it, so this check is the review.
For each note, read the note, its `.road.json` pack, and its audit file. Then
check, and fix in place:

1. **Science.** Every statement is correct at A-level and matches the mark schemes.
2. **Coverage.** Every primary spec point of every course can be answered from
   the shared stops plus that course's extra.
3. **The audit.** Every audit line was fixed.
4. **Worked examples.** Each question matches its pack question, and its answer
   points follow that question's scheme.
5. **Interactives and figures.** Each gives the right answer at both ends of its ranges.
6. **Checks.** The answers are correct, and none is a copied exam question.
7. **Road rules.** As above: stops, no key-points, chromatography drawings used
   only for chromatography, no board, year or paper shown.
8. **Style.** Light and in order, so a beginner can follow it.

Then append a `## Check` part to the audit file (what you changed, one line
each). When the note is right, set `"checked_by": "opus-5-5-road-check"` and
`"checked_at": "<today>"`. Never sign a note you have not fully checked. If one
can't be made right, leave it unsigned and say why.

## Do not

- Touch any file except your notes in `scripts/notes/drafts/` and their files in
  `scripts/notes/road-audit/`.
- Run git, load anything into the database, run prettier, or run any script that
  calls an AI model.
