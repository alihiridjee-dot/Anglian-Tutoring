# chem-037 Titration calculations

## Audit

- [wanted] s1.b1: a burette held over a conical flask on a white tile, with a pipette beside it, each named. Papers and textbooks print it with this method. No kind draws it.
- [pictures] No other picture. s1 keeps its burette scale. The route through the calculation in s3 is four numbered steps already, so a chart of it would say the same thing twice.
- [accuracy] s3.b6, second mistake: said to check which side of the equation has the 2. Both reactants are on the same side. Now: the reactant with the 2 in front has twice as many moles.
- [accuracy] s3.b6, first mistake: said leaving volumes in cm³ puts the answer out by 1000 times. That happens only when one volume is changed and the other is not, so it now says that.
- [accuracy] s4.b4, first two rows: "a stronger burette solution" meant more concentrated, a mix-up chem-035 warns about. The arrows pointed the wrong way too: up beside "fewer cm³" and down beside "goes up". Both put right.
- [precision] s0.b2 "Concordant": one course's questions and schemes (`edexcel_igcse`) use 0.20 cm³, and the note gave only 0.10 cm³. Now both.
- [precision] s1.b1, second step: "an exact volume, more precisely than" was muddled. Now "one fixed volume, more accurately than a measuring cylinder does", which are the words that score.
- [precision] s4.b0: two concentrations alone are not enough to find a titre. The volume in the flask is now there as well.
- [coverage] s1.b1, first step: `aqa` asks why a burette is used for one solution and a pipette for the other, and the note gave only the pipette's reason. The "why" is now the burette's. How to get a titre, which it said before, is worked out in s1.b6.
- [coverage] s4.b4: `cambridge_igcse` asks which of two solutions is less concentrated from the volumes used, and `aqa` which of two samples is more concentrated from their titres. The rows now answer both.
- [readability] s1.b1: "meniscus" was used with no meaning. Given at its first use.
- [readability] s0.b0, s0.b1 and s3.b0: "a solution you don't know" and "you know one solution fully" were loose, and a (Supplement) mark stood on a sentence that is for everyone. Reworded.
- [readability] s3.b2: the steps leaned on their headings, one ran on from its heading while the others did not, and one "why" was about losing marks. Now full sentences, and the "why" is the chemistry.
- [page] s1.b4: two headings met with nothing between them, and nothing said how to read the picture. One new line: 0 is at the top, how far apart the lines are, and where this level is. The worked lines under it now hold only the sum.
- [page] s2.b1: on a phone the rows were headed by bare numbers. Now "Run 1", "Run 2" and so on.
- [page] s2.b3: the mean was a sum inside a bullet point, and it split over two lines. Now two short worked lines.
- [page] s3.b3 and b4: the equation ran into the worked example, which never asked its question. The equation has its own box with 1 mole and 2 moles marked, the question is asked, and both changes from cm³ to dm³ are shown.
- [page] s4.b1: volume = moles ÷ concentration was only inside a worked line. Now in its own box.
- [page] s4.b2 and b3: this equation too ran into its worked example. It has its own box with the moles marked, and the change from cm³ to dm³ that the example skipped is shown.
- [left] The colours of the indicators, and rinsing the burette and the pipette, are taught in chem-052.
- [site] Long decimals still split from their unit on a phone ("0.150" then "mol/dm³" in s3.b4). Only the page can hold them together. (Fixed 2026-12-23.)

## Check

All 17 changes confirmed as they stand. Looked at on the phone, the whole page in `aqa`, and on the desktop at the stops that changed. No course's own part changed. Every sum was worked again, with the practice at each of its volumes, all six checks and all four worked calculations, and every equation balanced.

- s3.b6, first mistake: tried both ways. With one volume left in cm³ the answer is 1000 times too big or too small. With both left, the thousands cancel and it is right, so the old line was wrong.
- s0.b2 "Concordant": the 0.20 cm³ is right for that course. Its schemes also take 0.10 cm³, so a student who keeps to 0.10 is safe on every course.
- s1.b1, the burette's reason: any volume against one fixed volume is what the scheme asks for.
- s1.b4 and b5: 12.85 is halfway between two small lines on the page, as the new line says.
- s4.b4: all three rows hold. The last one is only true for a 1 : 1 reaction, and it says so.
- No new picture is right. The set-up is the one that is missing, and no kind draws it. The [left] line is right too.
- [site] s2.b1: on a phone a heading that ends in a question mark gets a colon after it ("Use it?:"). chem-052 has the same table. Only the page can leave the colon out. (Not fixed: quizzes use the same code. Tested fix: `scripts/notes/audit/fixes/table-first-column.patch`.)

Signed 2026-12-23 (bb7e19439f).
