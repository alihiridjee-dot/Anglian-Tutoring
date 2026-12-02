import { describe, expect, test } from "bun:test";
import { Coverage, type CoverageRow } from "./curriculumCoverage";

const row = (
  level: CoverageRow["level"],
  board: CoverageRow["board"],
  subject: CoverageRow["subject"],
  specPointCount = 10,
  topicCount = 5,
): CoverageRow => ({ level, board, subject, topicCount, specPointCount });

/**
 * Mirrors what curriculum_coverage() actually returns in production, gaps and
 * all: International GCSE has no physics yet, and Trilogy exists only under AQA.
 * Those gaps are the reason the gating exists, so they are the fixture.
 */
const LIVE: CoverageRow[] = [
  row("gcse", "edexcel", "biology", 165),
  row("gcse", "edexcel", "chemistry", 243),
  row("gcse", "edexcel", "physics", 296),
  row("gcse", "aqa", "biology", 92),
  row("gcse", "aqa", "chemistry", 124),
  row("gcse", "aqa", "physics", 81),
  row("gcse", "ocr", "biology", 138),
  row("gcse", "ocr", "chemistry", 147),
  row("gcse", "ocr", "physics", 182),
  row("igcse", "edexcel", "biology", 176),
  row("igcse", "edexcel", "chemistry", 182),
  row("alevel", "aqa", "biology", 10),
  row("alevel", "aqa", "chemistry", 5),
  row("alevel", "aqa", "physics", 6),
  row("gcse_trilogy", "aqa", "biology", 71),
  row("gcse_trilogy", "aqa", "chemistry", 93),
  row("gcse_trilogy", "aqa", "physics", 52),
];

describe("Coverage", () => {
  const c = new Coverage(LIVE);

  test("every level we hold content for is offered", () => {
    expect(c.levels().sort()).toEqual(["alevel", "gcse", "gcse_trilogy", "igcse"]);
  });

  test("International GCSE is a level of its own, not a board", () => {
    // Every board runs an International GCSE; we currently hold Edexcel's, so
    // that is the only board offered at this level today.
    expect(c.boardsFor("igcse")).toEqual(["edexcel"]);
    expect(c.has("igcse", "edexcel", "biology")).toBe(true);
    // Same board, different qualification: the domestic GCSE has its own rows,
    // and the two must never be treated as one another.
    expect(c.boardsFor("gcse")).toEqual(["edexcel", "aqa", "ocr"]);
    expect(c.has("gcse", "edexcel", "biology")).toBe(true);
    expect(c.has("igcse", "edexcel", "physics")).toBe(false);
    expect(c.has("gcse", "edexcel", "physics")).toBe(true);
  });

  test("Trilogy is AQA-only", () => {
    expect(c.boardsFor("gcse_trilogy")).toEqual(["aqa"]);
    expect(c.has("gcse_trilogy", "edexcel", "biology")).toBe(false);
    expect(c.has("gcse_trilogy", "ocr", "biology")).toBe(false);
    expect(c.has("gcse_trilogy", "aqa", "biology")).toBe(true);
  });

  test("iGCSE offers biology and chemistry but not physics", () => {
    expect(c.subjectsFor("igcse", "edexcel")).toEqual(["biology", "chemistry"]);
    expect(c.has("igcse", "edexcel", "physics")).toBe(false);
    expect(c.boardsForSubject("igcse", "physics")).toEqual([]);
  });

  test("physics is available on every ordinary GCSE board", () => {
    expect(c.boardsForSubject("gcse", "physics")).toEqual(["edexcel", "aqa", "ocr"]);
  });

  test("A-Level is AQA-only across all three subjects", () => {
    expect(c.boardsFor("alevel")).toEqual(["aqa"]);
    expect(c.subjectsFor("alevel", "aqa")).toEqual(["biology", "chemistry", "physics"]);
  });

  test("a topics-only combination does not count as covered", () => {
    // A board with headings but no spec points is still an empty app.
    const thin = new Coverage([row("gcse", "edexcel", "biology", 0, 9)]);
    expect(thin.has("gcse", "edexcel", "biology")).toBe(false);
    expect(thin.levels()).toEqual([]);
    expect(thin.boardsFor("gcse")).toEqual([]);
  });

  test("no rows reports empty so callers can skip gating instead of locking everyone out", () => {
    const none = new Coverage([]);
    expect(none.isEmpty).toBe(true);
    expect(none.levels()).toEqual([]);
  });

  test("a board with no curriculum is never offered, at any level", () => {
    // Cambridge and OxfordAQA are in the taxonomy before any of their specs are
    // loaded. Every student picker filters through here, so this is what keeps
    // them out of sight until a tutor syncs one.
    for (const level of ["gcse", "gcse_trilogy", "igcse", "alevel"] as const) {
      expect(c.boardsFor(level)).not.toContain("cambridge");
      expect(c.boardsFor(level)).not.toContain("oxford_aqa");
    }
  });

  test("a new board appears at iGCSE, for its own subjects, once its spec is loaded", () => {
    const withCambridge = new Coverage([...LIVE, row("igcse", "cambridge", "physics", 40)]);
    expect(withCambridge.boardsFor("igcse")).toEqual(["edexcel", "cambridge"]);
    expect(withCambridge.boardsForSubject("igcse", "physics")).toEqual(["cambridge"]);
    expect(withCambridge.boardsForSubject("igcse", "biology")).toEqual(["edexcel"]);
    expect(withCambridge.boardsFor("gcse")).toEqual(["edexcel", "aqa", "ocr"]);
  });

  test("OxfordAQA is never offered, even with its spec loaded", () => {
    // Its spec is in the database but it has no notes, papers, videos or
    // practice, so a family who picked it would land on an empty course.
    const withOxford = new Coverage([
      ...LIVE,
      row("igcse", "cambridge", "biology", 120),
      row("igcse", "cambridge", "chemistry", 130),
      row("igcse", "cambridge", "physics", 140),
      row("igcse", "oxford_aqa", "biology", 180),
      row("igcse", "oxford_aqa", "chemistry", 190),
      row("igcse", "oxford_aqa", "physics", 195),
    ]);
    expect(withOxford.has("igcse", "oxford_aqa", "biology")).toBe(false);
    expect(withOxford.offersBoard("igcse", "oxford_aqa")).toBe(false);
    expect(withOxford.boardsFor("igcse")).toEqual(["edexcel", "cambridge"]);
    expect(withOxford.boardsForSubject("igcse", "physics")).toEqual(["cambridge"]);
    expect(withOxford.boardsOffered("igcse", "biology")).not.toContain("oxford_aqa");
    expect(withOxford.subjectsFor("igcse", "oxford_aqa")).toEqual([]);
    // Hiding it never empties the level: Cambridge and Edexcel still teach it.
    expect(withOxford.offersBoard("igcse", "cambridge")).toBe(true);
    expect(withOxford.offersBoard("igcse", "edexcel")).toBe(true);
    expect(withOxford.offersLevel("igcse")).toBe(true);
  });

  test("a level held only by OxfordAQA is not offered", () => {
    const onlyOxford = new Coverage([row("igcse", "oxford_aqa", "physics", 195)]);
    expect(onlyOxford.levels()).toEqual([]);
    expect(onlyOxford.offersLevel("igcse")).toBe(false);
  });

  test("results follow taxonomy order, not row order", () => {
    const shuffled = new Coverage([
      row("gcse", "ocr", "physics"),
      row("gcse", "edexcel", "physics"),
      row("gcse", "aqa", "physics"),
    ]);
    expect(shuffled.boardsForSubject("gcse", "physics")).toEqual(["edexcel", "aqa", "ocr"]);
  });
});

describe("Coverage for the onboarding pickers", () => {
  const c = new Coverage(LIVE);
  // A failed or unfinished curriculum_coverage() read: no rows at all.
  const unknown = new Coverage([]);

  test("known coverage gates levels, boards and per-subject boards as before", () => {
    expect(c.offersLevel("gcse")).toBe(true);
    expect(c.offersBoard("alevel", "aqa")).toBe(true);
    expect(c.offersBoard("alevel", "edexcel")).toBe(false);
    expect(c.boardsOffered("igcse", "physics")).toEqual([]);
    expect(c.boardsOffered("gcse_trilogy", "biology")).toEqual(["aqa"]);
  });

  test("unknown coverage blocks nothing: every level, board and subject is offered", () => {
    for (const level of ["gcse", "gcse_trilogy", "igcse", "alevel"] as const) {
      expect(unknown.offersLevel(level)).toBe(true);
      expect(unknown.offersBoard(level, "edexcel")).toBe(true);
      expect(unknown.boardsOffered(level, "physics").length).toBeGreaterThan(0);
    }
    expect(unknown.boardsOffered(null, "biology").length).toBeGreaterThan(0);
  });

  test("with coverage known but no level yet, no board is offered for a subject", () => {
    expect(c.boardsOffered(null, "biology")).toEqual([]);
  });
});
