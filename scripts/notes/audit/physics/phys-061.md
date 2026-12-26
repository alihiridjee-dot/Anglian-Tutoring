# phys-061 Stopping distance and reaction time

## Audit

- [added] s1.b4 line-graph: the stop said the car keeps its full speed while the driver reacts, and showed nothing. Two drivers now stop from 10 m/s on one graph: the one on a phone has a longer flat part and the same slope. s1.b3 gives its numbers.
- [wanted] s1.b10: a hand with thumb and finger open and a ruler hanging between them, its zero level with the top of the thumb; then the same hand after the catch, with the reading marked. No kind draws a hand, and `scale-reading` only measures an object lying along a ruler.
- [precision] s1.b10, step 5: the reason for taking a mean was "more reliable", a word the schemes give nothing for. It is now that results vary, and a mean cuts the effect of random errors.
- [precision] s2.b1 "Worn brakes" and "More mass": the first stopped short of the distance. The second was true only at the same speed, and left out that the brakes must do more work.
- [precision] s3.b1 "Braking distance": "far more" kinetic energy is four times as much, which is why the distance is four times as long.
- [precision] aqa.e0.b7 and aqa.e0.b11: kinetic energy was taken away and turned "into heat". It now falls while the thermal energy of the brakes goes up, and a bigger braking force also shortens the braking distance.
- [precision] checks, question 4: one catch, 17 cm, could pass for an odd result and be left out of the mean. The three are now closer, and the mean is still 14 cm.
- [coverage] s1.b6: `edexcel` and `ocr` ask for a reaction time from a thinking distance, in their worked examples too. The equation in that form was missing. Added.
- [coverage] s1.b11: an `aqa` question asks how to test whether something changes reaction time. One row added. The computer test now shows how milliseconds turn into seconds.
- [coverage] s2.b5 and s2.b6: `aqa`, `edexcel` and `ocr` questions are about a test of braking distance: what to keep the same, how to measure it, what to do with an odd result. The note had no such test. Three short steps added.
- [coverage] s2.b1 "Going downhill": an `ocr` question asks about uphill. One short sentence added.
- [readability] s1.b1: two kinds of lead in one block, and "slow the driver's reaction" for what the stop calls a longer reaction time.
- [readability] s1.b2: the second sentence only repeated the box below it. It now says what a longer reaction time does.
- [readability] s1.b10, step 2: it switched from what the partner does to what you do.
- [readability] aqa.e0.b0: the stop opened with a subheading and never said what it covers. One line added. aqa.e0.b2 now says that both drivers have the same reaction time, which the comparison needs.
- [readability] aqa.e0.b4: two kinds of lead in one block.
- [page] key idea, aqa.e0.b8, and the `edexcel` and `ocr` worked examples, think line 2: an equation inside a sentence, each broken over two lines on a phone. Now plain words, and a box of its own at aqa.e0.b9.
- [page] s0.b4: the equation broke inside "thinking distance" on a phone. Each name now stays whole and has its own label.
- [page] s3.b2: the "(Physics only)" line came after the slider, well past the estimates it is about. Moved, unchanged, in front of them.
- [page] s3.b3 and s3.b4: no words led into the graph or gave its reaction time, and its title ran to two lines on a phone. One line added, title shortened.
- [page] checks, questions 2 to 5, and the `ocr` worked example, point 1: sums broke over two lines on a phone. Shorter lines.

Worked through and found right: 51 m and 18 m; 10.8 m; the practice at both ends, 3.85 m and 24.65 m; Ana's 6.5 m and Ben's 9.5 m; a 20 cm drop in about 0.2 s; every point on the graphs of the two distances (0.5 s, slowing at 5 m/s²), of the lorry (4 m/s²) and of the two drivers (5 m/s²); 15 m and 105 m, seven times; the slider at its start and at both ends; 10 m further for the lorry; 5000 N; the checks, 9.9 m and 50.9 m, 14 cm, 86 m; the sort; every quick check; the four worked examples and their tips against their questions and schemes. Work done in braking is in phys-062.

## Check

17 of 20 changes confirmed, 3 altered. Seen on the phone from top to bottom in `aqa`, again in the exam questions of `edexcel` and `ocr`, and on a wide screen at all three graphs, the equation boxes and the new test. The line breaks were measured in all four layers; the equations in words wrap only at a sign, and no sum is broken.

- Altered, s1.b3: nothing said what 0 s on the graph is. It now says that the graph starts when the drivers see the hazard, so the flat part is the reaction time.
- Altered, s2.b6, step 3: "odd result" now carries the word "anomalous" too, because an `edexcel` question about this very test uses that word.
- Altered, s3.b4: "Both distances against speed" doesn't name what it shows once the graph is opened full size. The title is now "Thinking and braking distances", which still fits on one line of a phone.
- Picture, the five questions. s1.b4 line-graph: papers print the speed of a stopping car against time, flat and then falling. Each driver holds 10 m/s for the reaction time in s1.b3, then takes 2 s to stop, so the lines end at 2.3 s and 2.9 s with the same slope. The two reaction times are the slider's own. It shows speed against time, so it repeats neither of the distance graphs. It passes.
- s1.b10, step 5: the scheme takes scatter or random error as the reason and gives nothing for reliability.
- s2.b1 "Going downhill": going uphill, part of the weight acts with the brakes, so the short line on uphill is right.
- s3.b2: the mark fits `aqa` and `edexcel`, whose spec points carry it. `ocr` has the same point with no mark.
- Sums done again: 13 + 38 = 51 m; 70 − 52 = 18 m; 27 × 0.4 = 10.8 m; 6.5 m, 9.5 m and 3 m; 15 m and 105 m; 60 − 50 = 10 m; 5000 N; 9.9 m and 50.9 m; 42 ÷ 3 = 14 cm; 18 + 68 = 86 m; every point of the two distance graphs.
- [site] `ocr` worked example, on a phone: the table in the question loses the name of its first column, so 8, 16 and 32 have no word for speed, as in bio-020. (Left: quizzes use the same table. `fixes/table-first-column.patch` waits for a yes.)
- The `[wanted]` line stands: no kind draws a hand.

Signed 2026-12-24 (01ef767328).
