import { useSyncExternalStore } from "react";

/**
 * Icons from 2020 on, each with an older one after it. A device last updated before then (Windows
 * 10, an older phone) has no picture for the newer one and would draw an empty box.
 */
const OLDER = new Map(
  (
    "🫧🎈 🪨⛰️ 🟰⚖️ 🫁💨 🪞↔️ 🪢🧵 🪜📶 🫀❤️ 🫙🏺 🫗💧 🪵🌳 🫘🥜 🪶🍃 🪙💰 🪟🔲 🪝🎣 🛟⭕ 🫠💧 🛞🚲 🪱🐛 " +
    "🩻☢️ 🫕🍲 🛗↕️ 🪴🌱 🪤🐭 🩷🌸 🪷🌸 🪡🧵 🪰🦟 🪣🧺 🛝📉 🫥👻 🪄✨ 🫴🤲 🪚🛠️ 🫒🌻 🪲🐞 🪫🔌 🪸🐚 🫚🥕 " +
    "🫄🤰 🪃📐 🫖☕ 🫱✋ 🪪🆔 🪩✨ 🪥🖌️ 🫂🤗 🪮🐟 🪆🗂️ 🫸✋ 🪖⛑️ 🫛🌱 🪼🐙 🩶⚙️ 🩵💙 🪈🚰 🫓⛰️ 🫨😵 🪗🔊"
  )
    .split(" ")
    .map(([icon, ...older]) => [icon, older.join("")] as const),
);

const drawn = new Map<string, boolean>();

/** Whether this device has a picture for an icon: the empty box takes the colour of the text. */
function canDraw(icon: string) {
  if (!drawn.has(icon)) {
    const [red, blue] = ["red", "blue"].map((colour) => {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 24;
      const pen = canvas.getContext("2d");
      if (pen) {
        pen.font = "16px sans-serif";
        pen.fillStyle = colour;
        pen.fillText(icon, 0, 18);
      }
      return canvas.toDataURL();
    });
    drawn.set(icon, red === blue);
  }
  return drawn.get(icon)!;
}

const never = () => () => {};

/** A note's icon, or an older one where this device can't draw it. */
export function NoteIcon({ icon }: { icon: string }) {
  const older = OLDER.get(icon);
  const asWritten = useSyncExternalStore(
    never,
    () => !older || canDraw(icon),
    () => true,
  );
  return <>{asWritten ? icon : older}</>;
}
