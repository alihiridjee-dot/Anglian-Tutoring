# Figures pass: the right picture in a finished note

Every note in your list is finished, signed and live. This pass changes one
thing. Where an exam paper or a textbook would print a picture, the note shows
that picture too, drawn by the same code that draws exam-question figures
(`src/lib/figures`) and held to the same checker. Not one word of the note
changes: `gate.ts` refuses a note where anything but a figure moved.

`WRITING_GUIDE.md` ("Figures") and `ROAD_BRIEF.md` ("Pictures") say what a
figure is. This brief says how this pass adds one.

## The writer, for each note in the list

1. Read the whole note: `scripts/notes/drafts/<subject>/<id>.json`. Then print
   its stops and blocks with their addresses:
   `bun scripts/notes/figures-pass/figure-block.ts outline <id>`
2. Decide. The kind suggested beside the note in your list is a hint from a
   keyword search, not an order.
   - **add**: a stop teaches something an exam shows as a picture, and the note
     has no picture of it.
   - **swap**: the note already has a stand-in for that picture: a bar chart
     where exams print a Sankey diagram, boxes and arrows where they print a
     feedback loop or a cycle, a shape-only graph where code now draws the real
     curve. The right picture goes in its place.
   - **none**: no stop needs a picture an exam would print, or the note has it
     already. This is a good answer, and often the right one. It is also the
     answer whenever the picture can't be made right: the kind refuses the
     note's own numbers, a swap would lose something and an add would picture
     the idea twice, or the note's words lean on the stand-in's own letters or
     labels ("A = −B + C").
3. Write the brief, try it, and put it in:
   - `figure-block.ts kinds` lists every picture code draws; any of them may be
     used, old or new. `figure-block.ts guide <kind>` gives that kind's rules.
   - `figure-block.ts draw '<brief json>'` draws and checks a brief and says
     what is wrong with it. Fix the brief until it says ok.
   - `figure-block.ts after <id> <address> '<brief json>' "<title>"` puts the
     figure straight after that block.
   - `figure-block.ts replace <id> <address> '<brief json>' "<title>"` puts it
     in the place of a stand-in.
   - `figure-block.ts remove <id> <address>` takes a figure out again, and
     `figure-block.ts restore <id>` puts the whole note back as it was.
4. Check the note, with exactly:
   `bun scripts/notes/figures-pass/gate.ts --ids <id>` and
   `bun run scripts/notes/validate.ts <subject> --ids <id>`

Only the tool edits a note. Never open the JSON and change it by hand, and never
rewrite or reformat a file: the tool changes the figure's lines and nothing else.

## What makes a figure right

- **An exam would print it.** The test is a past paper or a textbook page on
  this exact idea: would it carry this picture? A picture that only decorates
  is left out.
- **It says only what the note says.** Every value, name and label in the brief
  is in the note's own words, or follows from them by a sum a student can see
  (1800 J in and 1170 J useful leaves 630 J wasted). Use the numbers of the
  worked example or the sentence the figure sits under, so the picture and the
  working agree. A name may be the singular of the note's plural (a web's
  "beetle" for the note's "beetles"). A figure never teaches something the
  note does not. Never
  change or round a number so that a brief draws: if the kind refuses the
  note's numbers (a trace 3.2 divisions high, a half-life the curve can't
  hit), there is no figure.
- **It is at the note's level.** A GCSE or IGCSE note (`bio-`, `chem-`, `phys-`,
  `ibio-`, `ichem-`, `iphys-`) gets only pictures its courses examine: no
  Feynman diagram, orbital boxes, N–Z chart or enthalpy cycle there. If the
  note's words don't teach what the picture shows, the picture is beyond it.
- **Values and names are shown.** The guides were written for exam questions,
  where a letter hides the value being asked for. A note hides nothing: write
  every value and name. Where a kind must have a letter (an energy-level
  transition), the title says what the letter marks.
- **It sits where it is taught.** In the stop that teaches it, straight after
  the last block that gives what it shows: the sentence that introduces it, the
  rows that list its values, or the worked example whose numbers it draws.
  If its names are taught in a later stop than the thing itself (a column in
  one stop, its fractions in a table two stops on), it goes in the later one.
  Never after a stop's quick check.
- **One picture of one idea.** Don't add a figure beside a picture, trail or
  interactive that already shows the same thing. That is a swap, or nothing.
  A drawing of the thing itself (the column, the transformer with its turns
  and voltages) beside a trail of what happens in it is a different picture,
  and may be added.
- **A swap loses nothing.** Only a `figure`, a `line-graph` or a `flow` may be
  replaced, and never a drawing of a molecule (a skeletal or displayed formula,
  dot-and-cross): never an interactive (`practice`, `slider`, `predictor`, `sort`,
  `sequence`, `explorer`, `punnett`), a `trail`, a `compare` or a
  chromatography drawing. Everything the old picture told the student must
  still be in the new one or in the note's words: its values, its names
  (a curve's "Lemmings (prey)" is not kept by a curve called A), its read-off
  lines. If it would not be, leave the note alone. A graph that only shows a
  shape stays unless the stop gives the values the real curve needs.
- **The title is a plain phrase** saying what the picture is of: "Where the
  blender's energy goes", "The Krebs cycle". Sentence case, no full stop, at
  most 60 characters, and no board, paper or year. Leave the alt text out: the
  code writes it from what it drew.
- **At most two figures added to a note.** One is usual. (The guide's "at most
  two" was for a first draft; the road rebuild gave some notes more, and they
  keep them.)
- Molecules are not part of this pass: `ROAD_BRIEF.md` draws those from SMILES.
  Circuits and the older `food-web` are drawn by a model, so a note can't use
  them (a food web in a note is a `trophic-web`).

## What each kind can't do

Found in the first pass (55 figures in 45 notes, from 133 candidates). Read the
kind's guide all the same. Where a kind can't show what the note says, the
answer is none.

- `apparatus-step`: gas collection draws only the delivery arrow and the
  collector, and over water it draws a gas jar, not a measuring cylinder. The
  condenser drawings always label water in and out, put a thermometer level
  with the side arm, and collect in a beaker: not for a note that names
  another vessel ("a flask cooled in ice"). No fractional distillation, no
  calorimeter, no electrolysis cell.
- `cell-division`: its DNA graph prints 2C and 4C, and G₁, S, G₂. Only for a
  note that teaches DNA content in those words.
- `energy-levels`: needs 1 to 3 lettered arrows, so the title says what each
  letter marks. Name the 0 eV level "" unless the note says n = ∞.
- `enthalpy-cycle`: formation and combustion only; long species don't fit. No
  Born–Haber or solution cycle.
- `eye-optics`: parallel rays from a distant object only, so short sight, not
  long sight as "near objects blur". Its one label is "retina".
- `feedback-loop`: fixed words for each loop ("hypothalamus", "α cells",
  "β cells", "water potential", "hypothalamus and pituitary"). Every one must
  be a word the note teaches. One direction to a picture.
- `feynman`: the exchange line is labelled (γ, W⁻); the title names it.
- `hr-diagram`: 2 to 5 named stars, luminosity in Suns. Not for a note that
  names only the Sun or uses absolute magnitude.
- `math-curve`: values to 2 decimal places and curves named by letter, so it
  can't keep a named curve or hit most half-lives and RC decays exactly. Axis
  titles are at most 28 characters.
- `metabolic-cycle`: compounds, carbon numbers and CO₂ only: not the reduced
  NAD, reduced FAD or ATP of each step.
- `metal-lattice`: Li, Na, K, Mg, Ca or Al (no copper or iron), drawn with its
  charge and that many electrons to an ion; an alloy is always "larger atoms
  of a different metal".
- `orbit-diagram`: two fixed named bodies with built-in values, on circles,
  with velocity and force arrows.
- `oscilloscope`: the trace is a whole or half number of divisions high, and a
  volts-per-division setting is always printed.
- `polymer-unit`: addition polymers only, in square brackets.
- `sankey`: one stage; band names of one or two words; each band at least a
  tenth of the input.
- `transformer`: needs turns as well as voltages.
- `vector-diagram`: resolves one vector; on a slope it labels the normal
  contact force R, so the title says so if the note doesn't.
- `vessel-pressure`: tissue fluid only, and the arteriole end must be at least
  1 kPa above the oncotic pressure.
- `vsepr`: one simple molecule to a drawing; no complex ions, no C=C centre.
- No kind draws: a d-orbital splitting diagram, an electrochemical cell, a
  wire between magnet poles, a telescope, the specific heat capacity practical,
  glands on a body outline.

## The writer's report

One line for every note in the list, nothing left out:
`<id> | add, swap or none | <kind> | <address> | <why, in a few words>`

## The check (a different agent)

No person looks at a figure before students see it, so this check is the
review. `bun scripts/notes/figures-pass/gate.ts --ids <ids>` lists what each
note gained. For each new figure, read the whole note, then:

1. **Right picture.** It is what an exam would print for this idea at this
   level, and "What makes a figure right" holds, line by line.
2. **Right values.** Run `figure-block.ts brief <id> <address>`, which prints
   the figure's brief and what the code draws from it, and read that against
   the note. Every number, name and label matches the note's
   words. The gate lists numbers the note never states: work each one out from
   the note and be sure it follows.
3. **Right science.** Read `figure-block.ts guide <kind>` so you know what the
   code draws from the brief: which way each arrow points, which band is the
   useful one, which loop was chosen. It must say what that stop says.
4. **Right place and title.** After the block that introduces it; a title that
   names it plainly and gives no board, paper or year.
5. **Swaps** (the gate marks them `~`). Read the old picture in
   `git diff $(cat scripts/notes/figures-pass/BASE) -- scripts/notes/drafts/<subject>/<id>.json`:
   nothing it told the student has been lost.

Put right what is wrong with `remove` and `after`. A figure that can't be made
right comes out; if that leaves the note with no new figure, `restore` it.
Then, and only for a note whose figures you have fully checked:
`bun scripts/notes/figures-pass/figure-block.ts sign <id>`

Finish with `gate.ts --ids <ids>` and `validate.ts <subject> --ids <ids>`, both
clean. Report one line per note: signed, changed (and how), or restored (and why).

## Do not

- Change a word, a number, a stop, a quick check or an interactive in any note.
- Touch a note outside your list, or any note that was never signed.
- Run git (beyond reading a diff), load anything into the database, run
  prettier, or run any script that calls an AI model.
