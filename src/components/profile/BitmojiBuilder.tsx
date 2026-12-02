import { useMemo, useState } from "react";
import { Check, Loader2, Shuffle, Trash2 } from "lucide-react";
import { SegmentedToggle } from "@/components/Shared";
import {
  BACKDROPS,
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
  type BitmojiConfig,
} from "@/lib/profile/bitmoji";
import { cn } from "@/lib/utils";

type TabKey = "face" | "hair" | "extras" | "outfit";

const TABS: { value: TabKey; label: string }[] = [
  { value: "face", label: "Face" },
  { value: "hair", label: "Hair" },
  { value: "extras", label: "Extras" },
  { value: "outfit", label: "Outfit" },
];

function PickerHeading({ children }: { children: string }) {
  return <p className="font-display mb-2.5 text-sm font-bold">{children}</p>;
}

function SwatchRow({
  label,
  items,
  selected,
  onPick,
}: {
  label: string;
  items: readonly { id: string; label: string; swatch: string }[];
  selected: string;
  onPick: (id: string) => void;
}) {
  return (
    <div>
      <PickerHeading>{label}</PickerHeading>
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={label}>
        {items.map((item) => {
          const active = item.id === selected;
          return (
            <button
              key={item.id}
              type="button"
              role="radio"
              aria-checked={active}
              aria-label={item.label}
              title={item.label}
              onClick={() => onPick(item.id)}
              className={cn(
                "bitmoji-swatch relative grid size-11 shrink-0 cursor-pointer place-items-center rounded-full sm:pointer-fine:size-9",
                active && "bitmoji-swatch-active",
              )}
              style={{ backgroundColor: item.swatch }}
            >
              {active && (
                <span
                  aria-hidden
                  className="grid size-5 place-items-center rounded-full bg-card/90 text-foreground shadow-xs"
                >
                  <Check className="size-3" strokeWidth={3} />
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function VariantGrid<K extends keyof BitmojiConfig>({
  label,
  items,
  field,
  baseConfig,
  onPick,
  columns = "grid-cols-3 sm:grid-cols-4",
}: {
  label: string;
  items: readonly { id: BitmojiConfig[K]; label: string }[];
  field: K;
  baseConfig: BitmojiConfig;
  onPick: (id: BitmojiConfig[K]) => void;
  columns?: string;
}) {
  const selected = baseConfig[field];
  const previews = useMemo(
    () =>
      items.map((item) => ({
        ...item,
        src: bitmojiDataUrl({ ...baseConfig, [field]: item.id }),
      })),
    [items, baseConfig, field],
  );

  return (
    <div>
      <PickerHeading>{label}</PickerHeading>
      <div className={cn("grid gap-2", columns)} role="radiogroup" aria-label={label}>
        {previews.map((item) => {
          const active = item.id === selected;
          return (
            <button
              key={item.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onPick(item.id)}
              className={cn(
                "bitmoji-option flex min-h-11 cursor-pointer flex-col items-center gap-1.5 rounded-xl p-2 text-center transition",
                active ? "surface-loud bitmoji-option-active" : "surface-soft",
              )}
            >
              <img
                src={item.src}
                alt=""
                width={52}
                height={52}
                className="size-12 rounded-full border border-border/80 object-cover"
              />
              <span className="font-display text-xs leading-tight font-bold">{item.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Interactive Bitmoji builder embedded inside the Profile identity pass.
 *
 * Updates the parent's `value` live so the avatar disc in the pass header
 * reflects every tap straight away; Save rasterises the SVG to a 512px JPEG
 * and writes it to the existing private `avatars` bucket.
 */
export function BitmojiBuilder({
  value,
  onChange,
  onSave,
  onCancel,
  onRemove,
  hasSavedAvatar,
  busy,
}: {
  value: BitmojiConfig;
  onChange: (next: BitmojiConfig) => void;
  onSave: () => void;
  onCancel: () => void;
  onRemove?: () => void;
  hasSavedAvatar: boolean;
  busy: "save" | "remove" | null;
}) {
  const [tab, setTab] = useState<TabKey>("face");
  const liveSrc = useMemo(() => bitmojiDataUrl(value), [value]);

  const setField = <K extends keyof BitmojiConfig>(key: K, next: BitmojiConfig[K]) => {
    onChange({ ...value, [key]: next });
  };

  const skinSwatches = useMemo(
    () => SKIN_TONES.map((s) => ({ id: s.id, label: s.label, swatch: s.fill })),
    [],
  );
  const hairSwatches = useMemo(
    () => HAIR_COLOURS.map((c) => ({ id: c.id, label: c.label, swatch: c.fill })),
    [],
  );
  const outfitSwatches = useMemo(
    () => OUTFIT_COLOURS.map((c) => ({ id: c.id, label: c.label, swatch: c.fill })),
    [],
  );
  const backdropSwatches = useMemo(
    () => BACKDROPS.map((b) => ({ id: b.id, label: b.label, swatch: b.bg })),
    [],
  );

  return (
    <div className="point-panel space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-extrabold">Build your avatar</h3>
          <p className="text-muted-foreground text-xs">
            Customise your character — it shows across your account menu.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onChange(randomBitmoji())}
          disabled={busy !== null}
          className="btn-soft inline-flex min-h-11 items-center gap-2 rounded-xl px-3.5 py-2 text-xs sm:pointer-fine:min-h-0"
        >
          <Shuffle className="size-3.5" aria-hidden />
          Shuffle
        </button>
      </div>

      <div className="grid gap-5 sm:grid-cols-[10rem_minmax(0,1fr)] sm:items-start">
        {/* Live character stage */}
        <div className="surface-soft flex flex-col items-center gap-3 p-4">
          <div className="bitmoji-stage size-28 overflow-hidden rounded-full sm:size-32">
            <img
              src={liveSrc}
              alt="Preview of your custom avatar"
              width={128}
              height={128}
              className="size-full object-cover"
            />
          </div>
          <span className="text-muted-foreground text-center text-xs font-semibold">
            Live preview
          </span>
        </div>

        {/* Trait categories + pickers */}
        <div className="min-w-0 space-y-4">
          <SegmentedToggle
            layoutId="profile-bitmoji-tab"
            label="Avatar traits"
            value={tab}
            onChange={(next) => setTab(next as TabKey)}
            items={TABS}
          />

          <div className="space-y-4 pt-1">
            {tab === "face" && (
              <>
                <SwatchRow
                  label="Skin tone"
                  items={skinSwatches}
                  selected={value.skin}
                  onPick={(id) => setField("skin", id as BitmojiConfig["skin"])}
                />
                <VariantGrid
                  label="Eyes"
                  items={EYE_STYLES}
                  field="eyes"
                  baseConfig={value}
                  onPick={(id) => setField("eyes", id)}
                  columns="grid-cols-3"
                />
                <VariantGrid
                  label="Expression"
                  items={MOUTH_STYLES}
                  field="mouth"
                  baseConfig={value}
                  onPick={(id) => setField("mouth", id)}
                  columns="grid-cols-3"
                />
              </>
            )}

            {tab === "hair" && (
              <>
                <SwatchRow
                  label="Hair & headwear colour"
                  items={hairSwatches}
                  selected={value.hairColour}
                  onPick={(id) => setField("hairColour", id as BitmojiConfig["hairColour"])}
                />
                <VariantGrid
                  label="Hair & headwear"
                  items={HAIR_STYLES}
                  field="hair"
                  baseConfig={value}
                  onPick={(id) => setField("hair", id)}
                />
              </>
            )}

            {tab === "extras" && (
              <>
                <VariantGrid
                  label="Glasses & extras"
                  items={EXTRAS}
                  field="extra"
                  baseConfig={value}
                  onPick={(id) => setField("extra", id)}
                  columns="grid-cols-3"
                />
                <SwatchRow
                  label="Backdrop"
                  items={backdropSwatches}
                  selected={value.backdrop}
                  onPick={(id) => setField("backdrop", id as BitmojiConfig["backdrop"])}
                />
              </>
            )}

            {tab === "outfit" && (
              <>
                <SwatchRow
                  label="Outfit colour"
                  items={outfitSwatches}
                  selected={value.outfitColour}
                  onPick={(id) => setField("outfitColour", id as BitmojiConfig["outfitColour"])}
                />
                <VariantGrid
                  label="Outfit"
                  items={OUTFIT_STYLES}
                  field="outfit"
                  baseConfig={value}
                  onPick={(id) => setField("outfit", id)}
                  columns="grid-cols-3"
                />
              </>
            )}
          </div>
        </div>
      </div>

      {/* Footer actions */}
      <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
        <button
          type="button"
          onClick={onSave}
          disabled={busy !== null}
          className="btn-solid inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm sm:pointer-fine:min-h-0"
        >
          {busy === "save" && <Loader2 className="size-4 animate-spin" aria-hidden />}
          {busy === "save" ? "Saving…" : "Save avatar"}
        </button>
        <button
          type="button"
          onClick={onCancel}
          disabled={busy !== null}
          className="btn-ghost min-h-11 rounded-xl px-4 py-2 text-sm sm:pointer-fine:min-h-0"
        >
          Cancel
        </button>
        {hasSavedAvatar && onRemove && (
          <button
            type="button"
            onClick={onRemove}
            disabled={busy !== null}
            className="btn-ghost tint-rose inline-flex min-h-11 items-center gap-1.5 rounded-xl px-3 py-2 text-xs text-[color:var(--tint)] sm:ml-auto sm:pointer-fine:min-h-0"
          >
            {busy === "remove" ? (
              <Loader2 className="size-3.5 animate-spin" aria-hidden />
            ) : (
              <Trash2 className="size-3.5" aria-hidden />
            )}
            Use initials instead
          </button>
        )}
      </div>
    </div>
  );
}
