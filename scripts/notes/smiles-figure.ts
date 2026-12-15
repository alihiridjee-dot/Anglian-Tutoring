/**
 * A note figure for a molecule or ionic compound, laid out from its SMILES.
 *
 *   bun run scripts/notes/smiles-figure.ts skeletal-formula "CC(O)C" "Propan-2-ol"
 *   bun run scripts/notes/smiles-figure.ts dot-and-cross "N" "Ammonia"
 *   bun run scripts/notes/smiles-figure.ts ionic-bonding "[Mg+2].[O-2]" "Magnesium oxide" outer
 *
 * The last argument is optional:
 *   - for a dot-and-cross diagram, a capital letter written in place of the
 *     central atom's symbol;
 *   - for ionic bonding, "outer" (outer shells only, the default) or "all".
 *
 * It prints a `diagram` block ready to paste into a note's `blocks`. Its brief
 * holds the SMILES and the atoms and bonds OpenChemLib lays out from it: the
 * same layout an exam question's figure gets on the server
 * (src/lib/structures/layout.server.ts). Notes carry the laid-out brief because
 * they are drawn in the browser, with no chemistry library. The block is
 * drawn and checked here before it prints, so what prints passes the note
 * validator.
 */
import * as chem from "openchemlib";
import { drawNoteFigure } from "../../src/lib/notes/noteFigures";
import { dotCrossBrief, ionicBrief, skeletalBrief } from "../../src/lib/structures/structure";

const [kind, smiles, alt, extra] = process.argv.slice(2);
if (!kind || !smiles || !alt)
  throw new Error(
    'Usage: smiles-figure.ts <skeletal-formula|dot-and-cross|ionic-bonding> "<SMILES>" "<alt text>" [letter|outer|all]',
  );

const laid =
  kind === "skeletal-formula"
    ? skeletalBrief(chem, smiles)
    : kind === "dot-and-cross"
      ? dotCrossBrief(chem, smiles, extra ?? null)
      : kind === "ionic-bonding"
        ? ionicBrief(chem, smiles, extra ?? "outer")
        : {
            problem: `can't lay out a ${kind}; use skeletal-formula, dot-and-cross or ionic-bonding`,
          };
if ("problem" in laid) {
  console.error(`${smiles}: ${laid.problem}`);
  process.exit(1);
}

const drawn = drawNoteFigure(laid.brief);
if ("problem" in drawn) {
  console.error(`${smiles}: ${drawn.problem}`);
  process.exit(1);
}

console.log(
  JSON.stringify({ type: "diagram", diagram: { kind: "figure", alt, brief: laid.brief } }),
);
