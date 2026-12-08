# Audit pass: progress

A second, stricter reading of every live revision note: accuracy, precision,
coverage, readability and how it sits on the page. `AUDIT_BRIEF.md` is the
standard; each note's findings are in `<subject>/<id>.md`; `gate.ts` holds what
must not move.

- Covered: the 626 notes whose files are what students see.
- Left alone (`HOLD`, 46 notes): every `ibio-` and `ichem-` note, `bio-129` to
  `bio-134`, `chem-106` to `chem-111`, `phys-089` to `phys-093`. Their files are
  part-way through the road rebuild and are not what is live.
- Nothing here is live until it is loaded:
  `bun scripts/notes/audit/gate.ts --signed --load` prints the commands.

`bun scripts/notes/audit/audit-note.ts progress --write` refreshes the table.

<!-- table -->

As of 2026-12-08 18:40 UTC:

| Family  | Notes | Checked | Changed | Awaiting check | Not started |
| ------- | ----: | ------: | ------: | -------------: | ----------: |
| abio    |    90 |       0 |       0 |              0 |          90 |
| bio     |   128 |       0 |       0 |              0 |         128 |
| achem   |   100 |       0 |       0 |              0 |         100 |
| chem    |   105 |       0 |       0 |              0 |         105 |
| aphys   |    99 |       0 |       0 |              0 |          99 |
| iphys   |    16 |       0 |       0 |              0 |          16 |
| phys    |    88 |       0 |       0 |              0 |          88 |
| **All** |   626 |       0 |       0 |                |             |
