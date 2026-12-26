# phys-011 Charge and current

## Audit

- [added] s1.b4 metal-lattice: the ions and free electrons of aluminium. The stop had a heading "Inside a metal wire" and nothing that showed the inside of one. Textbooks print this for conduction in metals. A sentence above it says what the circles, the 3+ and the dots are.
- [wanted] s2.b1: a circuit of one loop, a cell, a motor and a lamp, with an ammeter in three places, all reading the same. This is the picture papers print for the rule. No kind a note can use draws a circuit.
- [wanted] s1.b6: a length of wire with the free electrons drifting one way (an arrow on each) and, for `cambridge_igcse`, the conventional current arrow the other way. No kind draws moving charge in a wire.
- [wanted] cambridge_igcse.e0.b3: the test circuit, a cell, a lamp and a gap with crocodile clips. No kind a note can use draws a circuit.
- [accuracy] key idea: charge was said to flow "only" round a closed circuit. It does not in a lightning strike, which is this note's own `cambridge_igcse` worked example. The line is now about charge in a circuit.
- [accuracy] s1.b7: "every part of the loop starts moving" read as if the wires moved. It is the electrons all round the loop.
- [precision] s0.b1 and the nudge in s0.b3: "faster" and "how fast" made current sound like a speed. It is a rate, so both now speak of how much passes each second.
- [precision] s1.b6 trail, its description: electrons "drift at random" before the cell is connected. They move at random, and drift is what the cell adds.
- [precision] s3.b14 mistakes: added writing C for charge in the equation. Several schemes on `edexcel_igcse` refuse it.
- [readability] s1.b5 and s3.b5: both trails came with no words to bring them in. Each now has one line.
- [readability] s2.b1 rows: two leads ran on into their text and one was a sentence of its own. All three are now sentences. "Ammeter" had no meaning beside it.
- [readability] cambridge_igcse.e0.b1: the examples were not full sentences, and "metals such as copper, and graphite" could be read as calling graphite a metal.
- [readability] cambridge_igcse.e0.b2: the steps of the test came straight in with no word of what they are for.
- [readability] s3.b4: said "on one course" and "on the others". Now says plainly who needs the equation.
- [page] s3.b7 to s3.b13: four worked examples ran together, twelve numbered lines with nothing between them. Two subheadings now part them, and the practice question on charge (it was after all four) follows the two examples on charge.
- [page] `aqa` worked example, think line 1: on a phone the line broke between × and 3600. Now "multiply by 3600".
- [page] key idea, s3.b9, s3.b12, s3.b13 and the `edexcel_igcse` worked example's last answer line: an equation broke over a line, on a phone or on a desktop. Reworded, shortened or split.
- [site] s1.b4: as in chem-016, the drawing puts most of the electrons on its left side. In a note on current that could be read as charge collecting at one end. (Not fixed: quizzes use the same code. Tested fix: `scripts/notes/audit/fixes/metal-electrons.patch`.)

Worked through and found right: 1560 C, 420 C, 2.8 A and 18 minutes; the practice at both ends (19.8 C and 253.8 C, never more than one decimal place); the five checks (25 mA, 540 C, 160 A, 3.0 hours); every quick check; the tip on the unit against the schemes that give it a mark of its own; and the five worked examples against their questions and schemes (0.3125 A, 3.5 minutes, 3 A, 1440 C, 26 minutes).

## Check

11 of 14 changes confirmed, 3 altered. Seen on the phone from top to bottom in `aqa`, again in the `cambridge_igcse` and `edexcel_igcse` layers, and on a wide screen in stops 2 to 4.

- s3.b5: "Every calculation takes the same four steps" is not so. The last example under it changes its units at the end, and the quick check changes none. Now "Most calculations take these four steps".
- s3.b4: "core" was used in two senses in one paragraph, and a course with no Supplement doesn't use the word. The end now says "you need all of it".
- cambridge_igcse.e0.b2: "sorts any material" claimed too much for a lamp and a cell. Now "tells you which group a material is in".
- Picture, the five questions. s1.b4 metal-lattice: nine 3+ ions and three electrons for each, straight after the line that says what the circles, the 3+ and the dots are. Textbooks print it for conduction in a metal. The other metals the code draws put even more of their electrons outside the block, so aluminium is the best of them. It passes, and the `[site]` line on the uneven spread stands. (Left: quizzes use the same drawing. `fixes/metal-electrons.patch` waits for a yes.)
- s3.b14: the schemes that refuse C for charge in the formula are there, all on `edexcel_igcse`.
- The three `[wanted]` lines are right: no kind a note can use draws a circuit, or charge moving in a wire.
- Worked again: 1560 C, 420 C, 2.8 A, 1080 s and 18 minutes; the practice at both ends (19.8 C and 253.8 C); and the last answer line for `edexcel_igcse` (26.4, so 26 minutes).

Signed 2026-12-24 (fc40991f19).
