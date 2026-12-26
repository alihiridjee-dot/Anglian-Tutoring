# chem-025 Metallic bonding

## Audit

- [wanted] s4.b1: layers of metal ions before and after a push, the top layer moved along by one place, still in rows and still in the sea of electrons. Textbooks print it for "malleable", and the stop has only words. No kind draws layers moving.
- [pictures] None added, one wanted. The lattice in s1 and the alloy in the `aqa` stop are the two pictures papers print here, and both are there. The trails and the sort were worked through and stay.
- [readability] s1.b2: the steps say to draw touching circles and an e⁻ for each electron, and the picture under them shows circles set apart, with bare dots. A line now says what the dots are, that there are two for each ion, and why the ions are apart.
- [readability] s1.b1 step 3: e⁻ was used without saying that it stands for an electron. It does now.
- [readability] aqa.e0.b3: nothing said what the large, dark atoms in the alloy picture are. A line does now.
- [accuracy] s1.b3 and the s2.b2 tip: "one mark scheme" gives zero for ionic, covalent or intermolecular was too few. Several `ocr` schemes do, and an `edexcel_igcse` one refuses both its marks.
- [page] cambridge_igcse.e0.b1: three of the four rows ran a bold heading straight into a bold key word, so the two could not be told apart. All four now read on in the same way, "it has a low density".
- [page] the `edexcel_igcse` worked example: "Five of these marking points score full marks" stood in the answer with a tick, as if it were something to write. It is in the tip now.
- [site] s1.b2: the drawing puts 13 of the 18 electrons outside the block of ions, most of them down the left side. Papers draw them in the gaps, and one `ocr` scheme needs at least one there. The same fault is recorded in chem-016. Aluminium was tried and is just as one-sided. (Not fixed: quizzes use the same code. Tested fix: `scripts/notes/audit/fixes/metal-electrons.patch`.)
- [left] s0.b1: this "(Supplement)" line stands in a stop every course reads, but it covers nearly the whole note and says plainly who it is for.
- [left] s5.b1: `ocr` also asks how metals and non-metals react with oxygen. Its point is shared with chem-010, which is the note on the two groups.

## Check

All 6 changes confirmed, one of them altered. Looked at on the phone, the whole page in `aqa` and the last stops in `ocr`, `cambridge_igcse` and `edexcel_igcse`, and on the desktop at the stops that changed.

- Altered, the `edexcel_igcse` tip: "any five of these points" stood under three ticks, so it could not be followed. The three lines hold seven marking points (2, 3 and 2), and it now says so.
- s1.b2: right. Nine ions and eighteen dots, counted on the page, and it squares the touching circles of step 1 with the picture.
- aqa.e0.b3: right. The two dark atoms are the only larger ones, and the rows above and below them bend.
- s1.b4 and the s2.b2 tip: held against every scheme in the full pack. Three on `ocr` score zero for ionic, covalent or intermolecular, one on `edexcel_igcse` refuses both marks, and one on `edexcel` stops at one mark.
- cambridge_igcse.e0.b1: the four uses and their properties are the spec's own, and all four rows read on from their headings.
- No picture added: right. No kind can show a row of ions moved along by one place.
- The [site] line is right: 5 of the 18 electrons are in the gaps between the ions and 13 are outside. Sodium, which leaves one in the gaps, and aluminium are no better, and sodium would give away s1.b5. (Left: quizzes use the same drawing. `fixes/metal-electrons.patch` waits for a yes.)
- Both [left] lines are right. Oxides are taught in chem-010, and a line like s0.b1 opens other notes that are nearly all Supplement.

Signed 2026-12-23 (3217f9a044).
