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
