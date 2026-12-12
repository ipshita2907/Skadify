export type ItemType = "trinket" | "shelf" | "note" | "book" | "vinyl" | "polaroid";
export type BookOrientation = "cover" | "spine" | "angled";

/** default shadow strength for trinkets & polaroids when `shadow` is unset */
export const DEFAULT_SHADOW = 0.5;

export interface BoardItem {
  id: string;
  type: ItemType;
  /** emoji glyph for built-in trinkets, or "custom" for photo trinkets, or shelf-style key for shelves */
  kind: string;
  /** data URL for photo trinkets and book covers */
  src?: string;
  label?: string;
  /** text content for notes, or the book title */
  text?: string;
  /** polaroid: the caption is stored in `text`; the format (mini | square | wide) in `kind` */
  /** book / vinyl: external link (URL — a music service for vinyl) */
  link?: string;
  /** book: how it sits on the board */
  orientation?: BookOrientation;
  /** book: cover color when there's no cover image; vinyl: sleeve color */
  bookColor?: string;
  /** vinyl: the record disc color (colored vinyl) */
  vinylColor?: string;
  /** position in board pixels (top-left). If parentId set, relative to parent shelf surface. */
  x: number;
  y: number;
  scale: number;
  rotation: number;
  z: number;
  /** width for shelves (px) */
  width?: number;
  /** shadow strength multiplier for trinkets (1 = full); undefined = DEFAULT_SHADOW */
  shadow?: number;
  /** shelf this trinket rests on */
  parentId?: string;
  /** items sharing a groupId select and move together */
  groupId?: string;
}

export interface BoardState {
  title: string;
  author: string;
  /** preset mood name OR a custom hex like "#aabbcc" */
  boardColor: string;
  /** optional background image (data URL); takes precedence over boardColor */
  boardImage?: string | null;
  items: BoardItem[];
  /** center-x / top-y (board px) of the title plaque; null = default bottom-center */
  captionPos?: { x: number; y: number } | null;
}

export interface GalleryEntry {
  id: string;
  title: string;
  author: string;
  thumbnail: string;
  createdAt: number;
  likes: number;
}
