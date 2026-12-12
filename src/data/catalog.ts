export interface CatalogTrinket {
  kind: string; // emoji
  label: string;
}

export interface CatalogCategory {
  id: string;
  name: string;
  icon: string;
  items: CatalogTrinket[];
}

/** special category id whose contents are the user's own photo trinkets */
export const MADE_BY_YOU = "made";

// Letters & numbers are plain characters (rendered in a marker font, not emoji).
const LETTER_TRINKETS: CatalogTrinket[] = Array.from({ length: 26 }, (_, i) => ({
  kind: String.fromCharCode(65 + i),
  label: `Letter ${String.fromCharCode(65 + i)}`,
}));
const NUMBER_TRINKETS: CatalogTrinket[] = Array.from({ length: 10 }, (_, i) => ({
  kind: String(i),
  label: `Number ${i}`,
}));
export const ALPHANUMERICS: CatalogTrinket[] = [...LETTER_TRINKETS, ...NUMBER_TRINKETS];
/** single A–Z / 0–9 characters rendered as marker glyphs, not emoji */
export const isAlnum = (kind: string) => /^[A-Za-z0-9]$/.test(kind);

/** toy building bricks — drawn as SVG (see LegoPiece.tsx), not emoji */
export type LegoShape = "brick" | "plate" | "tile" | "round" | "head" | "figure";
export interface LegoPieceDef {
  kind: string;
  label: string;
  shape: LegoShape;
  /** studs across the front */
  w: number;
  /** studs deep */
  d: number;
  color: string;
  /** torso color for figures */
  accent?: string;
}
const LC = {
  red: "#d01712",
  blue: "#0a5bc2",
  yellow: "#f6c400",
  green: "#2f9e44",
  white: "#f4f4f0",
  black: "#2a2a2e",
  orange: "#f2770c",
  pink: "#f59bc7",
  lavender: "#b49ae0",
  teal: "#1fa6a0",
  lime: "#a5c93a",
  tan: "#dcc596",
};
const lego = (shape: LegoShape, w: number, d: number, color: keyof typeof LC, label: string, accent?: keyof typeof LC): LegoPieceDef => ({
  kind: `lego-${shape}-${w}x${d}-${color}${accent ? "-" + accent : ""}`,
  label,
  shape,
  w,
  d,
  color: LC[color],
  accent: accent ? LC[accent] : undefined,
});
export const LEGO: LegoPieceDef[] = [
  lego("brick", 2, 2, "red", "Red 2×2 brick"),
  lego("brick", 4, 2, "red", "Red 2×4 brick"),
  lego("brick", 4, 2, "blue", "Blue 2×4 brick"),
  lego("brick", 4, 2, "yellow", "Yellow 2×4 brick"),
  lego("brick", 4, 2, "green", "Green 2×4 brick"),
  lego("brick", 2, 2, "blue", "Blue 2×2 brick"),
  lego("brick", 2, 2, "yellow", "Yellow 2×2 brick"),
  lego("brick", 2, 2, "white", "White 2×2 brick"),
  lego("brick", 2, 1, "orange", "Orange 1×2 brick"),
  lego("brick", 1, 1, "pink", "Pink 1×1 brick"),
  lego("brick", 6, 1, "lavender", "Lavender 1×6 brick"),
  lego("brick", 3, 2, "teal", "Teal 2×3 brick"),
  lego("brick", 4, 2, "black", "Black 2×4 brick"),
  lego("plate", 4, 2, "lime", "Lime 2×4 plate"),
  lego("plate", 2, 2, "pink", "Pink 2×2 plate"),
  lego("plate", 6, 2, "tan", "Tan 2×6 plate"),
  lego("tile", 2, 2, "lavender", "Lavender 2×2 tile"),
  lego("tile", 4, 1, "white", "White 1×4 tile"),
  lego("round", 1, 1, "yellow", "Yellow round stud"),
  lego("round", 1, 1, "red", "Red round stud"),
  lego("round", 2, 2, "teal", "Teal 2×2 round brick"),
  lego("head", 1, 1, "tan", "Block buddy head"),
  lego("figure", 1, 1, "tan", "Block buddy (red)", "red"),
  lego("figure", 1, 1, "tan", "Block buddy (blue)", "blue"),
  lego("figure", 1, 1, "tan", "Block buddy (green)", "green"),
];
export const LEGO_MAP: Record<string, LegoPieceDef> = Object.fromEntries(LEGO.map((l) => [l.kind, l]));
export const isLego = (kind: string) => kind.startsWith("lego-");

export const CATALOG: CatalogCategory[] = [
  {
    id: "nature",
    name: "Nature",
    icon: "🍂",
    items: [
      { kind: "🥀", label: "Dried rose" },
      { kind: "🌹", label: "Rose" },
      { kind: "🍀", label: "Four-leaf clover" },
      { kind: "🍁", label: "Maple leaf" },
      { kind: "🍂", label: "Autumn leaves" },
      { kind: "🌿", label: "Fern" },
      { kind: "🌾", label: "Wheat" },
      { kind: "🌰", label: "Acorn" },
      { kind: "🍄", label: "Mushroom" },
      { kind: "🐚", label: "Seashell" },
      { kind: "🪸", label: "Coral" },
      { kind: "🪨", label: "Worry stone" },
      { kind: "💎", label: "Tumbled quartz" },
      { kind: "🔮", label: "Geode" },
      { kind: "🪶", label: "Feather" },
      { kind: "🐌", label: "Ceramic snail" },
      { kind: "🦋", label: "Glass butterfly" },
      { kind: "🐸", label: "Tiny frog" },
      { kind: "🐞", label: "Ladybug" },
      { kind: "🪲", label: "Beetle" },
      { kind: "🪴", label: "Little potted plant" },
      { kind: "🌵", label: "Cactus" },
      { kind: "🎍", label: "Bonsai" },
    ],
  },
  {
    id: "scraps",
    name: "Scraps",
    icon: "✂️",
    items: [
      { kind: "🏷️", label: "Vintage label" },
      { kind: "🎟️", label: "Ticket stub" },
      { kind: "🎫", label: "Admission ticket" },
      { kind: "🪙", label: "Coin" },
      { kind: "🎰", label: "Arcade token" },
      { kind: "📜", label: "Scroll" },
      { kind: "🗞️", label: "Newspaper" },
      { kind: "📎", label: "Paperclip" },
      { kind: "📌", label: "Pin" },
      { kind: "🎴", label: "Playing card" },
      { kind: "🧧", label: "Red envelope" },
      { kind: "🪶", label: "Dyed feather" },
      { kind: "🔑", label: "Keychain" },
      { kind: "🔘", label: "Button" },
    ],
  },
  {
    id: "whimsy",
    name: "Whimsy",
    icon: "✨",
    items: [
      { kind: "🎲", label: "Dice" },
      { kind: "🎱", label: "Marble" },
      { kind: "🪀", label: "Yo-yo" },
      { kind: "🪁", label: "Kite" },
      { kind: "🦕", label: "Toy dino" },
      { kind: "🦖", label: "T-rex" },
      { kind: "🐘", label: "Plastic elephant" },
      { kind: "🦁", label: "Plastic lion" },
      { kind: "🦒", label: "Plastic giraffe" },
      { kind: "🪖", label: "Army man" },
      { kind: "🧿", label: "Charm" },
      { kind: "🎮", label: "Game Boy" },
      { kind: "🕹️", label: "Joystick" },
      { kind: "📼", label: "Cassette tape" },
      { kind: "☎️", label: "Rotary phone" },
      { kind: "📻", label: "Retro radio" },
      { kind: "🔮", label: "Snow globe" },
      { kind: "🌟", label: "Glowing star" },
      { kind: "🏮", label: "Paper lantern" },
      { kind: "✨", label: "Fairy lights" },
      { kind: "🫧", label: "Bubbles" },
      { kind: "🌈", label: "Rainbow" },
      { kind: "☁️", label: "Cloud" },
      { kind: "💰", label: "Coin pouch" },
      { kind: "🧶", label: "Ball of yarn" },
      { kind: "🫙", label: "Mason jar" },
    ],
  },
  {
    id: "stationery",
    name: "Stationery",
    icon: "✏️",
    items: [
      { kind: "✏️", label: "Pencil" },
      { kind: "🖊️", label: "Pen" },
      { kind: "🖋️", label: "Fountain pen" },
      { kind: "🖍️", label: "Crayon" },
      { kind: "🖌️", label: "Paintbrush" },
      { kind: "📎", label: "Paperclip" },
      { kind: "🖇️", label: "Linked clips" },
      { kind: "📌", label: "Push pin" },
      { kind: "✂️", label: "Scissors" },
      { kind: "📏", label: "Ruler" },
      { kind: "📐", label: "Set square" },
      { kind: "🔖", label: "Bookmark" },
      { kind: "📓", label: "Notebook" },
      { kind: "📔", label: "Journal" },
      { kind: "📒", label: "Ledger" },
      { kind: "🗒️", label: "Notepad" },
      { kind: "📝", label: "Memo" },
      { kind: "📅", label: "Calendar" },
      { kind: "📘", label: "Blue book" },
      { kind: "📕", label: "Red book" },
      { kind: "📗", label: "Green book" },
      { kind: "✉️", label: "Folded letter" },
      { kind: "🖼️", label: "Framed photo" },
      // decorative washi tapes (rendered as patterned tape strips)
      { kind: "washi-pink", label: "Pink stripe washi" },
      { kind: "washi-mint", label: "Mint dot washi" },
      { kind: "washi-sky", label: "Sky stripe washi" },
      { kind: "washi-sun", label: "Sunny washi" },
      { kind: "washi-lilac", label: "Lilac dot washi" },
      { kind: "washi-kraft", label: "Kraft washi" },
    ],
  },
  {
    id: "souvenirs",
    name: "Souvenirs",
    icon: "🧳",
    items: [
      { kind: "🎄", label: "Ornament tree" },
      { kind: "🔔", label: "Holiday bell" },
      { kind: "🎁", label: "Gift" },
      { kind: "🎈", label: "Balloon" },
      { kind: "🗼", label: "Mini Eiffel Tower" },
      { kind: "🗽", label: "Statue souvenir" },
      { kind: "🚩", label: "Flag pin" },
      { kind: "🎃", label: "Pumpkin" },
      { kind: "🏅", label: "Medal" },
      { kind: "🎀", label: "Bow" },
      { kind: "📸", label: "Photo" },
      { kind: "🏆", label: "Tiny trophy" },
      { kind: "📇", label: "Postcard" },
    ],
  },
  {
    id: "lego",
    name: "Lego",
    icon: "🧱",
    items: LEGO.map(({ kind, label }) => ({ kind, label })),
  },
  {
    id: "alphanumerics",
    name: "ABC · 123",
    icon: "🔤",
    items: ALPHANUMERICS,
  },
  {
    id: MADE_BY_YOU,
    name: "Made by you",
    icon: "📸",
    items: [],
  },
];

/** decorative washi-tape styles (rendered as patterned tape strips, not emoji) */
export interface WashiStyle {
  kind: string;
  bg: string;
}
export const WASHI: WashiStyle[] = [
  { kind: "washi-pink", bg: "repeating-linear-gradient(45deg, #ff9db0 0 6px, #ffd0da 6px 12px)" },
  { kind: "washi-mint", bg: "radial-gradient(circle at center, rgba(255,255,255,0.65) 1.6px, transparent 2.1px) 0 0/9px 9px, #9fdcc2" },
  { kind: "washi-sky", bg: "repeating-linear-gradient(90deg, #bcd8ff 0 7px, #e3eeff 7px 14px)" },
  { kind: "washi-sun", bg: "repeating-linear-gradient(0deg, #ffd451 0 6px, #ffe89a 6px 12px)" },
  { kind: "washi-lilac", bg: "radial-gradient(circle at center, rgba(255,255,255,0.6) 1.6px, transparent 2.1px) 0 0/8px 8px, #c9b6ef" },
  { kind: "washi-kraft", bg: "repeating-linear-gradient(45deg, #d3ad78 0 6px, #e6cfa6 6px 12px)" },
];
export const WASHI_MAP: Record<string, WashiStyle> = Object.fromEntries(
  WASHI.map((w) => [w.kind, w])
);
export const isWashi = (kind: string) => kind.startsWith("washi-");

/** flattened built-in trinkets for the daily pick (emoji only; excludes Made-by-you, washi & lego) */
export const ALL_TRINKETS: CatalogTrinket[] = CATALOG.filter(
  (c) => c.id !== MADE_BY_YOU
)
  .flatMap((c) => c.items)
  .filter((t) => !isWashi(t.kind) && !isLego(t.kind));

/** a stable "trinket of the day" that rotates once per calendar day */
export function trinketOfTheDay(): CatalogTrinket {
  const day = Math.floor(Date.parse(new Date().toDateString()) / 86_400_000);
  return ALL_TRINKETS[day % ALL_TRINKETS.length];
}

export interface Attachment {
  kind: string;
  label: string;
  width: number;
  /** provides a surface trinkets can rest on & ride with */
  holds: boolean;
  /** width can be adjusted in the inspector */
  sizable: boolean;
  /** what to call the width slider */
  sizeLabel?: "Length" | "Width";
}

export const ATTACHMENTS: Attachment[] = [
  { kind: "shelf-sm", label: "Small shelf", width: 140, holds: true, sizable: true, sizeLabel: "Length" },
  { kind: "shelf-md", label: "Medium shelf", width: 220, holds: true, sizable: true, sizeLabel: "Length" },
  { kind: "shelf-lg", label: "Long shelf", width: 320, holds: true, sizable: true, sizeLabel: "Length" },
  { kind: "rail", label: "Rail", width: 240, holds: true, sizable: true, sizeLabel: "Length" },
  { kind: "basket", label: "Basket", width: 120, holds: true, sizable: true, sizeLabel: "Width" },
  { kind: "pin", label: "Push pin", width: 28, holds: false, sizable: false },
  { kind: "clip", label: "Clip", width: 30, holds: false, sizable: false },
];

export const ATTACHMENT_MAP: Record<string, Attachment> = Object.fromEntries(
  ATTACHMENTS.map((a) => [a.kind, a])
);

/** back-compat alias */
export const SHELVES = ATTACHMENTS.filter((a) => a.kind.startsWith("shelf-"));

export interface NoteStyle {
  kind: string;
  label: string;
  bg: string;
  ink: string;
  tape?: boolean;
  lined?: boolean;
}

export const NOTES: NoteStyle[] = [
  { kind: "note-yellow", label: "Yellow sticky", bg: "#ffe486", ink: "#5b4a1a" },
  { kind: "note-pink", label: "Pink sticky", bg: "#ffc6d3", ink: "#7a2f45", tape: true },
  { kind: "note-mint", label: "Mint sticky", bg: "#b9ecc8", ink: "#255a3a" },
  { kind: "note-blue", label: "Blue sticky", bg: "#bcd8ff", ink: "#274a75" },
  { kind: "note-paper", label: "Lined paper", bg: "#fffdf6", ink: "#3a3630", lined: true, tape: true },
  { kind: "note-kraft", label: "Kraft card", bg: "#e4c39a", ink: "#5a4326" },
];

// Sky "moods" — the board is a dreamy cloudscape; board2 = upper sky, board = lower sky.
export const BOARD_COLORS: { name: string; board: string; board2: string; hole: string }[] = [
  { name: "Paper", board: "#ffffff", board2: "#ffffff", hole: "rgba(70,70,85,0.15)" },
  { name: "Daydream", board: "#8fbef0", board2: "#c3d0f7", hole: "rgba(90,120,180,0.20)" },
  { name: "Cloud", board: "#e9f1fb", board2: "#f7fbff", hole: "rgba(120,150,205,0.22)" },
  { name: "Blush Dawn", board: "#f5b6c4", board2: "#fcd9de", hole: "rgba(190,110,130,0.22)" },
  { name: "Lilac Dusk", board: "#b9a6e6", board2: "#dacdf5", hole: "rgba(110,85,175,0.22)" },
  { name: "Mint Meadow", board: "#9fe0c4", board2: "#c9f0de", hole: "rgba(60,150,120,0.22)" },
  { name: "Peach Sunset", board: "#fbb68f", board2: "#fdd9be", hole: "rgba(210,130,80,0.22)" },
  { name: "Nightfall", board: "#5566a0", board2: "#8391c4", hole: "rgba(30,40,80,0.3)" },
];
