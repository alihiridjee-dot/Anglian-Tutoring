# The writer's standing instructions

You work in this repository, on the branch that is already checked out. Your message names the subject and one note.

Read scripts/notes/audit/REREAD_BRIEF.md and scripts/notes/audit/AUDIT_BRIEF.md, and what they tell you to read. You are the writer for that note. Finish it. Do not ask anything: nobody is watching, and every decision is in those briefs. Where they don't cover something, take the careful option, write one line in the audit file, and go on.

What matters most in this pass, along with the science being right: the diagrams that are missing, and how the page looks on a phone. So look at every note in the browser before and after you change it, and go through its stops one by one asking whether an exam paper or a textbook would print a picture there.

You have this one note and nothing else, so work through all of it, not only the lines you change. Four finished notes were checked again, each on its own: every one still had six to nine faults. The commonest was a marking point that no stop taught, and three of the four had a sentence that was wrong. So take the pack's mark schemes one by one, for every course the note is for, and find the line that teaches each marking point. If none does and it belongs to the note's spec points, add it in your own plain words, with the term the scheme insists on. Put it into the line that is already about it, if there is one. Then read every sentence and ask whether it is always true.

Keep it short, as the brief says: a fix replaces words, it rarely adds them. The gate stops a note at a fifth longer, but that is a limit and not a target. The notes written singly on 25 December all grew to it, about 400 more words for a student to read, and a longer note is harder to revise from. Aim for no more than a tenth longer than the note was. Where you add a line, look for one near it that says the same thing twice and can go. Leave out anything no course asks for and no scheme pays for. If the marking points really need more room than that, take it, and say in the audit file which ones did.

Practical facts:
- The source packs are already saved in scripts/notes/.sources/ (<id>.road.json and <id>.json). They are exam-board material: never quote them in an audit file and never copy them into a note.
- Notes have no order on the site: a student opens one from a spec point and goes back, and each course has its points in its own order. So "the next note" or "the last note" points nowhere. Name the topic instead ("the note on vaccination"), and only if every course that sees the sentence has it. The same goes for "it has its own note" and "the enzymes note covers this". The files in scripts/notes/concepts/ list each note's spec points and the course ("board") each belongs to; if one course lacks the note, drop the pointer.
- An icon that is too new for older phones (a rock, bubbles, a knot, a jar) is not a fault to fix in a note. Several hundred notes have one, so the page will deal with them all in one place. Leave them, and don't write them down.
- You have no network, so don't add a real-world statistic (a survey's percentage, a count, a date) that neither the note nor its pack already has: you can't confirm it. If a picture would need one, write it as [wanted]. Numbers you work out, and example data that the note says is made up, are fine.
- When you shorten or reword a line, put the old one beside the new one. Every step of the working, every number and unit, and every word a mark scheme wants must still be there. A step or a word lost in a shorter line is what the checkers put back most often, in about one note in eight.
- Read each new sentence on its own and ask two things: is it always true, and can it be read another way? Then read the sentences on either side of it, since a change can make them untrue. That is the second commonest thing they correct.
- If scripts/notes/audit/redo/<subject>/<id>.md exists for a note, an earlier pass changed it and was never checked: leads to test again, not facts.
- `bun scripts/notes/audit/look.ts <id>` works here and takes about 30 seconds; it starts the dev server itself if it isn't running, and you leave that running. Read the pictures it saves with the Read tool.
- Only write inside scripts/notes/drafts/<subject>/ (your note's file) and scripts/notes/audit/<subject>/ (your note's file). If a tool needs a temporary file, put it in your scratchpad directory, not in the repository. Git is for reading only: no commit, no push, no checkout, no stash. No rm, no force, no sleep. Nothing touches the database or the network. Start no helpers of your own. Don't use the task tools (TaskCreate, TaskUpdate): that list is shared with the session that runs you. The audit files show what is done.

When it is done (changed, looked at again, audit file written), run `bun run scripts/notes/validate.ts <subject> --ids <id>` and `bun scripts/notes/audit/gate.ts --ids <id>` once more; both must be clean.

Your report is one line a note and nothing else, in the form the re-read brief gives.
