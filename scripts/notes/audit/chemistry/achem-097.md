# achem-097 Recording and processing data

## Audit

Addresses are the note's as it now stands. The six mark schemes held, all for `ocr_alevel`, were taken point by point, and each point was matched to a line that teaches it, except the ones named in the first [left] line. Every sum, titre, mean and percentage was worked again, with both practices at the ends of their ranges. The note was looked at on a phone before and after, and on a desktop after. On the phone every option of every quick check was tapped, twelve questions of each practice were answered, the five cards were turned over and the three pictures were opened full size. Nothing runs past the edge at seventeen widths from 320 to 1440 pixels.

- [added] s1.b4 scale-reading: part of a burette at 19.85 cm³, the trial's final reading in the table below it. The stop and check 5 rest on reading a burette, and nothing showed one, or that its numbers run downwards. s1.b3 now says so, with the slip to avoid.
- [added] ocr_alevel.e0.b3 line-graph: made-up results, with their line carried on to the y-axis. A scheme pays for that step, and no picture showed a line going past its points.
- [wanted] s5.b2: a ring round the odd point, as the stop tells a student to draw. The scatter kind can't ring a point.
- [wanted] s5.b8: the large triangle on the magnesium line, with its two sides marked "change in y" and "change in x". A graph takes two straight lines at most, and one is the line of best fit.

- [accuracy] s0.b0: said that every practical ends in a graph. It now ends in a conclusion, "often with a graph" on the way.
- [accuracy] s0.b5, "Quantitative": said that numbers come with units. A pH has none, nor has a logarithm.
- [accuracy] s1.b1, third row: "every entry" to the resolution of the apparatus. A worked-out column, such as 1/T, isn't. Now "every reading".
- [accuracy] s2.b1, step 1: the trial doesn't always overshoot. Its reason said the same thing again and called one run less "precise", which one run can't be. The reason has gone.
- [accuracy] s3.b1, second row: sent every calculated answer to significant figures. A titre and a pH go by decimal places. The first row now has titres, and this one says "most other".
- [accuracy] s4.b1: had the uncertainty "of the apparatus" over "the reading". For a titre the top is doubled and the bottom isn't a reading.
- [accuracy] s4.b3: the balance reads to 0.01 g, but the masses were given to 1 decimal place. Now to 2.
- [accuracy] s5.b1, "Scale": allowed steps of 1, 2 or 5 a square, and the note's own graph goes up in tens.

- [precision] s3.b2, third item: "least precise" data. It is the value with the fewest significant figures that counts.
- [precision] s5.b2: the axis titles were set out as "mass in mg". They now follow the rule that s1 teaches, quantity / unit.

- [coverage] s0.b2: the two observations which show that a metal has all reacted, with the "all" that the scheme insists on.
- [coverage] s0.b3, third row: software for research and for reporting, which its spec point names.
- [coverage] s1.b5: titre = final − initial. The table held titres and no line said how to get one.
- [coverage] s3.b2, fourth item: at least 3 significant figures in written working, which a scheme asks for.
- [coverage] s3.b3, step 3: the working divided by 1000 without saying why. It now changes cm³ to dm³ first.
- [coverage] s3.b4: its three pairs repeated s1 and s3.b2. It now has two slips the schemes punish: an answer to 2 significant figures, and a number cut short where it should be rounded.
- [coverage] s5.b5: what makes a conclusion valid, which the spec point names, and "directly proportional". The subheading above it now covers both paragraphs.
- [coverage] s5.b8, first item: why the triangle is large. Check 4 asks, and no stop said.
- [coverage] s5.b8, last item, and the key idea: the intercept is at x = 0, and the term "extrapolate".
- [coverage] ocr_alevel.e0, a new stop: matching a given equation to y = mx + c, working out 1/T and ln Kp, and getting ΔS from the intercept. Two schemes pay for these and no stop taught them. The note on the Arrhenius equation does the same with ln k, but no note for this course does it with ln Kp.

- [readability] s1.b7: gave its rule twice.
- [readability] s3.b1, second row: "sf" was used in s3.b3 and never explained.
- [readability] s5.b8, second item: "Here the line" pointed back past a subheading. It now names the magnesium line.
- [readability] s4.b3, s5.b9: neither question said how many decimal places it wanted.

- [page] s0.b6, s5.b10: the right option was the longest and took two lines on a phone.
- [page] s1.b6: turned round. A phone makes each row a block, so each block held one kind of reading for four runs. A run's three numbers now sit together.
- [page] check 3: a line ended in "±" on most phones, with its number on the next.
- [page] the `ocr_alevel` worked example: the readings ran on as four lines of text. They are now a table with an empty column for the titres, as the question has it, and the instruction is the question's own.

- [site] s5.b2: a graph draws its line of best fit over its points, which are small dots. On a phone the ones on the line hardly show, and the stop asks a student for crosses. (Left: quizzes use the same drawing, so it is for Ali.)
- [site] s5.b8: the coordinates of a point can break over two lines, as (0, 0) does at 375 and 384 pixels. `holdTogether` in noteFormat.ts doesn't keep them together. (Fixed 2026-12-26: a point's two numbers stay on one line.)

- [left] One scheme also marks the moles, the ratio, the scaling up, the mass and the percentage. They belong to the notes on titrations, which this course has.
- [left] The gradient of a curve is taught in the notes on rates. ΔH from the gradient isn't worked here: the note on the Arrhenius equation works the same step.
- [left] s4: uncertainty is in none of this note's spec points. It is right, so it stays.
- [left] The note is 16.7% longer, by 323 words, 32 of them in descriptions that only a screen reader speaks. The new stop is 11% by itself, and s0.b2, s1.b3 to s1.b5 and s5.b5 take most of the rest. Each is there for a marking point or a spec point named above.

## Check

The whole note was read twice, not only the changes, and looked at on a phone and a desktop with the changes below in place. The six mark schemes were taken one by one, and every marking point on this note's spec points has a line that teaches it. A script worked every titre, mean, rounding, percentage, gradient and logarithm again, both practices at every value they can take, and the worked example against its question.

- s1.b4 and `ocr_alevel.e0.b3` pass the five questions and stay. The bottom of the meniscus is halfway between 19.8 and 19.9, on a scale that runs downwards. The five points lie on ln Kp = 20 − 5.0x, within rounding, and the dashed line meets the axis at 20. The measured point where the two lines join takes the dashed line's colour, which misleads nobody.
- The [wanted] lines are right, with one correction: a line graph can draw the gradient triangle, as its second line. The graph that has the odd point can't, and a second graph of the same results would be a third new picture. No other stop plainly lacks a picture that a kind can draw.
- Altered s0.b1, second row: one spec point is about the right unit for each measurement, and the line that introduces measurements had none. It now has three.
- Altered s0.b5 "Concordant": it was made of titres, a stop before anything said what a titre is.
- Altered s1.b1, second row: "numbers only" isn't true of a table of observations, which a spec point also asks for.
- Altered s1.b3: it showed where the meniscus was, but didn't say to read the bottom of it, or what a meniscus is. Check 5 needs both.
- Altered s3.b4, first pair: the same in fewer words. The reason is in the working above it.
- Altered s5.b1: the first step wasn't a full sentence, as the other three are. In the second, the longer list of steps still left out 0.5, which the new graph uses, so it now says "such as".
- Altered s5.b5: its own example claimed more than the results show. It now stops at 60 mg, the largest mass used.
- Altered s5.b8, last item: "extrapolate" is explained by one word, not a clause.
- Altered `ocr_alevel.e0.b0`: "this one" read as y = mx + c, which isn't the equation a question gives.
- Altered `ocr_alevel.e0.b2`: an intercept of 20 gave an answer to 3 significant figures, against s3.b2. It is now 20.0. The working also said to plot every point after finding one, and now says that there are five.
- Altered `ocr_alevel.e0.b4`: it asked for the line just above it, and two of its three options began with the right word. It now asks for ΔS from another intercept, which is the step the marks rest on.
- The [site] lines are right: (0, 0) still breaks at 375 and 384 pixels. The [left] lines hold, except that the length is now the one given below. (Fixed 2026-12-26: the coordinates. The graph's points are left, as quizzes use the same drawing.)
- The other changes confirmed: each is true, was needed and lost nothing that the old note taught. On a phone, every option of every quick check was tapped, fourteen questions of each practice were answered, the five cards were turned over and the three pictures were opened full size. Nothing runs off the screen at seventeen widths from 320 to 1440 pixels.
- The note is 16.7% longer than it was, by 322 words, past the tenth to aim for. The changes above took out as many words as they put in. What needs the room: 1/T, ln Kp, the intercept and ΔS (the new stop, 204 words, which two schemes pay for), reading a burette and getting a titre (57 with the picture), a valid conclusion, which a spec point names (30), and the two observations (27). The two new pictures' descriptions, which only a screen reader speaks, are 51 of these words.

Signed 2026-12-26 (2e04a4246b).
