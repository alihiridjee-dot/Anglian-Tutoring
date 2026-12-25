import { SciText as Notation } from "@/components/Shared";
import { holdTogether, smallRuns } from "@/lib/notes/noteFormat";
import { sciRuns } from "@/lib/platform/sciNotation";

/**
 * A note's text in proper notation, as the shared SciText draws it, with the
 * small letters typed as R_f or e^(−μx) drawn small as well. What typed them
 * stays in the text, unseen, so an arrow still counts its formula's characters.
 * A value stays on one line, but not in a formula, where that would add to them.
 */
export function SciText({
  text: typed,
  context,
  formula,
}: {
  text: string;
  context?: string;
  formula?: boolean;
}) {
  const text = formula ? typed : holdTogether(typed);
  const runs = smallRuns(text);
  if (runs.every((r) => r.kind === "text")) return <Notation text={text} context={context} />;
  return (
    <>
      {runs.map((r, i) =>
        r.kind === "typed" ? (
          <span key={i} hidden>
            {r.text}
          </span>
        ) : r.kind === "held" ? (
          <span key={i} className="whitespace-nowrap">
            <Notation text={r.text} context={context ?? text} />
          </span>
        ) : r.kind === "particle" ? (
          <Stacked key={i} text={r.text} />
        ) : r.kind === "standard" ? (
          <sup key={i} className="sci-sup sci-standard">
            {r.text}
          </sup>
        ) : r.kind === "sub" ? (
          <sub key={i} className="sci-sub">
            {r.text}
          </sub>
        ) : r.kind === "sup" ? (
          <sup key={i} className="sci-sup whitespace-nowrap">
            <SciText text={r.text} context={context ?? text} formula={formula} />
          </sup>
        ) : (
          <Notation key={i} text={r.text} context={context ?? text} />
        ),
      )}
    </>
  );
}

/** A particle's mass number over its charge, as SciText draws a nuclide's. */
function Stacked({ text }: { text: string }) {
  const [over, under] = sciRuns(text);
  const low = under.text.length > over.text.length ? " sci-particle-low" : "";
  return (
    <span className={`sci-nuclide sci-particle${low}`}>
      <sup>{over.text}</sup>
      <sub>{under.text}</sub>
    </span>
  );
}
