/** Biology: family trees, flow diagrams and cycles, evolutionary trees, timelines, agar plates, pyramids and trophic food webs. */
import { agarPlate } from "./agarPlate";
import { cellDivision } from "./cellDivision";
import { evolutionaryTree } from "./evolutionaryTree";
import { eyeOptics } from "./eyeOptics";
import { familyTree } from "./familyTree";
import { feedbackLoop } from "./feedbackLoop";
import { flowDiagram } from "./flowDiagram";
import type { FigureKind } from "./kind";
import { metabolicCycle } from "./metabolicCycle";
import { pyramid } from "./pyramid";
import { timeline } from "./timeline";
import { trophicWeb } from "./trophicWeb";
import { vesselPressure } from "./vesselPressure";

export const BIOLOGY_KINDS: FigureKind[] = [
  familyTree as unknown as FigureKind,
  flowDiagram as unknown as FigureKind,
  evolutionaryTree as unknown as FigureKind,
  timeline as unknown as FigureKind,
  agarPlate as unknown as FigureKind,
  pyramid as unknown as FigureKind,
  trophicWeb as unknown as FigureKind,
  cellDivision as unknown as FigureKind,
  metabolicCycle as unknown as FigureKind,
  vesselPressure as unknown as FigureKind,
  eyeOptics as unknown as FigureKind,
  feedbackLoop as unknown as FigureKind,
];
