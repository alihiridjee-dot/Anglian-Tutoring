# aphys-097 Operational amplifiers: road audit

- **Wrong science**: a real op-amp is said to saturate "at about the supply voltages". Mark schemes credit the idea that it saturates a little inside the rails, so a "low" output can sit above 0 V on a single supply. Teach that.
- **Gap, 3.13.3.2**: "open-loop", "saturation" and "power supply connections" are named but never explained; the comparator has no worked case with real numbers and no link to a reference voltage from a potential divider.
- **Gap, 3.13.4.1**: the virtual-earth derivation is there, but the meaning of virtual earth (0 V with no wire to 0 V) is buried in one definition; no worked calculation.
- **Gap, 3.13.4.2**: the spec asks students to find a resistor for a required gain; the note only gives the equation.
- **Gap, 3.13.4.3**: summing and difference amplifiers are bare formulas with no circuit description (which input, which resistors match) and no worked sum.
- **Gap, 3.13.4.4**: no frequency response picture; break frequency, the fall in gain with frequency and why a bigger R_f costs bandwidth are not explained; no gain–bandwidth worked sum.
- **Hard for a beginner**: no analogy or first picture of what the op-amp does; "system building block" and A_OL used before they are explained.
- **Maths**: the inverting practice has no tolerance and no supply stated, and its outputs reach 12.5 V; one check reuses a gain–bandwidth figure from a past question.
- **Format**: no stops, `key-points` used, checks have no marking points, no worked example from the pack.

## Check

- All audit lines confirmed fixed in the note; every worked sum, check, figure point and practice worked through.
- Replaced the virtual-earth quick check: it asked the same thing as a past question. It now asks for the current through R_f.
- Inverting worked check: no longer rounds the current to 2 s.f. partway (it gave 5.94 V, not 6.0 V).
- Non-inverting practice: input now starts at 0.10 V, so 2-decimal rounding can't fall outside the 2% tolerance (0.175 V case).
- Saturation row: "well above 0 V" softened to "a volt or so above 0 V", in line with the scheme's "saturate at a value > 0 V".
- Virtual-earth step now says why V₋ ≈ V₊ (output not saturated, huge gain).
- Signed.
