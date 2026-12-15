# aphys-009 Equations of uniform acceleration and free fall

**Not applied.** The changes below were made on 10 Dec 2026 but never checked, so the note was put back as it is live. To redo it, move this file back to `scripts/notes/audit/<subject>/`, make the changes again with the tool, then check and sign.

## Audit

- [coverage] s4.b5, first line: the light-gate method (OCR 3.1.2b) stopped at "which gives a velocity" and never reached g, and it timed "a card" though the stop drops a ball from an electromagnet. Now the gate times how long the ball blocks the beam, v = diameter ÷ time, and v² = 2gs gives g.
- [accuracy] the `ocr_alevel` extra, ocr_alevel.e0.b3, second row: "braking distance ∝ speed²" and "four times bigger" were given with no condition. They hold for the same deceleration, as the quick check below already says. Condition added.
- [readability] ocr_alevel.e0.b3, rows 1 and 2: their leads ended in a full stop while rows 3 and 4 end in a colon and run on. All four leads now end in a colon and the text carries on.
- [left] "÷ 2a" and "÷ 2s" are written without brackets (s2.b1 step 4, checks question 2, the `ocr_alevel` worked example, ocr_alevel.e0.b4). They read as ÷ (2a) by convention, and the numbers beside them are bracketed, so they stay.
- [left] s1.b7 slider: at its top end (20 m s⁻¹, 10 m s⁻², 10 s) it gives 120 m s⁻¹ and 700 m. Fast for a car, but both equations are right at every setting.
- [left] s4.b3 figure: its four points sit on s = 4.905t² (0.25, 0.49, 0.74 and 0.98 m), so the worked gradient of 4.9 m s⁻² and g = 9.8 m s⁻² follow from it.
