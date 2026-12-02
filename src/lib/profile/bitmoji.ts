/**
 * Custom illustrated avatar ("Bitmoji") builder data and pure SVG renderer.
 *
 * Every user can build a character in the app's bold-outline "exam-board pop"
 * look instead of uploading a photograph. Because every field is constrained to
 * a closed allowlist of keys, `renderBitmojiSvg` never interpolates untrusted
 * input and produces identical output for both the live preview (`<img>` data
 * URI) and the 512px JPEG rasterised to the private `avatars` storage bucket.
 */

export const SKIN_TONES = [
  { id: "porcelain", label: "Porcelain", fill: "#FDE0CC", shadow: "#E8BA9E", blush: "#F69C9E" },
  { id: "peach", label: "Peach", fill: "#F5C7A3", shadow: "#DC9F77", blush: "#F28D92" },
  { id: "honey", label: "Honey", fill: "#E2A677", shadow: "#C58152", blush: "#E57A7F" },
  { id: "tan", label: "Golden", fill: "#C98956", shadow: "#A66537", blush: "#D56A6E" },
  { id: "caramel", label: "Caramel", fill: "#AD6C40", shadow: "#884C27", blush: "#C35C61" },
  { id: "umber", label: "Umber", fill: "#8A4F2D", shadow: "#68361B", blush: "#A94C52" },
  { id: "cocoa", label: "Cocoa", fill: "#67381F", shadow: "#4A2411", blush: "#8E3D43" },
  { id: "espresso", label: "Espresso", fill: "#482414", shadow: "#30150A", blush: "#733036" },
] as const;

export const HAIR_STYLES = [
  { id: "short", label: "Classic" },
  { id: "swept", label: "Side-swept" },
  { id: "spiky", label: "Spiky" },
  { id: "curly", label: "Curly" },
  { id: "puffs", label: "Space buns" },
  { id: "bob", label: "Bob" },
  { id: "long", label: "Long" },
  { id: "ponytail", label: "Ponytail" },
  { id: "buzz", label: "Buzz" },
  { id: "hijab", label: "Hijab" },
  { id: "beanie", label: "Beanie" },
  { id: "bald", label: "Smooth" },
] as const;

export const HAIR_COLOURS = [
  { id: "jet", label: "Jet black", fill: "#1E2430", shade: "#11151E" },
  { id: "espresso", label: "Dark brown", fill: "#492C1E", shade: "#321C12" },
  { id: "chestnut", label: "Chestnut", fill: "#7C4527", shade: "#5C3019" },
  { id: "auburn", label: "Auburn", fill: "#B54A2A", shade: "#8A341B" },
  { id: "honey", label: "Blonde", fill: "#E0AE4E", shade: "#BA8930" },
  { id: "silver", label: "Silver", fill: "#B6C0CE", shade: "#8C98A9" },
  { id: "ocean", label: "Ocean", fill: "#2563EB", shade: "#1D4ED8" },
  { id: "teal", label: "Teal", fill: "#0D9488", shade: "#0F766E" },
  { id: "berry", label: "Berry", fill: "#DB2777", shade: "#AD1A5C" },
  { id: "violet", label: "Violet", fill: "#7C3AED", shade: "#5B21B6" },
] as const;

export const EYE_STYLES = [
  { id: "bright", label: "Bright" },
  { id: "happy", label: "Happy" },
  { id: "wink", label: "Wink" },
  { id: "relaxed", label: "Chill" },
  { id: "wide", label: "Curious" },
  { id: "lashes", label: "Lashes" },
] as const;

export const MOUTH_STYLES = [
  { id: "grin", label: "Big grin" },
  { id: "smile", label: "Warm smile" },
  { id: "laugh", label: "Laugh" },
  { id: "smirk", label: "Smirk" },
  { id: "cat", label: "Cheeky" },
  { id: "calm", label: "Calm" },
] as const;

export const EXTRAS = [
  { id: "none", label: "None" },
  { id: "round", label: "Round glasses" },
  { id: "square", label: "Bold frames" },
  { id: "shades", label: "Shades" },
  { id: "goggles", label: "Lab goggles" },
  { id: "freckles", label: "Freckles" },
] as const;

export const OUTFIT_STYLES = [
  { id: "hoodie", label: "Hoodie" },
  { id: "tee", label: "Crew tee" },
  { id: "sweater", label: "Jumper" },
  { id: "blazer", label: "Blazer" },
  { id: "labcoat", label: "Lab coat" },
  { id: "collar", label: "Polo" },
] as const;

export const OUTFIT_COLOURS = [
  { id: "ocean", label: "Ocean", fill: "#2563EB", shade: "#1B4BB8", accent: "#93C5FD" },
  { id: "teal", label: "Teal", fill: "#0F9688", shade: "#0B6E64", accent: "#99F6E4" },
  { id: "emerald", label: "Bio green", fill: "#16A34A", shade: "#117A38", accent: "#BBF7D0" },
  { id: "violet", label: "Chem violet", fill: "#7C3AED", shade: "#5B21B6", accent: "#DDD6FE" },
  { id: "berry", label: "Rose", fill: "#E11D48", shade: "#B01336", accent: "#FECDD3" },
  { id: "amber", label: "Amber", fill: "#D97706", shade: "#A85904", accent: "#FDE68A" },
  { id: "navy", label: "Navy", fill: "#1E293B", shade: "#0F172A", accent: "#94A3B8" },
  { id: "coral", label: "Coral", fill: "#EA580C", shade: "#B84208", accent: "#FED7AA" },
] as const;

export const BACKDROPS = [
  { id: "sky", label: "Sky", bg: "#DBEAFE", glow: "#EFF6FF", dot: "#93C5FD" },
  { id: "mint", label: "Mint", bg: "#CCFBF1", glow: "#F0FDFA", dot: "#5EEAD4" },
  { id: "sunny", label: "Sunny", bg: "#FEF3C7", glow: "#FFFBEB", dot: "#FCD34D" },
  { id: "lavender", label: "Lavender", bg: "#EDE9FE", glow: "#F5F3FF", dot: "#C4B5FD" },
  { id: "peach", label: "Peach", bg: "#FFEDD5", glow: "#FFF7ED", dot: "#FDBA74" },
  { id: "blush", label: "Blush", bg: "#FFE4E6", glow: "#FFF1F2", dot: "#FDA4AF" },
  { id: "sage", label: "Sage", bg: "#DCFCE7", glow: "#F0FDF4", dot: "#86EFAC" },
  { id: "paper", label: "Paper", bg: "#E2E8F0", glow: "#F8FAFC", dot: "#94A3B8" },
] as const;

export type SkinToneId = (typeof SKIN_TONES)[number]["id"];
export type HairStyleId = (typeof HAIR_STYLES)[number]["id"];
export type HairColourId = (typeof HAIR_COLOURS)[number]["id"];
export type EyeStyleId = (typeof EYE_STYLES)[number]["id"];
export type MouthStyleId = (typeof MOUTH_STYLES)[number]["id"];
export type ExtraId = (typeof EXTRAS)[number]["id"];
export type OutfitStyleId = (typeof OUTFIT_STYLES)[number]["id"];
export type OutfitColourId = (typeof OUTFIT_COLOURS)[number]["id"];
export type BackdropId = (typeof BACKDROPS)[number]["id"];

export interface BitmojiConfig {
  skin: SkinToneId;
  hair: HairStyleId;
  hairColour: HairColourId;
  eyes: EyeStyleId;
  mouth: MouthStyleId;
  extra: ExtraId;
  outfit: OutfitStyleId;
  outfitColour: OutfitColourId;
  backdrop: BackdropId;
}

export const DEFAULT_BITMOJI: BitmojiConfig = {
  skin: "peach",
  hair: "swept",
  hairColour: "espresso",
  eyes: "bright",
  mouth: "grin",
  extra: "none",
  outfit: "hoodie",
  outfitColour: "ocean",
  backdrop: "sky",
};

const INK = "#1D273B";

function byId<T extends { id: string }>(list: readonly T[], id: unknown, fallback: T): T {
  return list.find((item) => item.id === id) ?? fallback;
}

/** Ensures any loaded or partial config maps strictly to valid allowlist IDs. */
export function sanitizeBitmoji(raw: unknown): BitmojiConfig {
  const obj = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  return {
    skin: byId(SKIN_TONES, obj.skin, SKIN_TONES[1]).id,
    hair: byId(HAIR_STYLES, obj.hair, HAIR_STYLES[1]).id,
    hairColour: byId(HAIR_COLOURS, obj.hairColour, HAIR_COLOURS[1]).id,
    eyes: byId(EYE_STYLES, obj.eyes, EYE_STYLES[0]).id,
    mouth: byId(MOUTH_STYLES, obj.mouth, MOUTH_STYLES[0]).id,
    extra: byId(EXTRAS, obj.extra, EXTRAS[0]).id,
    outfit: byId(OUTFIT_STYLES, obj.outfit, OUTFIT_STYLES[0]).id,
    outfitColour: byId(OUTFIT_COLOURS, obj.outfitColour, OUTFIT_COLOURS[0]).id,
    backdrop: byId(BACKDROPS, obj.backdrop, BACKDROPS[0]).id,
  };
}

/** Deterministic friendly starting character for a user who hasn't built one yet. */
export function seedBitmoji(seed: string): BitmojiConfig {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const pick = <T extends { id: string }>(list: readonly T[], shift: number): T["id"] => {
    const idx = ((h >>> shift) ^ (h >>> (shift + 5))) % list.length;
    return list[Math.abs(idx) % list.length].id;
  };
  // Natural hair colours by default on first open; vivid dyes stay one tap away.
  const naturalHair = HAIR_COLOURS.slice(0, 5);
  const starterHair = HAIR_STYLES.filter((s) => s.id !== "bald");
  return {
    skin: pick(SKIN_TONES, 0),
    hair: pick(starterHair, 3),
    hairColour: pick(naturalHair, 7),
    eyes: pick(EYE_STYLES, 11),
    mouth: pick(MOUTH_STYLES, 14),
    extra: (h & 3) === 0 ? pick(EXTRAS, 17) : "none",
    outfit: pick(OUTFIT_STYLES, 20),
    outfitColour: pick(OUTFIT_COLOURS, 23),
    backdrop: pick(BACKDROPS, 26),
  };
}

/** A lively fresh combination for the Shuffle button. */
export function randomBitmoji(rng: () => number = Math.random): BitmojiConfig {
  const pick = <T extends { id: string }>(list: readonly T[]): T["id"] =>
    list[Math.floor(rng() * list.length) % list.length].id;
  return {
    skin: pick(SKIN_TONES),
    hair: pick(HAIR_STYLES),
    hairColour: pick(HAIR_COLOURS),
    eyes: pick(EYE_STYLES),
    mouth: pick(MOUTH_STYLES),
    extra: rng() < 0.5 ? "none" : pick(EXTRAS),
    outfit: pick(OUTFIT_STYLES),
    outfitColour: pick(OUTFIT_COLOURS),
    backdrop: pick(BACKDROPS),
  };
}

const STORAGE_PREFIX = "ae:bitmoji:v1:";

export function loadSavedBitmoji(userId: string | null | undefined): BitmojiConfig | null {
  if (!userId || typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${userId}`);
    if (!raw) return null;
    return sanitizeBitmoji(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function saveLocalBitmoji(userId: string | null | undefined, config: BitmojiConfig): void {
  if (!userId || typeof window === "undefined") return;
  try {
    window.localStorage.setItem(`${STORAGE_PREFIX}${userId}`, JSON.stringify(config));
  } catch {
    // Private browsing or full storage should never block saving the avatar itself.
  }
}

function renderHairBack(style: HairStyleId, fill: string, shade: string): string {
  switch (style) {
    case "long":
      return `
        <path d="M62 112 C56 154, 58 202, 72 224 C86 232, 170 232, 184 224 C198 202, 200 154, 194 112 C188 64, 164 44, 128 44 C92 44, 68 64, 62 112 Z" fill="${shade}" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round"/>
      `;
    case "bob":
      return `
        <path d="M64 112 C62 146, 68 176, 82 188 L174 188 C188 176, 194 146, 192 112 C188 64, 164 46, 128 46 C92 46, 68 64, 64 112 Z" fill="${shade}" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round"/>
      `;
    case "ponytail":
      return `
        <path d="M160 64 C194 52, 214 78, 206 118 C201 142, 190 152, 178 148 C184 124, 178 96, 156 84 Z" fill="${shade}" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round"/>
        <circle cx="164" cy="70" r="9" fill="#FACC15" stroke="${INK}" stroke-width="2.6"/>
      `;
    case "puffs":
      return `
        <circle cx="70" cy="72" r="26" fill="${fill}" stroke="${INK}" stroke-width="3.2"/>
        <circle cx="186" cy="72" r="26" fill="${fill}" stroke="${INK}" stroke-width="3.2"/>
        <circle cx="64" cy="64" r="9" fill="${shade}" opacity="0.35"/>
        <circle cx="192" cy="64" r="9" fill="${shade}" opacity="0.35"/>
      `;
    case "curly":
      return `
        <g fill="${fill}" stroke="${INK}" stroke-width="3.2">
          <circle cx="72" cy="96" r="22"/>
          <circle cx="184" cy="96" r="22"/>
          <circle cx="80" cy="68" r="23"/>
          <circle cx="176" cy="68" r="23"/>
          <circle cx="106" cy="54" r="24"/>
          <circle cx="150" cy="54" r="24"/>
          <circle cx="128" cy="48" r="25"/>
        </g>
      `;
    case "hijab":
      return `
        <path d="M62 118 C62 66, 90 46, 128 46 C166 46, 194 66, 194 118 C196 156, 202 198, 208 232 L48 232 C54 198, 60 156, 62 118 Z" fill="${shade}" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round"/>
      `;
    default:
      return "";
  }
}

function renderHairFront(style: HairStyleId, fill: string, shade: string): string {
  switch (style) {
    case "short":
      return `
        <path d="M74 116 C72 72, 95 48, 128 48 C161 48, 184 72, 182 116 C175 96, 166 84, 154 82 C142 88, 114 88, 102 82 C90 84, 81 96, 74 116 Z" fill="${fill}" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round"/>
        <path d="M104 62 C118 56, 138 56, 152 62" fill="none" stroke="white" stroke-opacity="0.22" stroke-width="4" stroke-linecap="round"/>
      `;
    case "swept":
      return `
        <path d="M74 116 C70 70, 96 46, 130 46 C164 46, 188 70, 182 116 C176 92, 160 80, 146 78 C134 94, 102 96, 86 90 C80 98, 77 106, 74 116 Z" fill="${fill}" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round"/>
        <path d="M98 64 C116 56, 144 58, 160 68" fill="none" stroke="white" stroke-opacity="0.22" stroke-width="4" stroke-linecap="round"/>
      `;
    case "spiky":
      return `
        <path d="M74 114 C72 86, 76 66, 84 54 L98 66 L108 40 L124 58 L142 38 L152 60 L172 48 L174 70 C182 82, 184 96, 182 114 C174 92, 162 82, 148 82 C136 86, 120 86, 108 82 C94 82, 82 92, 74 114 Z" fill="${fill}" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round"/>
      `;
    case "curly":
      return `
        <g fill="${fill}" stroke="${INK}" stroke-width="3">
          <circle cx="90" cy="76" r="15"/>
          <circle cx="114" cy="68" r="16"/>
          <circle cx="142" cy="68" r="16"/>
          <circle cx="166" cy="76" r="15"/>
        </g>
        <path d="M90 76 C106 66, 150 66, 166 76" fill="${fill}"/>
      `;
    case "puffs":
      return `
        <path d="M76 114 C76 74, 96 54, 128 54 C160 54, 180 74, 180 114 C170 90, 150 80, 128 82 C106 80, 86 90, 76 114 Z" fill="${fill}" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round"/>
        <path d="M128 55 L128 82" stroke="${shade}" stroke-width="2.4" stroke-linecap="round"/>
      `;
    case "bob":
      return `
        <path d="M72 118 C72 72, 94 50, 128 50 C162 50, 184 72, 184 118 C174 92, 160 84, 144 84 C132 84, 118 88, 98 88 C86 88, 78 100, 72 118 Z" fill="${fill}" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round"/>
        <path d="M96 66 C114 58, 142 58, 160 66" fill="none" stroke="white" stroke-opacity="0.22" stroke-width="4" stroke-linecap="round"/>
      `;
    case "long":
      return `
        <path d="M72 120 C72 72, 95 48, 128 48 C161 48, 184 72, 184 120 C174 94, 160 82, 144 78 C134 90, 116 94, 96 90 C84 96, 78 106, 72 120 Z" fill="${fill}" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round"/>
        <path d="M98 64 C118 56, 142 56, 158 64" fill="none" stroke="white" stroke-opacity="0.22" stroke-width="4" stroke-linecap="round"/>
      `;
    case "ponytail":
      return `
        <path d="M76 114 C76 72, 96 50, 128 50 C160 50, 180 72, 180 114 C172 90, 156 80, 128 80 C100 80, 84 90, 76 114 Z" fill="${fill}" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round"/>
      `;
    case "buzz":
      return `
        <path d="M78 108 C78 74, 98 58, 128 58 C158 58, 178 74, 178 108 C168 92, 152 84, 128 84 C104 84, 88 92, 78 108 Z" fill="${fill}" stroke="${INK}" stroke-width="2.8" stroke-linejoin="round"/>
      `;
    case "hijab":
      return `
        <path d="M72 116 C72 68, 96 50, 128 50 C160 50, 184 68, 184 116 C184 166, 158 190, 128 190 C98 190, 72 166, 72 116 Z M84 122 C84 156, 102 180, 128 180 C154 180, 172 156, 172 122 C172 92, 154 78, 128 78 C102 78, 84 92, 84 122 Z" fill="${fill}" fill-rule="evenodd" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round"/>
        <path d="M76 168 C94 198, 162 198, 180 168 C186 184, 190 202, 188 214 C162 228, 94 228, 68 214 C66 202, 70 184, 76 168 Z" fill="${fill}" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round"/>
      `;
    case "beanie":
      return `
        <circle cx="128" cy="40" r="12" fill="${shade}" stroke="${INK}" stroke-width="3"/>
        <path d="M74 100 C74 62, 98 44, 128 44 C158 44, 182 62, 182 100 Z" fill="${fill}" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round"/>
        <rect x="68" y="84" width="120" height="22" rx="11" fill="${shade}" stroke="${INK}" stroke-width="3.2"/>
        <path d="M96 86 L96 104 M118 86 L118 104 M140 86 L140 104 M162 86 L162 104" stroke="${INK}" stroke-opacity="0.28" stroke-width="2.4" stroke-linecap="round"/>
      `;
    case "bald":
      return `
        <path d="M104 72 C114 66, 126 65, 136 68" fill="none" stroke="white" stroke-opacity="0.45" stroke-width="4" stroke-linecap="round"/>
      `;
  }
}

function renderEyes(style: EyeStyleId, browColour: string): string {
  const brows = (leftPath: string, rightPath: string) => `
    <path d="${leftPath}" fill="none" stroke="${browColour}" stroke-width="4" stroke-linecap="round"/>
    <path d="${rightPath}" fill="none" stroke="${browColour}" stroke-width="4" stroke-linecap="round"/>
  `;
  switch (style) {
    case "bright":
      return `
        ${brows("M95 107 Q107 101 118 106", "M138 106 Q149 101 161 107")}
        <circle cx="107" cy="124" r="7" fill="${INK}"/>
        <circle cx="149" cy="124" r="7" fill="${INK}"/>
        <circle cx="109.5" cy="121.5" r="2.4" fill="white"/>
        <circle cx="151.5" cy="121.5" r="2.4" fill="white"/>
      `;
    case "happy":
      return `
        ${brows("M95 106 Q107 100 118 106", "M138 106 Q149 100 161 106")}
        <path d="M98 126 Q107 115 116 126" fill="none" stroke="${INK}" stroke-width="4.2" stroke-linecap="round"/>
        <path d="M140 126 Q149 115 158 126" fill="none" stroke="${INK}" stroke-width="4.2" stroke-linecap="round"/>
      `;
    case "wink":
      return `
        ${brows("M95 107 Q107 101 118 106", "M138 104 Q149 99 161 105")}
        <circle cx="107" cy="124" r="7" fill="${INK}"/>
        <circle cx="109.5" cy="121.5" r="2.4" fill="white"/>
        <path d="M140 125 Q149 116 158 125" fill="none" stroke="${INK}" stroke-width="4.2" stroke-linecap="round"/>
      `;
    case "relaxed":
      return `
        ${brows("M94 109 L118 109", "M138 109 L162 109")}
        <path d="M98 123 L116 123" stroke="${INK}" stroke-width="3.6" stroke-linecap="round"/>
        <path d="M140 123 L158 123" stroke="${INK}" stroke-width="3.6" stroke-linecap="round"/>
        <path d="M100 123 A7 6 0 0 0 114 123 Z" fill="${INK}"/>
        <path d="M142 123 A7 6 0 0 0 156 123 Z" fill="${INK}"/>
        <circle cx="109" cy="125" r="1.8" fill="white"/>
        <circle cx="151" cy="125" r="1.8" fill="white"/>
      `;
    case "wide":
      return `
        ${brows("M95 103 Q107 96 118 103", "M138 103 Q149 96 161 103")}
        <circle cx="107" cy="124" r="10.5" fill="white" stroke="${INK}" stroke-width="2.8"/>
        <circle cx="149" cy="124" r="10.5" fill="white" stroke="${INK}" stroke-width="2.8"/>
        <circle cx="107" cy="124" r="5.5" fill="${INK}"/>
        <circle cx="149" cy="124" r="5.5" fill="${INK}"/>
        <circle cx="109.5" cy="121.5" r="2" fill="white"/>
        <circle cx="151.5" cy="121.5" r="2" fill="white"/>
      `;
    case "lashes":
      return `
        ${brows("M95 106 Q107 100 118 106", "M138 106 Q149 100 161 106")}
        <path d="M97 120 L92 116 M159 120 L164 116" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>
        <circle cx="107" cy="124" r="7.2" fill="${INK}"/>
        <circle cx="149" cy="124" r="7.2" fill="${INK}"/>
        <circle cx="109.5" cy="121" r="2.5" fill="white"/>
        <circle cx="151.5" cy="121" r="2.5" fill="white"/>
      `;
  }
}

function renderMouth(style: MouthStyleId): string {
  switch (style) {
    case "grin":
      return `
        <path d="M111 153 Q128 157 145 153 Q144 171 128 171 Q112 171 111 153 Z" fill="white" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
      `;
    case "smile":
      return `
        <path d="M114 156 Q128 168 142 156" fill="none" stroke="${INK}" stroke-width="3.6" stroke-linecap="round"/>
      `;
    case "laugh":
      return `
        <path d="M111 152 Q128 156 145 152 Q144 173 128 173 Q112 173 111 152 Z" fill="#991B1B" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
        <path d="M118 168 Q128 162 138 168 Q133 172 128 172 Q123 172 118 168 Z" fill="#FB7185"/>
        <path d="M114 154 Q128 157 142 154 L141 159 L115 159 Z" fill="white"/>
      `;
    case "smirk":
      return `
        <path d="M117 160 Q131 164 143 153" fill="none" stroke="${INK}" stroke-width="3.6" stroke-linecap="round"/>
      `;
    case "cat":
      return `
        <path d="M114 157 Q121 164 128 157 Q135 164 142 157" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>
      `;
    case "calm":
      return `
        <path d="M119 158 Q128 162 137 158" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/>
      `;
  }
}

function renderExtra(extra: ExtraId): string {
  switch (extra) {
    case "none":
      return "";
    case "round":
      return `
        <g fill="white" fill-opacity="0.16" stroke="${INK}" stroke-width="3.2">
          <circle cx="107" cy="124" r="15"/>
          <circle cx="149" cy="124" r="15"/>
          <path d="M122 124 Q128 121 134 124" fill="none"/>
          <path d="M78 121 L92 123 M164 123 L178 121" fill="none"/>
        </g>
      `;
    case "square":
      return `
        <g fill="white" fill-opacity="0.14" stroke="${INK}" stroke-width="3.6" stroke-linejoin="round">
          <rect x="90" y="112" width="33" height="24" rx="7"/>
          <rect x="133" y="112" width="33" height="24" rx="7"/>
          <path d="M123 122 L133 122 M78 120 L90 120 M166 120 L178 120" fill="none"/>
        </g>
      `;
    case "shades":
      return `
        <g stroke="${INK}" stroke-width="3.4" stroke-linejoin="round">
          <path d="M88 113 H124 V124 C124 134, 115 138, 106 138 C96 138, 88 134, 88 124 Z" fill="#1E293B"/>
          <path d="M132 113 H168 V124 C168 134, 160 138, 150 138 C141 138, 132 134, 132 124 Z" fill="#1E293B"/>
          <path d="M124 119 H132 M78 118 L88 118 M168 118 L178 118" fill="none"/>
          <path d="M95 120 L103 130 M139 120 L147 130" stroke="white" stroke-opacity="0.38" stroke-width="3" stroke-linecap="round"/>
        </g>
      `;
    case "goggles":
      return `
        <g stroke="${INK}" stroke-width="3.2" stroke-linejoin="round">
          <path d="M75 117 L88 117 M168 117 L181 117" stroke="#0EA5E9" stroke-width="6" stroke-linecap="round"/>
          <rect x="86" y="109" width="84" height="30" rx="13" fill="#BAE6FD" fill-opacity="0.52"/>
          <path d="M120 139 Q128 128 136 139" fill="none"/>
          <path d="M96 117 L106 129 M108 116 L113 122 M144 117 L154 129" stroke="white" stroke-opacity="0.72" stroke-width="3" stroke-linecap="round"/>
        </g>
      `;
    case "freckles":
      return `
        <g fill="#A0522D" opacity="0.55">
          <circle cx="94" cy="140" r="1.7"/>
          <circle cx="101" cy="143" r="1.6"/>
          <circle cx="97" cy="147" r="1.5"/>
          <circle cx="162" cy="140" r="1.7"/>
          <circle cx="155" cy="143" r="1.6"/>
          <circle cx="159" cy="147" r="1.5"/>
        </g>
      `;
  }
}

function renderOutfit(style: OutfitStyleId, fill: string, shade: string, accent: string): string {
  const baseBody = `M50 262 C52 214, 78 196, 110 194 L146 194 C178 196, 204 214, 206 262 Z`;
  switch (style) {
    case "hoodie":
      return `
        <path d="${baseBody}" fill="${fill}" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round"/>
        <path d="M94 195 C100 218, 156 218, 162 195 C154 205, 102 205, 94 195 Z" fill="${shade}" stroke="${INK}" stroke-width="2.8" stroke-linejoin="round"/>
        <path d="M114 208 L112 240 M142 208 L144 240" stroke="white" stroke-width="3.2" stroke-linecap="round"/>
        <circle cx="112" cy="242" r="2.5" fill="white"/>
        <circle cx="144" cy="242" r="2.5" fill="white"/>
      `;
    case "tee":
      return `
        <path d="${baseBody}" fill="${fill}" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round"/>
        <path d="M104 194 Q128 214 152 194" fill="none" stroke="${shade}" stroke-width="5" stroke-linecap="round"/>
      `;
    case "sweater":
      return `
        <path d="${baseBody}" fill="${fill}" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round"/>
        <path d="M62 232 H194" stroke="${accent}" stroke-width="11"/>
        <path d="M62 226.5 H194 M62 237.5 H194" stroke="${INK}" stroke-width="2.2"/>
        <path d="M102 194 Q128 212 154 194" fill="none" stroke="${shade}" stroke-width="6" stroke-linecap="round"/>
      `;
    case "blazer":
      return `
        <path d="${baseBody}" fill="${fill}" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round"/>
        <path d="M108 194 L128 242 L148 194 Z" fill="white" stroke="${INK}" stroke-width="2.8" stroke-linejoin="round"/>
        <path d="M123 200 L133 200 L136 246 L128 256 L120 246 Z" fill="${accent}" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
        <path d="M98 196 L112 234 L106 238 L92 204 Z M158 196 L144 234 L150 238 L164 204 Z" fill="${shade}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
      `;
    case "labcoat":
      return `
        <path d="${baseBody}" fill="#FFFFFF" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round"/>
        <path d="M108 194 L128 238 L148 194 Z" fill="${fill}" stroke="${INK}" stroke-width="2.8" stroke-linejoin="round"/>
        <path d="M96 196 L114 236 L104 240 L88 206 Z M160 196 L142 236 L152 240 L168 206 Z" fill="#F1F5F9" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
        <rect x="150" y="226" width="24" height="22" rx="4" fill="#F8FAFC" stroke="${INK}" stroke-width="2.4"/>
        <path d="M158 217 L158 228" stroke="${fill}" stroke-width="3.4" stroke-linecap="round"/>
        <path d="M166 219 L166 228" stroke="#FACC15" stroke-width="3.4" stroke-linecap="round"/>
      `;
    case "collar":
      return `
        <path d="${baseBody}" fill="${fill}" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round"/>
        <path d="M106 194 L118 214 L128 203 L138 214 L150 194 Z" fill="${accent}" stroke="${INK}" stroke-width="2.8" stroke-linejoin="round"/>
        <path d="M128 204 L128 230" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/>
        <circle cx="128" cy="216" r="2.2" fill="${INK}"/>
        <circle cx="128" cy="225" r="2.2" fill="${INK}"/>
      `;
  }
}

/**
 * Renders the avatar as a self-contained 256×256 SVG string.
 * Safe to place in a data URI `<img>` or draw onto a canvas for JPEG upload.
 */
export function renderBitmojiSvg(rawConfig: BitmojiConfig): string {
  const c = sanitizeBitmoji(rawConfig);
  const skin = byId(SKIN_TONES, c.skin, SKIN_TONES[1]);
  const hairCol = byId(HAIR_COLOURS, c.hairColour, HAIR_COLOURS[1]);
  const outfitCol = byId(OUTFIT_COLOURS, c.outfitColour, OUTFIT_COLOURS[0]);
  const bg = byId(BACKDROPS, c.backdrop, BACKDROPS[0]);

  const showEars = c.hair !== "hijab";
  // Eyebrows stay readable even when a user picks silver or vivid headwear.
  const browColour =
    c.hair === "beanie" || c.hair === "hijab" || c.hair === "bald" ? INK : hairCol.shade;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256" role="img" aria-label="Custom avatar">
  <defs>
    <radialGradient id="ae-bm-bg" cx="50%" cy="38%" r="65%">
      <stop offset="0%" stop-color="${bg.glow}"/>
      <stop offset="100%" stop-color="${bg.bg}"/>
    </radialGradient>
  </defs>
  <rect width="256" height="256" fill="url(#ae-bm-bg)"/>
  <g fill="${bg.dot}" opacity="0.55">
    <circle cx="42" cy="54" r="6"/>
    <circle cx="212" cy="64" r="5"/>
    <circle cx="36" cy="176" r="4"/>
    <circle cx="222" cy="168" r="6"/>
    <path d="M204 38 L207 45 L214 48 L207 51 L204 58 L201 51 L194 48 L201 45 Z"/>
  </g>
  ${renderHairBack(c.hair, hairCol.fill, hairCol.shade)}
  ${renderOutfit(c.outfit, outfitCol.fill, outfitCol.shade, outfitCol.accent)}
  <path d="M111 168 V200 C111 210, 145 210, 145 200 V168 Z" fill="${skin.fill}" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round"/>
  <path d="M112 178 C120 190, 136 190, 144 178 L144 188 C136 196, 120 196, 112 188 Z" fill="${skin.shadow}" opacity="0.65"/>
  ${
    showEars
      ? `<g fill="${skin.fill}" stroke="${INK}" stroke-width="3.2">
          <ellipse cx="77" cy="132" rx="10" ry="13"/>
          <ellipse cx="179" cy="132" rx="10" ry="13"/>
        </g>
        <path d="M75 127 C72 131, 74 136, 77 137 M181 127 C184 131, 182 136, 179 137" fill="none" stroke="${skin.shadow}" stroke-width="2.4" stroke-linecap="round"/>`
      : ""
  }
  <path d="M78 122 C78 76, 98 62, 128 62 C158 62, 178 76, 178 122 C178 162, 156 186, 128 186 C100 186, 78 162, 78 122 Z" fill="${skin.fill}" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round"/>
  <ellipse cx="95" cy="144" rx="10" ry="5.5" fill="${skin.blush}" opacity="0.4"/>
  <ellipse cx="161" cy="144" rx="10" ry="5.5" fill="${skin.blush}" opacity="0.4"/>
  <path d="M126 134 C124 140, 125 144, 130 144" fill="none" stroke="${skin.shadow}" stroke-width="2.8" stroke-linecap="round"/>
  ${renderEyes(c.eyes, browColour)}
  ${renderMouth(c.mouth)}
  ${renderHairFront(c.hair, hairCol.fill, hairCol.shade)}
  ${renderExtra(c.extra)}
</svg>`;
}

/** Encodes the Bitmoji SVG for crisp, CSP-safe live preview in an `<img>`. */
export function bitmojiDataUrl(config: BitmojiConfig): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(renderBitmojiSvg(config))}`;
}
