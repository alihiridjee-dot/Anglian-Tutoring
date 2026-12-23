/**
 * See a draft note as a student does, before it is live.
 *
 *   bun scripts/notes/audit/look.ts <id> [layer]
 *   bun scripts/notes/audit/look.ts --clear        throw away every picture it has taken
 *
 * Draws the note with the site's own page, on a phone (390 wide) and a desktop
 * (1280 wide), and saves it as pictures in reading order in
 * scripts/notes/.sources/look/<id>/ (gitignored). Without a layer it draws the
 * first course's; name another to see what that course adds. It also reports
 * what a picture hides: errors, and anything wider than a phone's screen.
 *
 * It starts the dev server if it isn't running, and hands the draft to the
 * showcase's note page in the browser, so no file of the showcase is touched.
 * This only shows how a note looks. It tests nothing about sign-in or the
 * database, which the test account is for.
 */
import { spawn } from "node:child_process";
import { mkdirSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import type { Note, NoteBoard } from "../../../src/lib/notes/noteFormat";
import { noteNow, ROOT } from "./audit-note";

const PORT = 5199;
const SITE = `http://127.0.0.1:${PORT}`;
/** A showcase note per subject, and the layer the showcase's student is shown for it. */
const SLOT: Record<string, { id: string; layer: NoteBoard }> = {
  biology: { id: "bio-001", layer: "edexcel" },
  chemistry: { id: "chem-005", layer: "aqa" },
  physics: { id: "phys-002", layer: "ocr" },
};

const [id, asked] = process.argv.slice(2);
if (!id) throw new Error("Usage: look.ts <id> [layer], or --clear");
const LOOKS = join(ROOT, "scripts/notes/.sources/look");
if (id === "--clear") {
  rmSync(LOOKS, { recursive: true, force: true });
  process.exit(0);
}
const note = noteNow(id);
const layers = Object.keys(note.boards ?? {}) as NoteBoard[];
const layer = (asked ?? layers[0]) as NoteBoard | undefined;
if (layer && !layers.includes(layer)) throw new Error(`${id} has only: ${layers.join(", ")}`);
const slot = SLOT[note.subject];
const shown = { ...note, boards: layer ? { [slot.layer]: note.boards[layer] } : {} } as Note;

const up = async () => {
  try {
    return (await fetch(SITE, { signal: AbortSignal.timeout(20000) })).ok;
  } catch {
    return false;
  }
};
if (!(await up())) {
  // The public settings the example file gives are all the showcase needs.
  const env = Object.fromEntries(
    readFileSync(join(ROOT, ".env.example"), "utf8")
      .split("\n")
      .filter((l) => /^(VITE_)?SUPABASE_(URL|PUBLISHABLE_KEY)=/.test(l))
      .map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).trim()]),
  );
  spawn("bunx", ["vite", "dev", "--port", String(PORT), "--strictPort", "--host", "127.0.0.1"], {
    cwd: ROOT,
    env: { ...process.env, ...env },
    detached: true,
    stdio: "ignore",
  }).unref();
  for (let i = 0; i < 60 && !(await up()); i++) await Bun.sleep(1000);
}

// Playwright comes with the machine, not the project, so it is found at run time.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const { chromium } = (await import("playwright" as string)) as any;
const out = join(LOOKS, asked ? `${id}.${asked}` : id);
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
let bad = false;
async function draw(name: string, width: number, height: number) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
  const errors: string[] = [];
  page.on("pageerror", (e: Error) => errors.push(e.message));
  let served = false;
  await page.route(
    `**/src/lib/demo/notes/${slot.id}.json*`,
    (r: { fulfill: (o: object) => void }) => {
      served = true;
      r.fulfill({
        contentType: "text/javascript",
        body: `export default ${JSON.stringify(shown)}`,
      });
    },
  );
  await page.goto(`${SITE}/demo/student/notes/${slot.id}`, { timeout: 60000 });
  // The page draws the ³ of dm³ as a raised 3, so its heading reads "dm3".
  const heading = (name: string) => page.getByRole("heading", { name });
  await heading(note.title)
    .or(heading(note.title.normalize("NFKC")))
    .first()
    .waitFor({ timeout: 45000 });
  if (!served) throw new Error("the page did not ask for the note: it shows the showcase's own");
  // Off the side menu, which opens under the mouse and covers the note.
  await page.mouse.move(width / 2, height / 2);
  await page.waitForTimeout(1500);
  // Everything drawn past the right edge, less what scrolls sideways on purpose.
  const wide: string[] = await page.evaluate(() => {
    const seen: string[] = [];
    for (const el of document.querySelectorAll("main *")) {
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.right <= window.innerWidth + 1) continue;
      let p = el.parentElement;
      while (p && !/(auto|scroll|hidden|clip)/.test(getComputedStyle(p).overflowX))
        p = p.parentElement;
      if (!p || p.tagName === "BODY" || p.tagName === "MAIN")
        seen.push(`${el.tagName.toLowerCase()} "${(el.textContent ?? "").trim().slice(0, 50)}"`);
    }
    return seen.slice(0, 6);
  });
  // The page scrolls inside the window, so it is taken a screen at a time.
  const total: number = await page.evaluate(() => {
    const box = [...document.querySelectorAll<HTMLElement>("*")]
      .filter(
        (e) =>
          e.scrollHeight > e.clientHeight + 200 &&
          /(auto|scroll)/.test(getComputedStyle(e).overflowY),
      )
      .sort((a, b) => b.scrollHeight - a.scrollHeight)[0];
    (window as unknown as { box: HTMLElement }).box = box ?? document.documentElement;
    return (box ?? document.documentElement).scrollHeight;
  });
  const step = height - 160;
  let n = 0;
  for (let y = 0; y < total; y += step) {
    await page.evaluate((top: number) => {
      (window as unknown as { box: HTMLElement }).box.scrollTop = top;
    }, y);
    await page.waitForTimeout(250);
    await page.screenshot({ path: join(out, `${name}-${String(++n).padStart(2, "0")}.png`) });
  }
  if (errors.length || wide.length) bad = true;
  console.log(
    `${name}: ${n} pictures${wide.length ? `\n  ✗ wider than the screen: ${wide.join("; ")}` : ""}${errors.length ? `\n  ✗ ${errors.join("\n  ✗ ")}` : ""}`,
  );
  await page.close();
}
await Promise.all([draw("phone", 390, 1400), draw("desktop", 1280, 1400)]);
await browser.close();
console.log(`${out}\nLayer shown: ${layer ?? "none"} (of ${layers.join(", ") || "none"})`);
process.exit(bad ? 1 : 0);
