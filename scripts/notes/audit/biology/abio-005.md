# abio-005 Testing for biological molecules and chromatography

## Audit

- [accuracy] s1.b4 predictor, sucrose, Benedict's result: read "Stays blue: non-reducing sugar", as if a blue tube showed a non-reducing sugar (water stays blue too). Every other result gives what was seen, then what it shows. Now "Stays blue: no reducing sugar"; the option's own explanation already says why.
- [precision] s2.b2 steps, first step, reason: "sugar that was already there" (the sucrose was already there too). Now "reducing sugar".
- [coverage] s2.b2 steps, last step: the steps only read a sample that stays blue the first time. A question in one course's pack has a sample that changes colour a little at first and goes redder after hydrolysis, and wants a non-reducing sugar found in it. Added one sentence on that case.
- [accuracy] s2.b3 tip: said a sample that is "mostly" sucrose stays blue. Any reducing sugar in it changes the colour, which the `cambridge_alevel` worked example relies on. Now "whose only sugar is sucrose".
- [readability] s3.b3: the second sentence ("The fraction of the volume that is stock is the fraction of...") takes two readings. Now says it with a half, then "any fraction".
- [page] s3.b6 quick check: its answer was printed two blocks above, in the last line of the worked block, and it used the stock concentration and the volume of a question in one course's pack. New numbers (5.0% stock, 10 cm³, 1.0%: 2 cm³ of stock and 8 cm³ of water); the options and both replies reworked to match, the answer still the first.
- [page] checks, question 4: used the same stock concentration and volume as that pack question. New numbers (10% stock, 50 cm³, 4%): 4 ÷ 10 × 50 = 20 cm³ of stock, and 30 cm³ of water.
- [readability] cambridge_alevel.e0.b0: "semi-quantitative" is in the stop's heading and in the worked example but was never explained. Added one short sentence.
- [accuracy] cambridge_alevel.e0.b2, second item: said to keep the heating time the same for every tube, but in the timing method the time is what you measure. Heating time taken out here; the colour-standards row just above already says it. The volumes are now named.
- [readability] cambridge_alevel.e0.b2, third item: "lies between the two standards it falls between" went round in a circle. Now the unknown's concentration lies between those of the two standards its result falls between.
- [coverage] ocr_alevel.e0.b2: never said why a colorimeter is better than matching colours by eye, which a question in the pack asks. Added one sentence: it gives a number, so the result does not rest on a judgement of colour.
- [precision] ocr_alevel.e0.b3, "Filter": "a filter the solution absorbs" (it absorbs light, not the filter). Now "a filter of a colour the solution absorbs strongly".
- [readability] ocr_alevel.e0.b6 subheading: "TLC" is used from the next block on but was never introduced. Added "(TLC)".
- [readability] ocr_alevel.e0.b7: "baseline" is used by the Rf arrows and by the practice without being explained. Added to the key words, before "Solvent front".
- [accuracy] ocr_alevel.e0.b11, where line: Rf "is always less than 1"; a solute that keeps up with the solvent front has an Rf of 1. Now "never more than 1".
- [precision] ocr_alevel.e0.b12, worked line 1: "5.6 cm up" and "8.0 cm up" did not say from where. Now above the baseline, as the arrows say. 5.6 ÷ 8.0 = 0.70 is right, and matches the plate drawn above it.
- [accuracy] ocr_alevel.e0.b13 practice: its 2% tolerance refused the correctly rounded answer for 17 of its 252 pairs (10 mm and 120 mm: the working shows 0.08, and 0.08 was marked wrong). `tolerance_percent` taken out, so the usual half a unit in the last place applies and every rounded answer is accepted, as in the model note. Ends worked through: 10 ÷ 120 = 0.08, 80 ÷ 90 = 0.89.
- [left] s3.b4 and s3.b5: the worked block and the practice use the same stock concentration and volume as that pack question. They are the teaching, and the rule is for checks and quick checks, so they stand. Their sums are right (15 and 5, 10 and 10, 5 and 15 cm³; practice 2 to 18 cm³).
- [left] `ocr_alevel` worked example, third answer point: "serial dilution" is not taught in the note, which makes its standards by proportional dilution. The scheme credits the word, so it stands.
- [left] ocr_alevel: pack questions bring in a glucose test strip, and credit a biosensor as another way to find a concentration. The spec wording in the pack names neither, and the note already teaches another answer that is credited (matching to colour standards, s3), so nothing was added. Worth a look if the full specification lists them.
- [left] key idea, last sentence: about chromatography, which only the `ocr_alevel` stop teaches. It matches the title, so it stands.
- [left] s1.b1, first row: "about 80 °C" for the water bath; pack questions use a hotter bath or say "boil". Either heats it enough, so it stands.
