# achem-068 Structural and E/Z isomerism: road audit

- **Wrong science**: nothing reversed, but the old CIP steps never said priority is by atomic number of the first atom, not the mass of the group; two schemes ignore mass-based answers. Fixed in the CIP stop and its mistakes.
- **Gap (all courses)**: no drawn structures at all. Every isomer a student must draw or recognise now comes from SMILES (C₆H₁₄ set, E/Z pairs, CIP examples).
- **Gap (OCR 4.1.3c, AQA 3.3.1.3)**: no worked CIP example where E is not trans, and none with a tie at the first atom. Added 2-bromobut-2-ene (E but cis) and 3-methylhex-3-ene (ethyl beats methyl).
- **Gap (CAIE 13.4.3, Edexcel 6A.7)**: restricted rotation was not explained through the π bond's sideways overlap. Added.
- **Gap (OCR 4.1.3d)**: no method for deciding and drawing E/Z isomers from a structural formula. Added a four-move trail and a worked pair.
- **Gap (Edexcel 6A.6)**: displayed formulae not mentioned. Taught in words.
- **Misplaced**: every board extra was a list of spec wording under "Detail this course asks for", repeating the shared note. Removed; only Cambridge keeps an extra (optical isomers, chiral centres, cis/trans in rings), taught with figures.
- **Hard for a beginner**: no analogy, no pictures, key-points blocks instead of quick checks. Rebuilt as stops with an analogy, sorts and quick checks.
- **Maths / copying**: the C₅H₁₂ isomer count gives the same answer as a pack question; replaced with C₆H₁₄ (five isomers). Example pairs no longer reuse pack compounds.
- **Exam data**: no worked examples and no exemplar ids. Each course now has one from its pack.

## Check

- Every audit line is fixed: CIP by atomic number, structures from SMILES, E-but-cis and tie-break examples, π-bond restricted rotation, the four-move trail, displayed formulae, Cambridge-only extra, C₆H₁₄ set.
- All 15 figures re-run through smiles-figure.ts: every brief matches fresh output with its smiles unchanged. Stereo SMILES checked by hand against their names (E/Z pairs, Z-3-methylhex-3-ene, E-2-bromobut-2-ene, cis/trans 1,2-dimethylcyclobutane).
- The first 2-chlorobutane figure draws Cl on a hashed bond, but its alt said wedge; both enantiomer alts now name the bond the figure really draws.
- Two tips overclaimed: the schemes accept equivalents of "priority" (such as highest atomic number), so both now say so.
- Names, formulae, sorts and isomer counts checked; checks and quick checks restage no pack question; naming agrees with achem-066/067.
