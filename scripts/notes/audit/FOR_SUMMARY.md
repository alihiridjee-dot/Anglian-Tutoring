# For the summary

Things the runner saw that no note's audit file says. Fold them into
`SUMMARY.md` at the end.

## Where the first run stopped (25 December 2026)

- It stopped when the session that set it up passed on that Ali wants the branch
  merged and the A-level notes left done in a new session. 433 of the 626 notes are signed.
  No note was put back, and none is half done. `next` gives the 193 left: chemistry from
  achem-077, then biology, then physics. 46 more are on hold (`HOLD`).
- **A question Ali has not answered.** Up to batch 45, one helper wrote eight notes and
  another checked them. On 25 December Ali asked for a new helper for every note. Four
  notes done in batches were then picked at random and checked again singly: chem-054,
  phys-088, achem-013 and bio-091. They had 30 faults between them: 3 were wrong
  science, 13 were a marking point that no stop taught, and 14 were wording or layout.
  All are corrected. The other 350 notes done in batches may well have as many each.
  Ali has been asked whether to check them again one by one. `SECOND_CHECK.md` holds the
  instructions, and it takes about 18 minutes a note.
- **The merge with main was tried** in a scratch copy on 25 December. There was no
  conflict, and every test, the type check and the linter pass. Main stacks a fraction
  made only of concentrations, top over bottom, as exam papers print it. That changes
  ten chemistry notes, and their formula boxes were looked at on a phone and a computer.
  They read better. In achem-034 an arrow pointed at the "/", which is then not drawn, so
  that box was put right. The live site has this fault now, in the old text of achem-034
  and achem-043. Loading the new notes puts it right.
  Until the new notes are loaded, the site draws the old text with the new page code. That
  was tried too: all 672 notes with their old text pass the validator, but for ibio-002,
  which fails on main as well. 60 of them, picked at random, were opened at 390 px, and
  nothing ran off the page or was cut.
- **Length.** The 18 notes from achem-050 to achem-074 each grew by about a fifth, which
  is all `gate.ts` allows and about 400 more words for a student to read. The helpers had
  been told to add every missing marking point and not to keep the note short. `WRITER.md`
  and `CHECKER.md` now ask for a tenth, as the notes done in batches had.

## Waiting for the next page pass (due at 530 notes)

- The notes' own equation boxes can still end a line at a plus sign: 26 boxes in 21 notes
  at 390 px, such as chem-040 and phys-061. No equation strip in a question or on a card
  does now. Keeping each plus with what follows it is one line in `LabelledFormula.tsx`,
  but at each width it makes one to three equations of two lines take three.
- A formula too long for its line drops its last H₃, 3, H or OH on a phone 360 px wide
  (achem-066, 080, 084, 085, 086 and 089). At 375 px only the last two do, and at 390 px
  none does. The page could shrink a formula of one word to fit.
- Two need a new setting in the notes' format: a graph whose axis falls, for a spectrum
  (achem-091), and a key the note can set for the two-pulls animation (chem-087).
- The label over an equation prints in capitals. Cl• comes out as CL•, and NO reads as
  the word "no". In the same typeface a lone O looks like a zero. The notes that had
  these are reworded, so this is only to stop new ones (achem-056, 057, 059, 075).
- Every other `[site]` line that has no "(Fixed", "(Left" or "(Not fixed" after it.

## Other things

- **ibio-002** (on hold, so not touched): its bar chart "Daily energy needs" is
  never shown. A bar chart's labels can be at most 14 characters, and three of
  its five are longer ("woman, desk job", "woman, pregnant", "woman, very
  active"). Shorter labels bring it back.
- **Crowded graph labels on a phone**: bio-117, phys-026, achem-027, achem-004 and
  partly bio-056, as they were on 25 December. Look again at the end.
- **F = BIl in phys-083 and aphys-073**: a capital I and a small l look the same
  in both of the site's typefaces, and neither has an l with a tail. Both have
  the curly ℓ, which would tell them apart. The exam papers print an l.
- **Four notes on hold still point where a student may not be able to go**:
  bio-129 (s3.b2), bio-130 (s0.b1), phys-091 (s4.b2) and ichem-006 (s3.b4) say
  "the next note" or name a note that one of their courses doesn't have. The
  same fault is out of every signed note.
- **Seventeen of the notes on hold** have no stops (ibio-007 to ibio-017,
  ichem-007 to ichem-012), so they still show in the page's older layout.
- **Edexcel IGCSE, single subject or Double Award**: a point whose code ends in B,
  C or P (such as 8.13P) is only for the single subject. 104 notes have one. 30 of
  them carry a "(Biology only)" kind of line and 74 say nothing. The site has no
  Double Award course, so this matters only if some students take it.
- **Circuits**: the biggest group of missing pictures after lab set-ups, plants and
  body drawings, about 35 in 19 notes. The site draws circuits for questions with
  a paid model whose layout is then checked, and a note's pictures are drawn by
  code alone, so no note can have one. One circuit drawer in code would fill them.

## Five fixes ready for a yes

Each is a small change to code that quizzes and marking use too, so it is not
made. Each is tested, alone and with the others, and the full test run passes.
`git apply scripts/notes/audit/fixes/<name>.patch` puts one in. All five still applied
on 25 December. (`short-equality.patch` is not one of these: it went in with
the page pass at 450 notes.)

- **`table-first-column.patch`**: on a phone, a table whose first column holds
  numbers shows each row's first number with no name: a bare "5", now "pH: 5".
  It affects 42 tables in 37 notes: 24 of the notes' own and 18 in worked exam
  questions. It also leaves out the colon after a heading that asks a question
  ("Use it?:"), in three notes (`src/components/Shared.tsx`, `DataTable`).
- **`particle-symbols.patch`**: the two numbers in front of a symbol are stacked
  only when it starts with a capital. A neutron, an electron, a proton and an α
  show the top number, then the bottom one. The notes now stack them as exam
  papers do. This does the same for quizzes and exam questions
  (`src/components/Shared.tsx`, `SciText`).
- **`metal-electrons.patch`**: in the drawing of a metal, most of the delocalised
  electrons were outside the ions, and with 2+ and 3+ ions most were on the left.
  This spreads them between the ions. The number of electrons is the same. It is
  used in chem-016, chem-025, chem-105, achem-017, phys-011, phys-018, phys-021
  and iphys-007 (`src/lib/figures/kinds/metalLattice.ts`).
- **`orbit-label.patch`**: in the drawing of two orbits, the inner body's name
  stands beside the outer orbit, so it seems to name that one. This joins the
  name to its own body with a line. It is used in phys-060 and phys-088
  (`src/lib/figures/kinds/orbitDiagram.ts`).
- **`digit-x.patch`**: the site's body typeface draws an x straight after a digit
  as a multiply sign, so 2x reads 2×, and a hyphen after a digit as a minus, as in
  butan-2-ol. The notes' page no longer does. This moves the same line up, so
  quizzes, tasks and exam questions stop too (`src/styles.css`). No page types an x
  to mean times.

## Checked by a script (24 and 25 Dec), over every note unless it says otherwise

- About 6,000 sums, 1,657 chemical equations, 44 nuclear equations, the working
  of 454 practice questions, the relative formula masses, the electrons in every
  drawn atom, and 2,075 worked exam questions against the real ones. Another
  219 exam questions, in the notes done before this run, had no pack here to be
  compared with.
- The practice questions: over their whole range none gives an impossible number,
  and read by eye the values are believable. Three printed an answer without its
  unit (achem-052, achem-053, achem-071), which their writer gets.
- What didn't match is in `redo/`, one file a note: for notes not yet re-read,
  the writer gets it (abio-006, abio-025, abio-073, achem-018, achem-019,
  achem-038, aphys-025, aphys-033, aphys-037). Four signed notes had one small
  slip each, corrected and signed again on 24 December: chem-062, aphys-020,
  bio-101 and phys-041.
- The "Check yourself" cards: all 3,307 show enough points for their marks, and
  the 323 that ask for a number of things carry the marks to match.
- The labels of 2,391 parts of formulas, and the places of the right answers in
  4,189 quick checks (even on the page: 1,304, 1,369 and 1,280 in first, second
  and third place). In the notes already re-read the right answer is much longer
  than the others in 7%, and in those to come in 21%.
- Spelling, common slips of English, a and an, board names and UK spelling: none
  wrong in any note.
- 655 notes at 360 px, a small phone (all but the 17 on hold in the older
  layout): nothing sticks out of the page or is cut off.
- Text against its background, in 26 notes: all easy to read but one of the
  site's own colours. White on the biology green is 3.4 to 1, and 4.5 is the
  usual minimum for small text. It shows in the chosen chips of biology's
  activities and on the ticks.
- What a student taps on a phone, on every control in 12 notes. The README asks
  for 44 px. The activities' chips answered over 26, their arrows over 32, a
  graph's key over 24, a slider over 16 and the answer box over 38. All now
  reach 44, or meet their neighbour where rows of chips sit closer than that.
  The chips look the same. The activities' buttons (Check, Reset and so on) were
  the only square ones on the site, and now have the site's round corners.
- An accessibility audit (axe) of 72 notes, and of 41 after every control had been
  used: one thing to change. A step's name was a heading at the wrong level in 581
  of the 869 step lists, so a screen reader put it under "Quick check". Fixed, and
  nothing looks different.
- Thirteen whole notes read as a student sees them, nearly all from top to bottom,
  twelve at a phone's size and three on a computer: they read well.
- Lines that ended inside a bond (C–H), a group (–OH) or a bond's value: 25 of 1,440 on
  a phone. And 38 that ended inside a value ("47" then "kΩ", "θ =" then "30°"), in
  titles and where the value is in bold. Now none does.
- The results of 215 sliders. The unit was smaller than its number, so "3.0 V" read as
  "3.0 v". It is now the same size.
- The lines under an equation, 220 lists on 144 pages: on a computer 116 stood well to
  the left of their equation, and now all stand under it.
- Small figures and bold words, about 260,000 on 2,471 pages (every note, for every
  course): in none has a gap opened inside a formula or a sentence.
- The words in 1,167 drawings on a computer. Test tubes and the electrolysis cell
  were drawn so large that their words were 26 px and their answers were off the
  screen. Now all are between 11 and 20 px, but for the walkway's little people and
  the chromatogram, which look right.
- Every line the page writes for itself, found by pressing each control in the
  activities of 650 notes: the science is right. Two slips of English were in the
  page's code ("After 1 half-lives", "1 minutes") and are fixed. Three signed notes
  had the same slip in a practice question ("after 1 days"): bio-008, achem-001 and
  phys-019, corrected and checked again on 25 December.
- The description of every picture, which a screen reader speaks to a student who
  can't see it (3,301 of them). Each number, direction, marked letter and kind of
  picture was set against the picture itself, and none is wrong. Six said too little
  and are rewritten: phys-022, phys-065, phys-067, iphys-010, iphys-011, iphys-015.
- Every phrase that points at a picture or a table ("the graph below"): 906. In the
  finished notes each one points at something on the page.
- The "Check yourself" cards on a phone's screen: 198 cards in 40 notes, none blank.
- Moving pictures with a phone's "reduce motion" setting on: all 17 kinds still show
  their point standing still.
- Biology's sliders had a near-black bar in Chrome and on Android phones, because the
  subject's green is a shade too light for the browser. The bar is now light grey, as
  in the other two subjects.
- Words touching the outline of a shape, measured from the ink of the letters:
  1,061 still pictures, and 256 states of the drawn activities. One was found,
  the substrate's name in the enzyme activity, and it is fixed. A graph's pale
  grid lines do pass behind the names of its curves, which have a clear edge
  round them for that.
- Every sentence that names another note or another stop: each one exists. 27
  signed notes said "the next note", which was wrong on about 40% of the courses
  reading it, and now name it. Another 15 pointed to a note that at least one of
  their courses doesn't have; those pointers are out.
- The terms that more than one note defines (about 640), and common values such
  as the speed of sound: no two notes contradict each other.
- Every new or redrawn picture up to phys-087 and iphys-008, 376 of them, looked
  at together at a phone's width: nothing wrong or unreadable beyond what is
  listed here (the lopsided electrons, the orbit labels, small graph labels).
- A tablet's width (768 px), in 164 notes: nothing sticks out or is cut off.
- The molecules: all 227 skeletal and 49 displayed formulas, read back from their
  drawings, are the molecules their names say, with E and Z and the optical
  isomers the right way round. So are 432 names printed with a formula.
- Chemistry and biology facts: 82 electron configurations, the charge on 234
  complex ions, the oxidation states, the numbers of isomers and of NMR
  environments, the fragment masses, and every DNA and mRNA sequence. All right.
- 144 sums with an angle, a log, a root or a power of e. One slip, in aphys-050,
  which its writer gets: ln 2 ÷ 5730 is 1.210 × 10⁻⁴, not 1.209 × 10⁻⁴.
- The very smallest phones (320 px), all 655: four A-level chemistry notes lost
  the end of a long formula, and that is fixed on the page.
- Words printed over other words, in the 1,009 pictures that have any, on a phone
  and on a desktop: none, now that the names under a crowded chromatography plate
  are set in two rows. The drawn activities were tested in every option and at
  both ends of every slider (256 states): one key ran together, and that is fixed.

## The first two drawings to add for A-level chemistry

Curly arrows. Eleven notes teach a mechanism (achem-067, 070, 071, 073, 074, 076,
077, 078, 080, 081 and 088), every A-level course asks students to draw one, and no
kind can: the notes tell the arrows in words. `displayed-formula` already knows where
each atom and bond is, so it may only need an option for an arrow that starts at a
bond or a lone pair and ends at an atom or a bond, with the lone pairs drawn.

The Born–Haber cycle as a ladder of energy levels: a line for each step with its
species, and arrows up and down between them. Every A-level course prints it, it can
be a drawing the student has to complete, and the site has no kind for it.
`energy-levels` draws an atom's levels only (n = 1, 2, 3, in eV). The notes show the
cycle as boxes and arrows instead, which has the steps but not their heights.

## Missing pictures that a kind the site has nearly draws

Most of the `[wanted]` pictures need a drawing the site has no kind for. These
need only one more option on a kind that is already there, so they are the cheap
ones to ask for first. (Add to this list from the A-level notes.)

- The orbits without their force and speed arrows, as satellites over the Earth:
  iphys-011, phys-074. With an ellipse, for a comet: iphys-014.
- The Hertzsprung-Russell diagram with absolute magnitude up the side: iphys-016.
- A bar chart whose bars touch, which makes it a histogram: bio-103.
- The Periodic Table with some boxes shaded, or with words in one: chem-008,
  chem-009, chem-029.
- Particles with a + or a − in them, or with arrows for how fast they move, or in
  a smaller box: chem-014, chem-019, chem-070, phys-031.
- An energy profile with numbers up the side, or with two flat lines and no
  curve: chem-061 (twice), achem-018. With one head on its ΔH arrow, pointing at
  the products, as A-level papers mark it: achem-018. (The quizzes' arrows have
  two heads and a letter, as papers print them, so that stays for them.)
- A curve with the area beyond a line shaded, for the molecules with more than
  the activation energy: achem-027 (three times), achem-028.
- A Sankey diagram with two stages: phys-006.
- Forces drawn into a box, not only out of it, or two in one direction: phys-047,
  phys-051, phys-056.
- Rays in a semicircular block, for the critical angle: iphys-009, phys-068,
  phys-070.
- Three vectors joined tip to tail: phys-046.
- A line graph with a scale on each side, or with a triangle under its tangent:
  chem-096, chem-067.

## The 56 notes finished before this run

They were read under the older brief, which didn't add pictures or list the ones
missing. The figures pass of 8 December had given eight of them a picture
(achem-003, achem-007, aphys-004, aphys-041, chem-002, chem-076, phys-002,
phys-076). 133 of their 381 stops have a picture (35%), about where the GCSE
notes stood before the re-read (33%). They are live. Ali may want them to
have the same pass, with a writer and a checker each. Signed notes don't come up in `next`,
so it needs a list of its own: the 56 are the notes whose audit file was added
before 22 December.

## Missing pictures by group, after 433 notes

653 pictures in 334 notes. A note can ask for several.

- Lab set-ups: 141 in 109 notes
- Leaves, stems, roots and whole plants: 53 in 29 notes
- Organs and tissues, cut open or in the body: 45 in 29 notes
- Viruses, bacteria, blood cells and other cells: 40 in 34 notes
- Molecules, lattices and polymer chains: 39 in 29 notes
- Circuit diagrams: 34 in 19 notes
- Waves, light and sound: 33 in 20 notes
- Magnets, motors and static electricity: 31 in 16 notes
- Forces and motion: 31 in 22 notes
- Space: 19 in 10 notes
- Atoms, nuclei and radiation: 18 in 10 notes
- Electrolysis and electric cells: 16 in 13 notes
- Molecules in 3-D or side by side: 15 in 12 notes
- Maps, landscapes and rocks: 15 in 14 notes
- DNA, chromosomes and how a protein is made: 14 in 11 notes
- A graph or chart that needs real figures looked up: 13 in 11 notes
- Enzymes, antibodies and food molecules: 11 in 8 notes
- A graph or energy diagram with one thing added: 11 in 10 notes
- Bonds breaking, radicals and ions as dot-and-cross diagrams: 10 in 7 notes
- Reaction mechanisms with curly arrows: 9 in 6 notes
- The Periodic Table, the pH scale and other plain diagrams: 9 in 8 notes
- Not grouped yet: 9 in 8 notes
- Animals, people and other drawings: 8 in 8 notes
- Electron clouds and catalyst surfaces: 7 in 7 notes
- A molecule with a part numbered, ringed or marked: 6 in 5 notes
- Energy ladders and cycles with values: 6 in 6 notes
- Moving particles: 6 in 5 notes
- Cubes and wires cut up: 4 in 4 notes

## What changed on the notes' page

Each was a commit of its own, tested, and looked at before and after.

- An arrow's highlight covers all of what it points at
- A value and its unit stay on one line
- A formula box always has its equals sign
- The chromatogram's button suits paper as well as a plate
- The gas syringe reads as the box under it does
- A long key word is never cut in two
- No line's name sits across a graph's axis
- A graph's words can be read on a phone
- An arrow never runs over another label's words
- The flame test's wire has its loop, at the hottest part
- The wave's words are never cut off
- The drawn scenes' words are larger on a phone
- A long formula breaks at its equals sign or its arrow
- A cell diagram breaks at its salt bridge
- A metal from a molten salt is drawn as drops
- The ring round a stop keeps off its heading on a phone
- A line graph's bottom axis is named in the picture
- A line graph opened full size keeps its key
- Ordering cards leave room for long words on a phone
- The sex inheritance square writes XY, not YX
- A fraction and its "× 100" stay together on a phone
- The stopping distance road can be read on a phone
- A small drawing no longer sits in a mostly empty box
- The points on a graph's second line take that line's colour
- A nuclear symbol never splits across two lines
- A formula, a symbol or a unit in a heading keeps its own case
- J/kg °C and carbon-14 stay on one line
- Kg m/s, S-waves and β-glucose stay on one line
- An icon the colour of its badge has a light edge
- Particles touch in the slider's solid and liquid
- A negative number has a minus sign, not a hyphen
- A practice that asks for decimal places shows all of them
- A slider's bar sits with the result it measures
- Big numbers are written as exam papers write them
- A right answer typed with its unit is right
- The line under a wrong answer says it properly
- A checked row says right or wrong without its colour
- A self-test clue doesn't print its own answer
- A small letter typed with _ or ^ is drawn small
- Every small letter is in the page's own typeface
- An energy change's letters are low, and the standard sign is one sign
- A label typed at full size is drawn low: Ka, pKw, Kc, Rf, Vmax, t½
- A particle's two numbers are stacked, as a nuclide's are
- The chromatogram's own sum prints Rf with its small f
- A sub-heading that wraps keeps its two lines together
- Pi, inorganic phosphate, is drawn with a low i
- A long formula stays on a very narrow screen
- The names under a crowded chromatography plate can be read
- A line no longer ends between "sin" and its angle
- The key under a catalyst's energy profile no longer runs together
- An x after a digit is no longer drawn as a multiply sign
- Ksp, Kpc and Kstab are set with small letters, as Kc is
- An equation's title no longer leaves one word on its second line
- The activity buttons have round corners like the rest
- Small controls are easy to tap on a phone
- The substrate's name stands clear of its shape
- An ion's name in the tap-a-part activity is set like the rest
- A step's name is a heading at the right level
- A peak's name stands clear of its area
- The names under a row of test tubes can be read on a phone
- The electrolysis cell is as wide as the other drawings on a computer
- Biology's sliders have a light bar, like the other subjects'
- "1 half-life" and "1 minute", not "1 half-lives" and "1 minutes"
- A line never ends inside a bond, C–H, or a group, –OH
- "an orange-red flame", and a plate's result says its name once
- The lines under an equation stand under it
- A value stays on one line in titles, and after an = when it is bold
- A slider's result has its unit at the size of its number
- An equation in a question or on a card starts its next line with the plus sign
- A line never ends inside a name such as 2,3-dibromobutane
- "pH 7", "Group 2" and "m/z 43" stay on one line
- A line never ends after the dash in 60–70 or in C–OH
- A short equation such as F = ma or V = IR stays on one line
- The coordinates of a point, such as (0, 0), stay on one line
- An older phone, or Windows 10, shows an older icon, not an empty box
- A line's name on a graph never lands on a thin, tall peak
- A sum in brackets, such as (13.6 − 19.6), stays on one line
