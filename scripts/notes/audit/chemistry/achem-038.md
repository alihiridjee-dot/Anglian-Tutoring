# achem-038 pH, Kw and strong acids and bases

## Audit

Addresses are the note's as it now stands. Every pH, concentration, mole, Ka, slider output, practice answer, check and exam answer was worked out again.

- [added] s2.b9: the stop says a tenfold dilution adds 1 to the pH, and that a very dilute acid never passes 7, with nothing to see. The two are now one graph. Every point was worked out from Kw, so the bend near 7 is in its true place. A line of words before it (s2.b8) says where it starts.
- [added] cambridge_alevel.e0.b2: a strong and a weak acid as particles, the picture textbooks use for "partly dissociated". The words before it (e0.b1) give the key, and say that real weak acids usually split far less than one in five.
- [pictures] s0, s1, s3, s4 and s5: nothing added. The pH scale, the graph of neutral pH and the route for a base are there already, and a mixture of acid and base is a sum.
- [accuracy] ocr_alevel worked example: 1.21 ÷ 1.26 × 100 is 96.0, not the 95.9 shown. The mass is now 1.208 g, as the line above it gives, and the last sum works.
- [accuracy] cambridge_alevel worked example: 2 × 3.214 is 6.428, not 6.429. One more figure is kept, so the sum is right as written.
- [accuracy] s2.b10: said a tenfold dilution raises the pH by "exactly 1". That fails for a very dilute acid, which the same stop describes.
- [accuracy] s2.b7 "Very dilute acids": "never goes above 7" was given for any temperature. It is now tied to 298 K, with the two points a scheme wants: the H⁺ from water can't be ignored, and the total is above 1.0 × 10⁻⁷ mol dm⁻³.
- [precision] s3.b6 "Warmer", checks[3]: "shifts right" had no reason. Schemes want "to oppose the rise in temperature".
- [precision] s3.b3: [H₂O] was said to stay constant. Schemes want almost constant, because so little dissociates.
- [precision] s3.b11: "heat favours" is now "a higher temperature favours".
- [coverage] s3.b8: finding Kw from the pH of pure water, which one course asks. The note only went the other way.
- [coverage] s4.b11: halving [OH⁻] when working back to a Group 2 hydroxide. Two courses ask it.
- [coverage] s5.b1 step 2 and s5.b3: equal amounts of acid and base, a strong base in excess over a weak acid, and two strong acids mixed. All are asked with the same method.
- [coverage] s1.b3 "The scale": a pH below 0. The slider stops at 0, and a scheme reaches a negative pH.
- [coverage] s2.b5: how to find the concentration after any dilution. The note gave only one answer, with no working.
- [coverage] cambridge_alevel.e0.b6 step 3 and e0.b10: the concentration of an acid from its pH and Ka, and the percentage ionised. Only this course asks them here.
- [left] A graph of log Kw against 1/T came up once, for one course. It is the straight-line method of the note on the Arrhenius equation, not this topic.
- [readability] s2.b5: "dilute it ten times" can also mean ten dilutions, one after another. Now "ten times more dilute".
- [readability] s2.b6: the dilution was squeezed into one sentence. It is now three lines of working with its question.
- [readability] s3.b2 and b3: the expression for Kc sat inside a sentence, and "fold it into the constant" said nothing. It has its own box, and the next line says what is multiplied.
- [readability] s4.b7 and b8: the pOH route was two formulas in one sentence. The second now has a box.
- [readability] s1.b5, s1.b7, s4.b3, s4.b5, cambridge_alevel.e0.b7 and b9: two worked examples ran straight into each other. Each now has a heading.
- [page] s0.b0 and s1.b0: small numbers with spaces between their zeros broke over the line on a phone, "0.000" then "01". One is now typed without spaces, the other as a power of ten.
- [page] s1.b8, s4.b10, the ocr_alevel answer and tip, cambridge_alevel.e0: the decimal point in a power sat low, so 10 to the −4.65 read like a comma. Typed another way, it prints in line.
- [page] s4.b10 and the ocr_alevel answer: the numbers in standard form now have brackets, so it is clear what is divided by what.
- [page] s5.b2: two sums shared a line. Each has its own.
- [page] aqa_alevel worked example: the expression for Kw and its value at 50 °C ran on in one line. Each has its own.

## Check

All four courses looked at on a phone and a desktop.

- s4.b10: 1.00 × 10⁻¹⁴ divided by the 1.9953 × 10⁻¹³ shown is 0.050118, not 0.050119. Put right in both lines that use it. The moles and the mass stay as they were.
- aqa_alevel worked example: a quoted question keeps its words. "The ionic product of water, Kw = …" is back as it was, and only the line break stays.
- cambridge_alevel.e0.b6 step 2: [HA] was always taken as the starting concentration. One question of this course has an acid that splits a lot, and that gives a wrong Ka. One sentence added: then use the starting concentration minus [H⁺].
- s2.b2 and s3.b10: reworded, with no line above to say why. Drawn both ways: on a phone the signed words broke an equation after its equals sign, and the new ones don't. Kept.
- s2.b9 and cambridge_alevel.e0.b2 pass the five questions and stay. No other picture is missing.
- [site] on a phone a short equality in a sentence can end a line at its equals sign: "Kw =" then "[H⁺][OH⁻]" in the `aqa_alevel` question, "[H⁺] =" then "[OH⁻]" in its answer. The question is quoted, so the note can't mend it. `holdTogether` in `noteFormat.ts` already holds a symbol and its number, and could hold two short symbols too. (Fixed 2026-12-26: a short equality stays on one line.)

All the other changes confirmed. Every sum, each point of the graph and the particles in the two boxes were worked out again and agree.

Signed 2026-12-25 (ed2193af88).
