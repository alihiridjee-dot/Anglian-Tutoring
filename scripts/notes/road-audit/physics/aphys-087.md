# aphys-087 X-ray imaging and CT scanning: road audit

- **Wrong science**: the slider uses hc/e = 1240 pm kV; with the data-sheet constants it is 1243, so its answers drift from a hand calculation. Fix the constant.
- **Wrong science**: the AQA extra says the CT beam is made monochromatic so "attenuation depends on the tissue and not on the spectrum"; fine, but it sits in a heading-only stop. Keep it, in road style.
- **Misplaced**: the beam-control table (intensity, energy, sharpness, contrast, dose) is AQA 3.10.5.1 only but sits in the shared stops. Move it to the AQA extra.
- **Misplaced**: CT components (rotating tube, thin fan beam, ring of detectors) are hidden in the OCR extra, though every course asks how CT works. Move them into the shared CT stop.
- **Gap, AQA 3.10.5.1**: no mention that only about 1% of the electrons' energy becomes X-rays, which is why the anode must rotate; no picture of the spectrum.
- **Gap, AQA 3.10.5.4 / OCR 6.5.1g**: CT and plain X-ray are never set side by side on resolution, dose and cost.
- **Gap, OCR 6.5.1c**: the Compton row does not say the scattered photon has less energy (longer wavelength), the comparison the scheme needs.
- **Hard for a beginner**: "thermionic emission", "characteristic" and "attenuation coefficient" arrive unexplained; no analogy for a shadow image; no picture of exponential fall.
- **Maths**: half-value thickness and μₘ have no worked numbers; the attenuation check reverses a familiar past-paper style sum. New sums with the note's own numbers.
- **Road format**: no stops, `key-points` in every section, tables where rows fit, no quick checks, checks lack points, extras headed "Detail this course asks for".
