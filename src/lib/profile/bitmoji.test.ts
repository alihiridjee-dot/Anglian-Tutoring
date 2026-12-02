import { describe, expect, test } from "bun:test";
import {
  BACKDROPS,
  DEFAULT_BITMOJI,
  EXTRAS,
  EYE_STYLES,
  HAIR_COLOURS,
  HAIR_STYLES,
  MOUTH_STYLES,
  OUTFIT_COLOURS,
  OUTFIT_STYLES,
  SKIN_TONES,
  bitmojiDataUrl,
  randomBitmoji,
  renderBitmojiSvg,
  sanitizeBitmoji,
  seedBitmoji,
} from "./bitmoji";

describe("bitmoji avatar generator", () => {
  test("seedBitmoji is deterministic for the same user id", () => {
    const a = seedBitmoji("user-abc-123");
    const b = seedBitmoji("user-abc-123");
    expect(a).toEqual(b);
  });

  test("sanitizeBitmoji replaces unknown or hostile values with safe defaults", () => {
    const cleaned = sanitizeBitmoji({
      skin: "<script>alert(1)</script>",
      hair: "mohawk",
      hairColour: "rainbow",
      eyes: 42,
      mouth: null,
      extra: "laser",
      outfit: "cape",
      outfitColour: "neon",
      backdrop: "void",
    });
    expect(cleaned).toEqual(DEFAULT_BITMOJI);
  });

  test("renderBitmojiSvg outputs clean SVG for every option across all traits", () => {
    const variants = [
      ...SKIN_TONES.map((s) => ({ ...DEFAULT_BITMOJI, skin: s.id })),
      ...HAIR_STYLES.map((h) => ({ ...DEFAULT_BITMOJI, hair: h.id })),
      ...HAIR_COLOURS.map((c) => ({ ...DEFAULT_BITMOJI, hairColour: c.id })),
      ...EYE_STYLES.map((e) => ({ ...DEFAULT_BITMOJI, eyes: e.id })),
      ...MOUTH_STYLES.map((m) => ({ ...DEFAULT_BITMOJI, mouth: m.id })),
      ...EXTRAS.map((x) => ({ ...DEFAULT_BITMOJI, extra: x.id })),
      ...OUTFIT_STYLES.map((o) => ({ ...DEFAULT_BITMOJI, outfit: o.id })),
      ...OUTFIT_COLOURS.map((c) => ({ ...DEFAULT_BITMOJI, outfitColour: c.id })),
      ...BACKDROPS.map((b) => ({ ...DEFAULT_BITMOJI, backdrop: b.id })),
    ];

    for (const cfg of variants) {
      const svg = renderBitmojiSvg(cfg);
      expect(svg.startsWith("<svg ")).toBe(true);
      expect(svg.endsWith("</svg>")).toBe(true);
      expect(svg).toContain('viewBox="0 0 256 256"');
      expect(svg).not.toContain("undefined");
      expect(svg).not.toContain("NaN");
      expect(svg).not.toContain("<script");
    }
  });

  test("hijab hides ears so they never poke through the headscarf", () => {
    const withHijab = renderBitmojiSvg({ ...DEFAULT_BITMOJI, hair: "hijab" });
    const withoutHijab = renderBitmojiSvg({ ...DEFAULT_BITMOJI, hair: "short" });
    expect(withHijab).not.toContain('<ellipse cx="77" cy="132"');
    expect(withoutHijab).toContain('<ellipse cx="77" cy="132"');
  });

  test("randomBitmoji always yields valid sanitized configs", () => {
    let i = 0;
    const rng = () => (i++ * 0.37) % 1;
    for (let k = 0; k < 20; k++) {
      const cfg = randomBitmoji(rng);
      expect(sanitizeBitmoji(cfg)).toEqual(cfg);
    }
  });

  test("bitmojiDataUrl encodes the rendered SVG as an image/svg+xml data URI", () => {
    const url = bitmojiDataUrl(DEFAULT_BITMOJI);
    expect(url.startsWith("data:image/svg+xml;charset=utf-8,")).toBe(true);
    expect(decodeURIComponent(url.slice("data:image/svg+xml;charset=utf-8,".length))).toBe(
      renderBitmojiSvg(DEFAULT_BITMOJI),
    );
  });
});
