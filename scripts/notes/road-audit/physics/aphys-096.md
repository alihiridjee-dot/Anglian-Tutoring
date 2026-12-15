# aphys-096 audit: Semiconductor components and sensors

- **Scope**: the pack's spec points are the MOSFET, Zener diode, photodiode and Hall effect sensor only. Ordinary diodes, LEDs, thermistors, LDRs and potential dividers are not primary here, so the note does not reteach them and points to the circuits notes.
- **Wrong science (AQA 3.13.1.1)**: the note calls I_DSS the saturation drain current. Here I_DSS is the tiny drain–source leakage current with the MOSFET off (about 10 nA in the pack), which is how the questions use it.
- **Gap (AQA 3.13.1.1)**: no simplified structure: p-type substrate, n-type source and drain, and the silicon dioxide layer that insulates the gate and gives the high input resistance. No characteristic graph of I_D against V_GS.
- **Gap (AQA 3.13.1.2)**: "typical minimum operating current" is named but never explained; no worked choice of series resistor for a constant voltage source.
- **Wrong picture**: the Zener graph's breakdown slope spread over more than a volt, so the voltage did not look nearly constant; it is redrawn with a near-vertical breakdown.
- **Gap (AQA 3.13.1.3)**: no spectral response curve drawn; nothing on dark current, why it must be small, or why photo-conductive mode is chosen over photovoltaic.
- **Gap (AQA 3.13.1.4)**: the tachometer has no worked rotation rate.
- **Copied question**: check 3 (photodiode with a scintillator) asked the same thing as a past question; replaced.
- **Road rules**: no stops, key-points blocks, no quick checks, checks without marking points, no worked example.

## Check

- Scope verified: the pack's only spec points are the MOSFET, Zener diode, photodiode and Hall sensor, so leaving diodes, LEDs, thermistors, LDRs and potential dividers to the circuits notes is right.
- Every audit line is fixed: I_DSS is the off-state leakage current as the pack uses it; the p-type body, n-type source and drain and silicon dioxide layer are taught; there is an I_D against V_GS graph, the minimum operating current, a worked series resistor, a near-vertical Zener breakdown, a spectral response curve, dark current, why photo-conductive mode is used, and a worked tachometer rate.
- Checked the MOSFET curve: every point fits I_D = 0.4(V_GS − 2)² with Vₜₕ = 2 V. The silicon spectral response peaks at 0.9 μm and cuts off near 1.1 μm.
- Reworked every sum (387 Ω, 3000 rpm, 15 mA, 4800 rpm, 85 A, 1.12 × 10⁴ C, 132 s): all right. The resistor practice (8–14 V, 10–30 mA) cannot land on a pack answer.
- The worked example matches its pack question with the figure data written in, and the answer points and tip follow its scheme. The dark-current and logic-gate tips match their schemes. Checks are not copied.
- Changed "This stop meets four of them" to "This note" in Start here.
