# For the summary

Things the runner saw that no note's audit file says. Fold them into
`SUMMARY.md` at the end.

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
`git apply scripts/notes/audit/fixes/<name>.patch` puts one in.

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
notes stood before the re-read (33%). They are live. About seven batches would
give them the same pass, if Ali wants it. Signed notes don't come up in `next`,
so it needs a list of its own: the 56 are the notes whose audit file was added
before 22 December.
