/** Chemistry: displayed and skeletal formulae, dot-and-cross (covalent and ionic), electron shells, particle diagrams, the periodic table, VSEPR shapes and enthalpy cycles. */
import { apparatusStep } from "./apparatusStep";
import { displayedFormula } from "./displayedFormula";
import { dotAndCross } from "./dotAndCross";
import { electronShells } from "./electronShells";
import { enthalpyCycle } from "./enthalpyCycle";
import { fractionatingColumn } from "./fractionatingColumn";
import { ionicBonding } from "./ionicBonding";
import type { FigureKind } from "./kind";
import { metalLattice } from "./metalLattice";
import { orbitalBox } from "./orbitalBox";
import { particleDiagram } from "./particleDiagram";
import { periodicTable } from "./periodicTable";
import { polymerUnit } from "./polymerUnit";
import { skeletalFormula } from "./skeletalFormula";
import { stoichiometryBar } from "./stoichiometryBar";
import { vsepr } from "./vsepr";

export const CHEMISTRY_KINDS: FigureKind[] = [
  displayedFormula as unknown as FigureKind,
  dotAndCross as unknown as FigureKind,
  electronShells as unknown as FigureKind,
  ionicBonding as unknown as FigureKind,
  particleDiagram as unknown as FigureKind,
  periodicTable as unknown as FigureKind,
  skeletalFormula as unknown as FigureKind,
  vsepr as unknown as FigureKind,
  enthalpyCycle as unknown as FigureKind,
  orbitalBox as unknown as FigureKind,
  metalLattice as unknown as FigureKind,
  polymerUnit as unknown as FigureKind,
  stoichiometryBar as unknown as FigureKind,
  fractionatingColumn as unknown as FigureKind,
  apparatusStep as unknown as FigureKind,
];
