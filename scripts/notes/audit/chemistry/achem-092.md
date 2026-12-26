# achem-092 NMR spectroscopy

## Audit

Addresses are the note's as it now stands. All 43 mark schemes held were taken point by point (20 for `ocr_alevel`, 7 for `edexcel_alevel`, 4 for `aqa_alevel`, 12 for `cambridge_alevel`), and each point was matched to a line that teaches it. Fifteen are multiple choice and held as a letter only. Ten were settled by their science. For the other five the options are missing, so only the topic could be matched. Every environment count, area sum, shift and splitting was worked again, with all six molecules of the picker. The shared stops and each course's own parts were looked at on a phone before and after, and on a desktop after. On the phone every option of every quick check and of the picker was tapped, every card was turned over and both new graphs were opened full size. Nothing ran past the edge at twelve widths from 320 to 430 pixels.

- [added] s4.b2 line-graph: the four splitting patterns side by side, with the number of lines and the name under each. The stop gave names and ratios and never showed one, and a student has to know them by sight. The tallest line of each is drawn to the same height.
- [added] s3.b6 line-graph: a spectrum with its integration trace. The stop described a trace, worked one out and set one in check 4, but showed none. The peaks have areas 3 : 2 : 3 and the steps are to scale. The peaks sit where those of methyl propanoate do, the isomer that s5.b7 asks about.
- [wanted] s1.b5: the ring of chlorobenzene with its mirror line dashed in and its carbons lettered, the same letter for two that match, as textbooks print it. The molecule kinds can't put a line or a letter on a ring.
- [wanted] s6.b2: the displayed formula of TMS, with Si in the middle of four CH₃ groups, so the 12 matching H can be seen. No molecule kind takes Si.

- [accuracy] s1.b0, s5.b0: "every NMR question" and "exam questions give you a spectrum" were too strong. Some ask about TMS or a solvent, and some give the molecule. Now "most" and "often".
- [accuracy] s1.b1, step 4: said that an O–H or N–H proton is an environment of its own. Two that match share one, as in a diacid.
- [accuracy] s1.b4: "the two carbons next to the Cl" could be read as two carbons bonded to it. The line also never said where the other two go: they sit on the mirror line.
- [accuracy] s2.b5, fourth row: called the carbons of a benzene ring C=C carbons.
- [accuracy] s4.b6, second row: a quartet doesn't always mean a CH₃ next door. Any 3 H do it, such as a CH₂ on one side and a CH on the other.

- [precision] key idea: the area gives the relative number of protons. It said that the area counts them.
- [precision] s1.b0: "equivalent" is used in s4 and s6 and was explained nowhere.
- [precision] s2.b1, first row: "reference" as another name for the standard, which schemes for `edexcel_alevel` and `cambridge_alevel` use.

- [coverage] s1.b1, step 2: the mirror line can pass through the middle of a bond. Check 6 rests on that, and `ocr_alevel` and `cambridge_alevel` ask for it.
- [coverage] s1.b1, step 3: spoke only of H atoms. CH₃ groups on one carbon share a carbon environment too, and the `ocr_alevel` worked example turns on it.
- [coverage] s1.b6: the carbons in a ring's side groups, which every course asks a student to count and the note never mentioned. Also two different groups on one ring, for `ocr_alevel`.
- [coverage] s3.b3, fifth row: the protons on a ring split in a complicated way, so a student shouldn't use n + 1 on them. `ocr_alevel` says the pattern isn't asked for, and `aqa_alevel` keeps to compounds without a ring.
- [coverage] s4.b4, first item: the H atoms on both sides are added together. `ocr_alevel` gives a mark for a pattern made this way, and s6.b9 shows one.
- [coverage] s6.b8: the term "proton exchange", which `ocr_alevel` and `cambridge_alevel` use, and what it means when nothing changes, which `cambridge_alevel` asks.
- [coverage] s6.b10: the peaks that D₂O removes do show in CDCl₃. `cambridge_alevel` asks for the difference.

- [readability] s0.b5: the nudge spoke about one of the two wrong options only.
- [readability] s1.b2, third row: gave the carbon count alone, while the rows above it give both counts.
- [readability] s2.b5, second row: the range for Cl, Br and N sat in a paragraph under the list it belongs to. The rest of that paragraph repeated s2.b1, where one line now says it.
- [readability] s2.b6: the first item repeated s2.b3, and the second was not a sentence.
- [readability] s1.b7, s4.b6, s6.b11: one row went from each. The one on butanone's ends repeated s1.b2, the one on H atoms two carbons away repeated s4.b4, and the one on CHCl₃ repeated s6.b5.

- [page] s1.b4, s1.b5: the drawing came before the words about it.
- [page] s2.b7: one option took two lines on a phone. The options are now formulas only, and the praise names the compound.
- [page] s3.b3, last row: the lead broke inside "0.5 to 5" on a phone, and was built differently from the seven above it.
- [page] s6.b2, second row: "δ 0" broke over two lines on a phone. Written as δ = 0, it holds together.
- [page] s6.b3: the tip on TMS came at the end of the stop, after the part on D₂O. Moved, unchanged, to follow TMS.

- [site] the `edexcel_alevel` worked example, first and last points: at 390 pixels wide "δ" ends one line and its numbers start the next, and a range breaks after its dash. `holdTogether` in noteFormat.ts keeps a symbol with "= value", but not δ with a bare number. (Fixed 2026-12-26: δ stays with its number, and a range on one line.)
- [site] s3.b6: on a wide screen the name of a line could land on top of a thin, tall peak, because `placeLabels` in graphLayout.ts tests points along the line and a steep side falls between two of them. Extra points on the two tallest peaks avoid it here. (Fixed 2026-12-26: a name keeps off a steep line too.)

- [left] The note is 4.5% longer. Most of that is s1.b6, s4.b4 and the words on the two new graphs.

## Check

The whole note was read, not only the changes, and all four courses were looked at on a phone and a desktop with the changes below in place. The 43 mark schemes were taken one by one, and with s1.b1 put right below, every marking point has a line that teaches it. For the five without their options, only the topic could be matched. A second script counted the carbon and proton environments, and the splitting, of every molecule in the note and of those the pack draws, and found nothing wrong. Every sum, shift and quick check was worked through again.

- s4.b2 and s3.b6 pass the five questions and stay. Measured from their points, the lines are 1, 1 : 1, 1 : 2 : 1 and 1 : 3 : 3 : 1 high, the peak areas are 3 : 2 : 3 and the steps are 2.4 : 1.6 : 2.4.
- The two [wanted] lines are right: no kind draws Si(CH₃)₄, and none puts a line or a letter on a ring. No other stop plainly lacks a picture that a kind can draw.
- Altered s1.b1, step 3: nothing said that the two H atoms in an NH₂ share an environment, and questions for `ocr_alevel` and `aqa_alevel` turn on it.
- Altered s2.b1, third row, and s5.b6, step 2: both put the ranges on a data sheet. For `cambridge_alevel` they are printed in the question.
- Altered s3.b7, second line: at 384 and 390 pixels a sum broke just before its answer, so a line began "1. The ratio is", like the number of a step. The sums now stay whole from 320 to 402 pixels.
- Altered s4.b0: the spec points of `ocr_alevel` and `aqa_alevel` name spin–spin splitting, and the note never did.
- Altered s4.b3: the rule broke inside "n + 1" at 375 and 384 pixels. In three fewer words, it stays whole at every width.
- Altered s4.b4, third item: an N–H peak isn't split either, which a student needs in order to predict an amine's spectrum.
- Altered check 3: its answer gave a shift that the question doesn't ask for, in words that could put the Cl at δ 3.5. The shift has gone, and s3.b3 has the range.
- Altered the `ocr_alevel` worked example, points 2 to 4: each tick is now one mark, as in its scheme. "Their CH₃ groups match" could also mean that the groups of two different isomers do.
- The two [site] lines are right. The first is wider than the `edexcel_alevel` worked example: at some widths, though not at 390, a line breaks after δ in s2.b7, s5.b1, s5.b2 and check 2, and inside a range in s2.b5. Sums aren't held together either: one breaks in s3.b7 from 412 to 430 pixels, and one in s4.b4 at 320, 360 and from 412 to 430. (Fixed 2026-12-26: δ and ranges. A sum with no brackets can still part at its sign, as it does in print.)
- The [left] line holds, except that the length is now the one given below.
- The other changes confirmed: each is true, was needed and lost nothing that the old note taught. On a phone, every option of every quick check in the four courses was tapped, and every peak of the four spectra, before and after D₂O. Each molecule in the picker was tried, the six cards were turned over and the three pictures were opened full size. Nothing runs off the screen from 320 to 1280 pixels wide.
- The note is 4.4% longer than it was, by 187 words, 72 of them in descriptions that only a screen reader speaks. The page one student reads is 5% longer in each course, or 3% without those.

Signed 2026-12-26 (17481f0d34).
