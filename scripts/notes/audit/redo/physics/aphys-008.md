# aphys-008 Displacement, velocity and acceleration graphs

**Not applied.** The changes below were made on 10 Dec 2026 but never checked, so the note was put back as it is live. To redo it, move this file back to `scripts/notes/audit/<subject>/`, make the changes again with the tool, then check and sign.

## Audit

- [accuracy] s2.b1, "Sloping down": said the object "is moving back towards the start". That is only so while the displacement is positive; a line that slopes down below the axis is moving away. Now "moving in the negative direction, such as back towards the start".
- [coverage] s1.b6: AQA 3.4.1.3 asks for average and instantaneous speeds and velocities, and the rows gave average speed only. One row added for average velocity (total displacement ÷ total time).
- [readability] s1.b7 worked, lines 1 and 3: the last line said "not the average of 60 and 30" without ever giving the two speeds, and 60 and 30 are also the distances in km in the lines above. Line 1 now gives each leg's speed and line 3 names the wrong answer, 45 km h⁻¹.
- [precision] the `aqa_alevel` extra, aqa_alevel.e0.b5, "Signs": said "g is +9.81 or −9.81", with no unit. g is a positive constant; it is the acceleration a that takes the sign. Now "a is +9.81 m s⁻² or −9.81 m s⁻²".
- [readability] aqa_alevel.e0.b0: the stop's word is "Suvat and g" but nothing said what suvat stands for. The opening now names the five quantities: s, u, v, a and t.
- [readability] the `ocr_alevel` worked example, tip: used "suvat", which this course's reader is never given in the note. Now "the equations for constant acceleration".
- [left] s3.b8 writes v = u + at and s = ½(u + v)t inside list lines. They are a short derivation from the graph, and the boxed versions sit in the `aqa_alevel` extra, so no boxes here.
- [left] s4.b9, the compare of the three graphs, sits under the "A bouncing ball" subheading. It works as the stop's summary, so it was not moved.
- [left] s2.b4 and s3.b1 figures: the tangent runs from (1.5, 0) to (5, 21) and touches s = t² at (3, 9), gradient 6.0; the car graph gives 3.0, 0 and −2.0 m s⁻² and 24 + 72 + 36 = 132 m, as the worked lines say.
