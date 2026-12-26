# phys-088 The Solar System

## Audit

- [added] s1.b4 orbit-diagram: a stop called "Who orbits what" had no orbits to see. The picture has Mars and Jupiter on their circles round the Sun, each with the pull of gravity and the way it moves. The line above says what the arrows are, and the line below puts the asteroid belt in the gap between the two.
- [added] ocr.e0.b5 orbit-diagram: this course compares moons with artificial satellites, and the stop showed neither. A geostationary satellite, with its 24 h, and the Moon go round the Earth, both held by gravity.
- [wanted] s2.b1: the Sun and the eight planets in a row in order, drawn to one scale of size, with the asteroid belt between Mars and Jupiter. Every textbook prints it. No kind draws it, and a bar chart here holds six names at most.
- [wanted] s1.b1: a comet's long, stretched orbit beside a planet's nearly round one, with the Sun near one end of the comet's. Papers print it for `edexcel_igcse`. The orbit pictures draw only circles.
- [wanted] ocr.e0.b2: one low orbit over both poles and one high orbit above the equator, round the same Earth. No kind draws a polar orbit.
- [wanted] edexcel.e0.b1: the two models side by side, the Earth in the middle and then the Sun in the middle. The exam question shows both. No kind draws the first.
- [wanted] s3.b4: a star with arrows pointing in for gravity and arrows pointing out for the push of the hot gas.
- [wanted] cambridge_igcse.e0.b1: the cloud, then the flat disc turning round the young Sun, then the planets.
- [accuracy] s1.b0: "every kind of object" is not so, since meteoroids are left out. Now "the main kinds".
- [coverage] s1.b1 "One star": `cambridge_igcse` asks students to know that the Sun's mass is why the planets orbit it. Added to that row.
- [coverage] s1.b1 "Comets": `edexcel` and `edexcel_igcse` both pay for a comet's orbit being elliptical and in a different plane. The row had neither word nor plane.
- [readability] s3.b2 steps 1 and 3: the page prints "Why?" before the last line of a step. In step 1 it explained the heating, which the step had not said, and in step 3 it gave a result, not a reason. The heating is now in the step, and "Why?" gives why nuclei can join.
- [readability] cambridge_igcse.e0.b1 step 4: the stop is about the accretion model and never said what accretion is. Now it does.
- [readability] s0.b4: the row from the Earth to the Universe came with no words. One line now says that each is a small part of the next, which is also what `aqa` asks about the Milky Way.
- [readability] s0.b1: "(Physics only)" and "is Physics only" said the same thing twice, and "some courses" did not say which.
- [readability] s1.b9: "Round the Earth" could not be an answer to where asteroids orbit the Sun. Now a gap between two planets, like the right option.
- [readability] the `aqa` worked example: its fourth answer point and its tip said the same thing. The point is out, and the tip now also says that the Sun doesn't count.
- [page] s2.b1: on a phone each planet's block was headed by a bare number. The planet's name is now the first column, so it is the heading.
- [page] s3.b1: gravity had a picture of a magnet, which is a different force. Now a clamp, as in the note on fusion.
- [left] The `edexcel_igcse` layer has no worked example, though its pack holds two good three-mark questions. The pass can't add one.
- [left] Two points listed for `cambridge_igcse`, what the Sun is made of and the light-year, are taught in the notes on the life cycle of stars and on light-years.
- [site] s1.b4 and ocr.e0.b5: as in phys-060, the names stand to the right of the outer circle, so the inner body's name is nearer the wrong orbit. The words above each picture say which is which. (Not fixed: questions use the same drawing. Tested fix: `scripts/notes/audit/fixes/orbit-label.patch`.)

Worked through and found right: all eight diameters against the Earth's, the order and the letters of the memory line; every item of the sort; the two trails; the balance in a star; the story from an Earth-centred to a Sun-centred model against its scheme; geostationary and polar orbits; the accretion steps; every quick check; the five cards and their marks; the four worked examples against their questions and schemes.

## Check

10 of 13 changes confirmed, 3 altered, 0 made. Seen on the phone from top to bottom in `aqa`, again in the extra stops and exam questions of `ocr`, `edexcel` and `cambridge_igcse`, and on a wide screen in stops 2 and 3, with the quick checks and the cards opened.

- Altered, s1.b3 and ocr.e0.b4: the words above each picture told the arrows apart as "short" and "longer". On the outer body the two are nearly the same length. They now go by direction: the one towards the Sun or the Earth is the pull of gravity, and the other shows which way it is moving.
- Altered, s3.b2 step 1: "Why?" has to explain why the gas gets hotter, and it stopped at "move faster". It now ends "Faster particles make a hotter gas", which the third card also needs.
- Picture, the five questions. s1.b4 orbit-diagram: the Sun is in the middle, Mars is on the inner circle and Jupiter on the outer one, both forces point to the Sun and both motions run along the circle. It stands after the line that says what the arrows are and before the line on the asteroid belt, which needs it. Papers print planets on their circles round the Sun. It passes.
- Picture, the five questions. ocr.e0.b5 orbit-diagram: the geostationary satellite is nearer than the Moon, and 24 h is the "one day" in the key word above. This course asks how natural and artificial satellites compare, and the picture has one of each. It passes.
- s1.b1 "Comets": both schemes that ask about a comet's path pay for a different plane, and one pays for its being more elliptical. "Often tilted" is true.
- s2.b1: each row moved whole. All eight sizes and the order are as they were, and the planet's name is now the heading on a phone.
- s3.b2 step 3: temperature, pressure and gravity are the three reasons the `ocr` scheme gives for fusion in the Sun.
- `aqa` question: three answer points for three marks, and the tip still names the other two accepted types.
- s1.b9: one right answer, and the three options are places in the same sense.
- The `[left]` lines are right: the two points are taught in the notes on the life cycle of stars and on light-years, and this pass can't add a worked example. The `[wanted]` and `[site]` lines stand. I saw the names beside the outer circle, and the words above say which circle is whose. (Left: questions use the same drawing. `fixes/orbit-label.patch` waits for a yes.)

Second check, 2026-12-25, on its own:

- Altered, ocr.e0.b6: wrong as it stood. It asked for a satellite that is always above "the same town", and that is only possible for a town on the equator. The question now says so, as the key word above it does.
- Altered, s1.b1 "Eight planets": `edexcel_igcse` pays for a clear comparison of a comet's orbit with a planet's, and the stop gave only the comet's half. It now says the planets' orbits are nearly circular, which also explains the circles in the picture below.
- Altered, the `ocr` worked example, fourth answer point: the hot, dense core and the protostar each earn a mark, and they shared one line. Now they have a line each.
- Altered, checks, question 1: it asked for one way for two marks, and its two points mixed shape with size, so a full answer about shape seemed to miss a mark. It now asks for two ways, one to a point.
- Altered, the big idea: it used "nebula" in bold with no word on what one is until the fourth stop. It now says a cloud of dust and gas.
- Altered, edexcel.e0.b2: neither model was given its usual name, and this course's scheme uses the name of the Sun-centred one. The first two rows now give both: Earth-centred (geocentric) and Sun-centred (heliocentric).
- Altered, cambridge_igcse.e0.b1 step 1: "interstellar" was not explained, and nothing said that this is the cloud the Sun formed from. It now says a nebula, in the space between stars.

Signed 2026-12-25 (1c45cf2d6d).
