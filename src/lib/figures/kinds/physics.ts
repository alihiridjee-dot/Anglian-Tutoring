/** Physics: moments, field patterns, the EM spectrum, longitudinal waves, shapes with their sizes, Sankey energy diagrams, energy levels and 2D vector diagrams. */
import { emSpectrum } from "./emSpectrum";
import { energyLevels } from "./energyLevels";
import { feynman } from "./feynman";
import { fieldPattern } from "./fieldPattern";
import { hrDiagram } from "./hrDiagram";
import type { FigureKind } from "./kind";
import { longitudinalWave } from "./longitudinalWave";
import { moments } from "./moments";
import { nuclearDecay } from "./nuclearDecay";
import { orbitDiagram } from "./orbitDiagram";
import { oscilloscope } from "./oscilloscope";
import { sankey } from "./sankey";
import { shapeSizes } from "./shapeSizes";
import { transformer } from "./transformer";
import { vectorDiagram } from "./vectorDiagram";

export const PHYSICS_KINDS: FigureKind[] = [
  moments as unknown as FigureKind,
  fieldPattern as unknown as FigureKind,
  emSpectrum as unknown as FigureKind,
  longitudinalWave as unknown as FigureKind,
  shapeSizes as unknown as FigureKind,
  sankey as unknown as FigureKind,
  energyLevels as unknown as FigureKind,
  vectorDiagram as unknown as FigureKind,
  nuclearDecay as unknown as FigureKind,
  feynman as unknown as FigureKind,
  oscilloscope as unknown as FigureKind,
  hrDiagram as unknown as FigureKind,
  transformer as unknown as FigureKind,
  orbitDiagram as unknown as FigureKind,
];
