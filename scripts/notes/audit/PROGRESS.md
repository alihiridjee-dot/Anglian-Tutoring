# Audit pass: progress

A second, stricter reading of every live revision note: accuracy, precision,
coverage, readability and how it sits on the page. `AUDIT_BRIEF.md` is the
standard; each note's findings are in `<subject>/<id>.md`; `gate.ts` holds what
must not move.

- Covered: the 626 notes whose files are what students see.
- Left alone (`HOLD`, 46 notes): every `ibio-` and `ichem-` note, `bio-129` to
  `bio-134`, `chem-106` to `chem-111`, `phys-089` to `phys-093`. Their files are
  part-way through the road rebuild and are not what is live.
- The first 56 were loaded on 22 Dec 2026, with the figures pass's 45 notes.
  The rest are read under `REREAD_BRIEF.md`, run as `RUN.md` says.
- Nothing here is live until it is loaded:
  `bun scripts/notes/audit/gate.ts --signed --load` prints the commands.
- The 12 awaiting check (`abio-006`, `abio-007`, `bio-009`, `achem-008` to
  `achem-011`, `chem-008`, `aphys-006` to `aphys-009`) were put back as they are
  live: their changes were never checked. Their audit files, in `redo/`, list
  what to make again. The work on `achem-012`, `achem-013`, `phys-005`,
  `phys-006` and `abio-009` was never pushed and is lost.

`bun scripts/notes/audit/audit-note.ts progress --write` refreshes the table.

<!-- table -->

As of 2026-12-25 12:18 UTC:

| Family | Notes | Checked | Changed | Awaiting check | Not started |
| --- | --: | --: | --: | --: | --: |
| abio | 90 | 8 | 8 | 0 | 82 |
| bio | 128 | 128 | 128 | 0 | 0 |
| achem | 100 | 61 | 61 | 1 | 38 |
| chem | 105 | 105 | 105 | 0 | 0 |
| aphys | 99 | 8 | 8 | 0 | 91 |
| iphys | 16 | 16 | 16 | 0 | 0 |
| phys | 88 | 88 | 88 | 0 | 0 |
| **All** | 626 | 414 | 414 | | |
