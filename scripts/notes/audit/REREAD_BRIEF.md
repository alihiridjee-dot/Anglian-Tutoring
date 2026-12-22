# The re-read: right, clear, and with the pictures it needs

For the 570 notes left after the first 56. `AUDIT_BRIEF.md` is still the
standard: its five readings, what is worth changing, how to change a note, the
audit file and the check. This brief changes two of its rules. Where the two
differ, this one wins.

**1. A missing picture is now added.** Ali calls this the key to the whole pass.
**2. Every note is looked at in the browser**, before and after, not only read.

If `scripts/notes/audit/redo/<subject>/<id>.md` exists, an earlier pass changed
the note and was never checked. Read it first: its findings are leads to test
again, not facts.

## The writer, for each note

1. **Look.** `bun scripts/notes/audit/look.ts <id>` draws the note as students
   see it. Read the phone pictures in order, then glance at the desktop ones.
   `look.ts <id> <layer>` shows what another course adds: do it for each layer
   whose extra stops hold a picture, a table or an equation.
2. **Read** it with its pack, the five readings of `AUDIT_BRIEF.md`.
3. **Decide its pictures**, stop by stop (below).
4. **Change it**, validate it and gate it, as `AUDIT_BRIEF.md` says.
5. **Look again** whenever a picture, a table, an equation or a block's place
   changed. A change that looks wrong on the phone is not finished.
6. **Write the audit file.**

### Pictures

Go through the note stop by stop and ask: would an exam paper or a textbook
print a picture here, or would a beginner understand this faster by seeing it?
A structure, an arrangement, a set-up, a cycle, a path of energy or rays, a
shape of a graph: yes. A definition or a list of uses: usually not.

- `FIGURE_BRIEF.md` ("What makes a figure right", "What each kind can't do") and
  the "Pictures" part of `ROAD_BRIEF.md` say what a right picture is and where
  it goes. All of it holds: it says only what the note says, at the note's level.
- `bun scripts/notes/figures-pass/figure-block.ts kinds`, `guide <kind>`,
  `draw '<brief>'`, then `after <id> <address> '<brief>' "<title>"` or
  `replace …`. A molecule comes from `scripts/notes/smiles-figure.ts`. Never use
  that tool's `sign` or `restore`: this pass has its own.
- Usually one new picture, at most two, and never a second picture of one idea.
- A stand-in (a bar chart where exams print a Sankey diagram) is swapped for the
  real thing, if nothing it told the student is lost.
- No picture beats a wrong or decorative one.
- If the right picture can't be drawn by any kind, don't fake it with another.
  Write a `[wanted]` line: what it should show, and where.

Every note's audit file says what was decided, in one of these lines:

```
- [added] s1.b2 metal-lattice: the stop described layers sliding and showed nothing.
- [swapped] s4.b3 bar-chart to sankey: exams print this as a Sankey diagram.
- [wanted] s0.b3: a sheet of graphene, one atom thick, each carbon bonded to three others.
- [pictures] None needed: every stop with something to see already shows it.
```

`gate.ts` refuses a new picture that has no `[added]` line.

### The page

What to look for in the pictures `look.ts` takes, on a phone first:

- anything cut off, overlapping, squashed, or too small to read;
- a formula or an equation's labels broken badly over lines;
- a wall of text: two paragraphs in a row that should be `rows`, `steps`, a
  `table` or a picture;
- a picture far from the words it belongs to; an empty gap; a heading alone;
- a table that is hard to follow once each row becomes a block.

Put it right in the note, with the kit's own blocks, and tag it `[page]`. If the
fault is in the site's code and not in the note, change nothing and write a
`[site]` line: what is wrong, and on which note and stop.

## The checker (a different agent)

As "The check" in `AUDIT_BRIEF.md`, and also:

- Look at every changed note with `look.ts`. You must see it, not infer it.
- For each new or swapped picture, `figure-block.ts brief <id> <address>`, then
  the five questions of "The check" in `FIGURE_BRIEF.md`. A picture that fails
  comes out with `figure-block.ts remove`, and its `[added]` line goes too.
- If the note has no new picture, ask whether the writer was right. If one is
  plainly missing and a kind can draw it, add it and say so under `## Check`.
- Sign with `bun scripts/notes/audit/audit-note.ts sign <id>`.
- A note that can't be made right goes back with `audit-note.ts restore <id>`,
  and its `## Check` says why, so the run does not meet it again.

## The report, writer and checker alike

One line a note and nothing else, so the run stays light:
`<id> | <changes> changes | added, swapped, wanted or none | signed or restored`
