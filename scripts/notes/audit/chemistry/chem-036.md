# chem-036 Concentration in mol/dm³

## Audit

- [added] s0.b3 shape-sizes: every calculation in the note divides by 1000, and nothing showed why. Now a cube 10 cm along each edge, straight after the new meaning of dm³ that gives those numbers. No other chemistry note shows it.
- [wanted] s4.b0: a burette over a conical flask, with both volumes and the one known concentration marked. Textbooks print it beside this calculation. No kind draws it.
- [pictures] No particle picture for adding water in s3: the boxes are all drawn the same size, so the diluted one would show fewer solute particles, which is the mistake that stop corrects.
- [accuracy] s0.b1: said the whole note is Supplement content on one course. One of its two spec points there is for everyone (that concentration can be measured in g/dm³ or mol/dm³). Now says so.
- [coverage] s0.b2 "mol/dm³": the `edexcel` question is written in g dm⁻³ and mol dm⁻³, a form the note never explained. One sentence added.
- [readability] s0.b2: dm³ had no meaning of its own. Added as the first key word; "(1000 cm³)" moved there from "mol/dm³".
- [readability] s0.b0: "solute" was used with no meaning. Now "(the dissolved substance)", and "in each dm³" is now "in each dm³ of solution".
- [page] s1.b1 to b6: three equations were followed by three worked examples, so a phone showed 1, 2, 3 three times in a row. Each example now sits under the equation it uses. Nothing in them changed.
- [page] s2.b1 to b4: the same with two equations and two examples. The same fix.
- [coverage] s2.b6, new third step: an `ocr` question asks how to make up a solution of a given concentration. The steps stopped at the mass. Now: dissolve, then add water up to the volume of solution, with the reason.
- [readability] s4.b1 trail: "c × V" and "moles ÷ V" used letters the note never gives a meaning to. Now "Concentration × volume" and "Moles ÷ volume", as in s1.
- [site] `look.ts` can't draw this note. It waits for a heading with the title's exact characters, and the page writes the ³ of dm³ as a raised 3. It was looked at with a copy of the script that waits for the main heading instead. (Fixed 2026-12-23.)

## Check

All 12 changes confirmed. Looked at on the phone and the desktop with a copy of `look.ts` that waits for the title with its ³ read as a 3, and every sum was worked again.

- The cube passes the five questions: textbooks print it for this unit, 10 × 10 × 10 = 1000 is in the key word just above it, all three edges are drawn equal and marked 10 cm, and nothing else is said.
- The three examples in s1 and the two in s2 were compared word for word with the old ones: only their places have moved, and each now uses the equation above it.
- The new step in s2.b6 gives the volume as the volume of solution, which is what the `ocr` question turns on.
- The [wanted] line and the choice of no particle picture in s3 are both right.
- [site] s2.b1 and s3.b1: the coloured patch behind Mᵣ ends under the M, so the small r hangs out of it. It can still be read. (Fixed 2026-12-23.)

Signed 2026-12-22 (e7f6e3e49c).
