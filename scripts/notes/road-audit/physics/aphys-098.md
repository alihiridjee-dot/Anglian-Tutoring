# aphys-098 Digital signals and logic: road audit

- **Wrong science**: none outright, but NAND and NOR are written as "A ∙ B (inverted)", which is not Boolean notation; and the Johnson counter is described too loosely to tell it from the decoded decade counter.
- **Gap, 3.13.2.1**: no rule that the sampling rate must be at least twice the highest frequency (mark schemes credit it), no aliasing, no 2ⁿ levels, no bits-and-bytes data sum, and no worked conversion with numbers.
- **Gap, 3.13.2.1**: noise is not traced to its origins (thermal agitation, interference) or to its effect on the whole system; the regenerator is one sentence.
- **Gap, 3.13.5.1**: no full truth table on the page, NOT is missing from the predictor, and there is no worked combination of gates or worked build from a truth table.
- **Gap, 3.13.5.2**: counting sequences are never shown; each counter output halving the clock frequency is missing; the modulo-n reset logic has no worked case.
- **Gap, 3.13.5.3**: duty cycle and mark-to-space ratio are defined but never worked; no picture of a square wave.
- **Hard for a beginner**: no picture of sampling and quantising; jargon (PCM, quantisation) listed before the process is shown.
- **Format**: no stops, `key-points` used, checks have no marking points, no worked example from the pack.

## Check

- All audit lines confirmed fixed; every truth table checked row by row, the sampling figure's steps checked against the wave, and both practices worked at both ends.
- Bit-rate practice working said "× 10³" but gave the answer in kbit/s; now "{fs} kHz × {n} bits".
- Johnson counter: said why five outputs give the ten states a decade counter needs (the jump was missing).
- Replaced the regenerator check, which asked the same thing as the noise stop's quick check, with a data-storage sum (90 000 bytes).
- NOT stays out of the predictor: it has one input, and its row is in the gate table.
- Signed.
