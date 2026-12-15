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

## Check

- The writer used hc/e = 1243 pm kV in the slider (1.243 × 10⁻⁶ V m from the data-sheet constants), matching the practice and the worked 1.24 × 10⁻¹¹ m at 100 kV. Ends checked: 20 kV gives 62.2 pm, 150 kV gives 8.3 pm.
- Beam-control table sits in the AQA extra and CT components in the shared CT stop, as the audit asked. The rotating anode is asked for by one course only, so its row moved into that extra; the shared stop keeps the 1% efficiency.
- Check 1 (λₘᵢₙ at 45 kV) asked the same as the practice, which can land on 45 kV: replaced with the reverse, tube voltage from a 31 pm cut-off (4.0 × 10⁴ V).
- Check 2 gave 4.6 cm, the same answer as a pack half-value-thickness sum: μ now 0.30 cm⁻¹, giving x = ln 5 ÷ 0.30 = 5.4 cm.
- Check 5 (rotating anode) moved out of shared content with its row: replaced with a tungsten-target check.
- Contrast quick check (iodine's property) asked the same as check 3 (barium meal): replaced with a which-pair-is-hardest quick check.
- Attenuation practice could land on the worked 22% (μx = 1.5) and near pack answers (13%, 61%, 38%): μ now 0.36 or 0.44 cm⁻¹, x 1–8 cm (69.8% to 3.0%).
- Figures checked: the attenuation curve's points are e^(−0.25x) to 0.1%; spectrum spikes at 59 and 67 keV and cut-off at 100 keV match the alt text.
- Sums checked: 165 m⁻¹ and 1.5 × 10⁻² m² kg⁻¹; 2.14 × 10⁻¹⁰ m; 1.4 cm; 0.020 m² kg⁻¹; e^(−1.5) = 0.22; (½)³ = ⅛.
- Worked examples match their pack questions; answer points and tips follow their schemes. Every other audit line ticked off. Signed.
