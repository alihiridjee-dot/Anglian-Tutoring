# Running the re-read

How one session works through every note left, with nobody watching. Read this
file again whenever you are unsure what to do next, and after your context has
been summarised.

**You are the runner.** You never read a note or a pack yourself: helpers do, and
each one starts with an empty context, does one note, and is gone. That is what
keeps the run going for hundreds of notes. Your own memory is the repository:
`next` always knows what is left.

**One note, one helper.** Ali asked for this on 25 Dec 2026: the context is cleared
after every note, not after every batch. Until batch 45 one writer did eight notes,
and the last of the eight needed the most correcting (2.4 lines against 1.9). So
never give a helper a second note, and never send one that has finished back to
work.

## Start, and after every wake-up

0. Be on the run's own branch, `claude/notes-alevel` (GCSE and IGCSE were done on
   `claude/notes-reread` and are in `main`). `git fetch origin claude/notes-alevel`:
   if it exists, check it out, so finished notes are not done twice. If not, make it
   from `origin/main` and push it. If the commit in `BASE` is missing,
   `git fetch --deepen=500 origin main`.
1. `git status`. If a batch was cut off, leave its files as they are: `next` puts
   notes that are written and not yet checked first. If a draft changed and has
   no audit file, put it back with `audit-note.ts restore <id>`.
2. `bun install` if `node_modules` is missing.

## The loop

1. `bun scripts/notes/audit/audit-note.ts next 8` gives the subject and the ids.
   "Nothing left" means go to **The end**.
2. `bun scripts/notes/audit/pack.ts sql <ids>` prints a read-only query. Run it,
   unchanged, with the Supabase connector (`execute_sql`, project
   `peohauhwquuvghrpmotf`). The answer is large and is saved to a file. Don't
   read it: `bun scripts/notes/audit/pack.ts save <that file> <ids>`.
   Skip this for ids whose `<id>.road.json` is already in `scripts/notes/.sources/`.
   The packs stay out of the repository, so a new machine starts with none: before
   anything else, ask for all the ids left (`audit-note.ts progress --left` lists
   them) in two queries (134 at once work), as each query may wait for Ali's
   approval. Then steps 3 to 6 for each id. Two notes can go side by side,
   and four have worked.
3. **The writer.** One new general-purpose helper for this one note, at max
   effort: "Read scripts/notes/audit/WRITER.md and do what it says, with the briefs
   it names. You are the writer for <subject> note <id>. Finish it. Do not ask
   anything. Other helpers are at work on other notes: leave their files alone."
   Skip an id `next` marks as awaiting its check. A helper can't start helpers, so
   the runner starts every one. A writer takes about 28 minutes.
4. **The checker.** Another new helper for the same note: the same words with
   CHECKER.md, and "You are the checker for <subject> note <id>. You did not write
   it. Finish and sign it." Never give it the writer's report. About 17 minutes.
5. `bun run scripts/notes/validate.ts <subject> --ids <id>`,
   `bun scripts/notes/audit/gate.ts --signed --ids <id>` and
   `bun test src/lib/notes src/lib/figures`. If one fails, a new helper gets the
   message and that id, once. If it still fails, restore the note and write why
   under `## Check` in its audit file.
6. `bun scripts/notes/audit/audit-note.ts progress --write`, then commit only this
   note's draft, its audit file and `PROGRESS.md`, since another note may be half
   done, as "Re-read: <id>, signed, <m> pictures added", and push. Run
   `bun scripts/notes/audit/look.ts --clear` only when no helper is at work.
7. When they are done, go straight back to 1.

Every 80 notes, and not in between, a new helper gathers the `[site]` lines written
since the last time (the next pass is due at 530 notes, and `FOR_SUMMARY.md` lists
what is waiting for it). It fixes the small, certain ones in the notes' own
code (`src/components/notes`, `src/styles.css`), keeping to `AGENTS.md`: the
smallest edit, from the kit. It looks at the note before and after, and runs
`bunx tsc -p tsconfig.json --noEmit`, `bunx eslint src/components/notes` and
`bun test src/lib/notes`. Each is committed on its own. Anything bigger is left
for Ali.

You do nothing else. Don't start checks, scripts or fixes of your own over the
finished notes: the first run did, and it filled its context and changed the page's
code 68 times. If you notice something, it is one line in `FOR_SUMMARY.md`.

## Never stop to ask

- Don't ask a question, offer a choice, enter plan mode or wait for a go-ahead.
  Every decision is in these briefs. Where they don't cover something, take the
  careful option, write one line in the audit file, and go on.
- Don't end your turn while `next` still gives notes.
- Keep commands plain, so none needs approval: no `rm`, no force, no `sleep`, no
  `git reset` or `git clean`. `restore` and `--clear` do what is needed.
- If a command is refused, don't try to get round it. Skip that step or that
  note, say so in the audit file, and go on.
- If the pack query fails, try again once, then do step 1 with the next family's
  notes that already have packs, or stop and let the next wake-up try again.
- A usage limit ends the turn. That is expected: a wake-up message comes every few
  hours and the run picks up where it was.

## Not yours to do

- **Nothing goes live.** Never run `load-notes.ts`, and never write to the
  database: the pack query is the only SQL you run. Ali looks first.
- No pull request, no merge, and no push to any branch but the run's own.
- No script that calls the Anthropic API (`AGENTS.md`, rule 12).
- No note in `HOLD`, and no new kind of picture: that is what `[wanted]` is for.

## The end

When `next` says nothing is left: write `scripts/notes/audit/SUMMARY.md`, one page
for Ali, with how many notes changed, how many pictures were added, every
`[wanted]` picture, every `[site]` fault not fixed, and every note restored and
why. Fold in `FOR_SUMMARY.md`, which holds what the runner saw that no audit file
says. Run `bun test`, commit, push, then turn off the scheduled task that wakes the
run.
