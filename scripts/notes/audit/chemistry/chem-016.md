# chem-016 Chemical bonds and types of structure

## Audit

- [added] s1.b4, metal-lattice: sodium ions in rows with their delocalised electrons round them. The note draws an ionic and a covalent bond and had no picture of the third kind. `ocr` prints this one and gives marks for a labelled drawing of it.
- [added] s2.b3, particle-diagram: a giant ionic lattice beside simple molecules. The stop asks whether the strong bonds stop at small molecules or run all through, and only told the answer. s2.b2 reads the two boxes, and chlorine joins water as the example in s2.b1 because the picture uses it.
- [wanted] s4.b1: a ball-and-stick model and a space-filling model of one molecule, next to its dot-and-cross diagram. `ocr` sets such a pair for 6 marks. No kind draws either.
- [wanted] ocr.e0.b1: polymer chains side by side, one set with cross-links and one without.
- [pictures] Two added, two wanted. The predictor and the sort were worked through and stay.
- [accuracy] s3.b6: the sort said an ionic compound conducts "only when dissolved". It conducts when melted too, and hydrogen chloride, a simple molecule named in s3.b3, fitted the old words better.
- [page] s1.b1 to b3: the ions of sodium chloride came after the row about metals. The rows are split, with their words as they were, so each picture follows its own.
- [page] s3.b1: three column headings ended in a question mark, and a phone prints a colon after it. The marks are gone.
- [page] the `ocr` worked example: "the table" was three lines of prose. It is a table again.
- [coverage] s3.b5: from the data to the structure, in four rows. Most `ocr` papers ask for this, often for 6 marks, and the note only went the other way.
- [coverage] s3.b3 "Bending": the sort asks what is brittle and what bends, and nothing had taught it. `ocr` also asks why metals are malleable.
- [coverage] ocr.e0.b1: cross-links, and that many polymers are flexible. That course asks about both.
- [coverage] s0.b0: why atoms bond at all, which is to end up with a full outer shell.
- [precision] s0.b2: an ion can be a group of atoms too. An electrostatic force can also push, so the second term is now the schemes' phrase, "electrostatic force of attraction".
- [precision] s4.b2 "2D drawing": it gets the angles between bonds wrong as well, which `ocr` credits.
- [left] s1.b5: "atoms sharing delocalised electrons" for metals is the `aqa` spec's own wording, and s1.b3 has the fuller one with ions.

## Check

All 12 changes confirmed, two of them altered. Looked at on the phone in all three layers and on the desktop.

- Altered, s1.b4: the picture was of sodium, and the code put eight of its nine electrons outside the block of ions, so it showed electrons round a metal and not through it. It is now magnesium, with 18 electrons and some in the gaps between the ions, the same metal as in chem-025. The title names it.
- Altered, s2.b2: box B is drawn as a liquid, and chlorine is a gas at room temperature. The line now says B is liquid chlorine.
- s1.b4 then passes the five questions: nine 2+ ions and two electrons for each, in rows, straight after the line that says what the sea is.
- s2.b3 passes them: ten black and ten white in turn, touching, and nine white pairs lying at random. It shows the one thing the stop asks, where the strong bonds stop.
- [site] The metal-lattice drawing leaves most electrons round the outside: eight of nine for a 1+ metal and 13 of 18 for a 2+ one. Papers draw them in the gaps between the ions. It shows here at s1.b4 and in chem-025. (Not fixed: quizzes use the same code. Tested fix: `scripts/notes/audit/fixes/metal-electrons.patch`.)
- s3.b5: each of the four lines was tried on the substances in the `ocr` schemes, and each comes out as the scheme has it.
- s3.b6: all seven items worked. Each has one home, now that the first one says melted too.
- s3.b3, bending: `ocr` gives one mark for the layers or ions and one for sliding over each other. The row has both.
- ocr.e0.b1: cross-links as covalent bonds, chains that can't slide, and a higher melting point are all in that course's schemes.
- s4.b2: that course credits wrong bond angles as a limit of a flat drawing.
- The `ocr` table matches the question it is quoted from.
- Both [wanted] lines are right: no kind draws a ball-and-stick model or polymer chains side by side.

Signed 2026-12-23 (6ea153b821).
