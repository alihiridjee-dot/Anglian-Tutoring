# phys-060 Circular motion

## Audit

- [added] s2.b4 orbit-diagram: the stop said the force points to the centre, at right angles to the motion, and showed nothing. Papers print a circle with these two arrows. The picture has a satellite and the Moon round the Earth, each with its velocity arrow and its force arrow, and the line above says which arrow is which.
- [wanted] s1.b1: one object drawn at four points of its circle, with a velocity arrow of the same length along the circle at each. No kind draws one object in several places, so the trail stays.
- [wanted] s2.b6: a ball on a string seen from above, with the string cut and the ball leaving along a tangent.
- [accuracy] s0.b3: called the whole note Higher tier on two courses. The `edexcel` pack has the same idea, about a satellite, asked at Foundation, and all three GCSE courses ask Foundation students what keeps things in orbit. The two lines on tiers are now one, and it says so.
- [precision] s1.b3 "A skater": gave the force as friction, on ice. The ice pushes sideways on the skates, so it now says that.
- [precision] s2.b5: a group was called "Friction on the ground", but the friction that turns a cyclist or a bus acts on the tyres. Now "Friction with the road".
- [precision] the `ocr` worked example, answer points: "perpendicular" and "no work is done" were in one line, and the scheme gives each its own mark. Now two lines.
- [readability] s1.b0: nothing on the page said the four steps were one lap of a circle, or which way round. Now it does.
- [readability] the `cambridge_igcse` worked example, tip: only repeated "any two from". It now gives another answer the scheme accepts.
- [site] s2.b4: the drawing puts both names to the right of the outer circle, so "GPS satellite" sits nearer the Moon's orbit than its own. The words above the picture say who is on which circle. (Not fixed: questions use the same drawing. Tested fix: `scripts/notes/audit/fixes/orbit-label.patch`.)

Worked through and found right: the key words; the trail's four directions; the picker's four objects; the chain from a changing direction to a force; every item of the sort; what happens when the force stops; the three mistakes; every quick check (half a lap turns north into south); the four checks (east with the centre to the north, then north with the centre to the west); the three patterns for force, speed, radius and mass against the Supplement point; the three worked examples against their questions and schemes.

## Check

6 of 7 changes confirmed, 1 altered, none made. Seen on the phone from top to bottom in `aqa`, again in the exam questions of the other three layers and the `cambridge_igcse` extra stop, and on a wide screen at the new picture, with the picker, the quick checks and the cards opened.

- Altered, s2.b3: the drawing's label is "GPS satellite" and the words only said "a satellite". The label sits nearer the outer circle than its own, so the words are what tells a student which is which. They now use the same name.
- Picture, the five questions. s2.b4 orbit-diagram: papers show a satellite on its circle with a velocity arrow and ask about the force, so it is the right picture. The velocity arrows run along the circles, both the same way round, and the force arrows point at the Earth and are the shortest ones, as the words say. A satellite nearer the Earth does move faster than the Moon. It stands straight after the row on right angles. It passes, and it can be read on a phone.
- s0.b3: true. The two Higher points in `edexcel` and the two in `ocr` are marked so in the pack, `aqa` marks only the changing velocity, and all three ask Foundation students what keeps something in orbit. The `cambridge_igcse` point is Supplement.
- s1.b0: right at the bottom, up on the right, left at the top, down on the left is one lap anticlockwise.
- s1.b3 "A skater": the ice does push sideways on the blades, towards the centre. True either way, and no longer odd.
- The `ocr` answer points: five lines for the scheme's five marking points, any three of which score.
- The `cambridge_igcse` tip: the scheme does take a change of momentum.
- The two `[wanted]` lines and the `[site]` line stand. (Left: questions use the same drawing. `fixes/orbit-label.patch` waits for a yes.)
- [left] The `aqa` layer has no worked example, though its pack holds good three-mark questions on this. The pass can't add one.

Signed 2026-12-24 (d5568eb2b7).
