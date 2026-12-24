# Running the re-read

How one session works through every note left, eight at a time, with nobody
watching. Read this file again whenever you are unsure what to do next, and
after your context has been summarised.

**You are the runner.** You never read a note or a pack yourself: helpers do, and
each one starts with an empty context and is gone when its batch is done. That is
what keeps the run going for hundreds of notes. Your own memory is the
repository: `next` always knows what is left.

## Start, and after every wake-up

0. Be on the run's own branch, `claude/notes-reread`. A new machine may start on
   another one: `git fetch origin claude/notes-reread`, and if it exists, check it
   out, so finished batches are not done twice. If the commit in `BASE` is
   missing, `git fetch --deepen=300 origin claude/notes-reread`.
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
   Skip this for ids whose `<id>.road.json` is already in `scripts/notes/.sources/`:
   all 562 left were fetched on 23 Dec 2026. If a new machine has lost them, ask
   for many batches in one query (134 ids work), as each may wait for approval.
3. **The writer.** One new general-purpose helper, in the foreground, at max
   effort: "Read scripts/notes/audit/REREAD_BRIEF.md and AUDIT_BRIEF.md, and what
   they tell you to read. You are the writer for <subject> notes <ids>. Finish
   every one. Do not ask anything." Skip the ids `next` marks as awaiting their
   check.
4. **The checker.** A second new helper, the same way: "… You are the checker for
   …. You did not write these. Finish and sign every one." Never give it the
   writer's report.
5. `bun run scripts/notes/validate.ts <subject> --ids <ids>`,
   `bun scripts/notes/audit/gate.ts --signed --ids <ids>` and
   `bun test src/lib/notes src/lib/figures`. If one fails, a new helper gets the
   message and those ids, once. If it still fails, restore the notes that fail
   and write why under `## Check` in their audit files.
6. `bun scripts/notes/audit/audit-note.ts progress --write`,
   `bun scripts/notes/audit/look.ts --clear`, then commit `scripts/notes` as
   "Re-read: <first id> to <last id>, <n> signed, <m> pictures added" and push.
7. Go straight back to 1, in the same turn.

Every tenth batch, gather the `[site]` lines written since the last time. Fix the
small, certain ones in the notes' own code (`src/components/notes`,
`src/styles.css`), keeping to `AGENTS.md`: the smallest edit, from the kit. Look at
the note before and after, and run `bunx tsc -p tsconfig.json --noEmit`,
`bunx eslint src/components/notes` and `bun test src/lib/notes`. Commit each on
its own. Leave anything bigger for Ali.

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
