import { create } from "zustand";
import { nanoid } from "nanoid";
import type { BoardItem, BoardState, BookOrientation } from "../types";
import { BOARD_COLORS, isLego } from "../data/catalog";

// Pegboard grid geometry — must match the .pegboard background in styles.css
// (34px tile, pattern offset 8px, dot centered in each tile at 17px → 25px origin).
export const PEG_GAP = 34;
export const PEG_ORIGIN = 25;
/** snap a board coordinate to the nearest peg line */
export const snapToPeg = (v: number) =>
  Math.round((v - PEG_ORIGIN) / PEG_GAP) * PEG_GAP + PEG_ORIGIN;

interface HistoryEntry {
  items: BoardItem[];
  boardColor: string;
  boardImage: string | null;
}

export interface CustomTrinket {
  id: string;
  src: string;
  label: string;
}

const CUSTOM_KEY = "skadis:custom-trinkets";

function loadCustom(): CustomTrinket[] {
  try {
    return JSON.parse(localStorage.getItem(CUSTOM_KEY) || "[]");
  } catch {
    return [];
  }
}

function saveCustom(list: CustomTrinket[]) {
  try {
    localStorage.setItem(CUSTOM_KEY, JSON.stringify(list));
  } catch {
    /* quota exceeded — keep them in memory only */
  }
}

export interface Poof {
  id: string;
  x: number;
  y: number;
}

interface Store extends BoardState {
  /** primary selection (the single item the Inspector/handles act on) */
  selectedId: string | null;
  /** full selection set (multi-select) */
  selectedIds: string[];
  editingId: string | null;
  /** id of a book/vinyl whose edit modal is open (double-click to edit) */
  editModalId: string | null;
  customTrinkets: CustomTrinket[];
  poofs: Poof[];
  /** Board camera (zoom + pan). Not part of history or saved boards. */
  view: BoardView;
  clipboard: BoardItem[];
  past: HistoryEntry[];
  future: HistoryEntry[];

  setTitle: (t: string) => void;
  setAuthor: (a: string) => void;
  setBoardColor: (c: string) => void;
  setBoardImage: (url: string | null) => void;
  setCaptionPos: (pos: { x: number; y: number } | null) => void;
  /** replace selection with a single item (or clear with null) */
  select: (id: string | null) => void;
  /** shift-click: add/remove one item from the selection */
  toggleSelect: (id: string) => void;
  /** replace the whole selection (marquee) */
  setSelection: (ids: string[]) => void;
  setEditing: (id: string | null) => void;
  /** open / close the edit modal for a book or vinyl */
  openEditModal: (id: string) => void;
  closeEditModal: () => void;

  addTrinket: (kind: string, label: string, at?: { x: number; y: number }) => void;
  addCustomTrinket: (src: string, label: string, at?: { x: number; y: number }) => void;
  addShelf: (kind: string, width: number, at?: { x: number; y: number }) => void;
  addNote: (kind: string, at?: { x: number; y: number }) => void;
  addBook: (opts: {
    title: string;
    src?: string;
    link?: string;
    orientation: BookOrientation;
    color: string;
  }) => void;
  addVinyl: (opts: {
    title: string;
    src?: string;
    link?: string;
    sleeveColor: string;
    vinylColor: string;
  }) => void;
  addPolaroid: (opts: { src: string; caption?: string; format: string }) => void;
  /** update note text without spamming undo history */
  setText: (id: string, text: string) => void;
  /** remove an item from the "Made by you" palette */
  removeCustom: (id: string) => void;
  /** replace a custom trinket's image (e.g. after cropping); also updates placed copies */
  updateCustom: (id: string, src: string) => void;
  /** emit a sparkle "poof" at a board coordinate (auto-clears) */
  addPoof: (x: number, y: number) => void;
  setView: (v: Partial<BoardView>) => void;
  /** group the current selection (⌘/Ctrl G) */
  groupSelection: () => void;
  /** dissolve any groups in the current selection (⇧⌘/Ctrl G) */
  ungroupSelection: () => void;
  resetView: () => void;

  moveItem: (id: string, x: number, y: number, parentId?: string | null) => void;
  /** move by delta; if the item is a shelf, its resting trinkets move with it */
  dragMoveBy: (id: string, dx: number, dy: number) => void;
  /** move the whole current selection by a delta (multi-drag) */
  moveSelectionBy: (dx: number, dy: number) => void;
  setParent: (id: string, parentId: string | null) => void;
  updateItem: (id: string, patch: Partial<BoardItem>) => void;
  /** update an item without pushing history — for live drag/resize/rotate */
  liveUpdate: (id: string, patch: Partial<BoardItem>) => void;
  bringToFront: (id: string) => void;
  sendToBack: (id: string) => void;
  bringForward: (id: string) => void;
  sendBackward: (id: string) => void;
  removeItem: (id: string) => void;
  /** remove every selected item at once */
  removeSelection: () => void;
  duplicateItem: (id: string) => void;
  /** copy the current selection to the in-app clipboard */
  copySelection: () => void;
  /** paste the clipboard as new, offset items */
  pasteClipboard: () => void;

  loadBoard: (state: Partial<BoardState>) => void;
  clearBoard: () => void;
  undo: () => void;
  redo: () => void;
}

const START = { x: 260, y: 200 };

export type BoardView = { zoom: number; panX: number; panY: number };
export const DEFAULT_VIEW: BoardView = { zoom: 1, panX: 0, panY: 0 };
export const MIN_ZOOM = 1; // the board is finite: never zoom out past its edges
export const MAX_ZOOM = 3;
export const clampZoom = (z: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z));

/** on-screen board size (frame px) — the board's extent in board px. Set by Pegboard. */
let viewport = { w: 0, h: 0 };
/** keep the zoomed board covering the frame so you can't pan past an edge */
function clampView(v: BoardView): BoardView {
  const zoom = clampZoom(v.zoom);
  if (!viewport.w || !viewport.h) return { zoom, panX: v.panX, panY: v.panY };
  const clamp = (p: number, size: number) => Math.min(0, Math.max(size - size * zoom, p));
  return { zoom, panX: clamp(v.panX, viewport.w), panY: clamp(v.panY, viewport.h) };
}
export function setViewport(w: number, h: number) {
  viewport = { w, h };
  const s = useBoard.getState();
  s.setView(s.view);
}

/** ids plus every other member of any group they belong to */
function withGroups(items: BoardItem[], ids: string[]): string[] {
  const groups = new Set(items.filter((i) => ids.includes(i.id) && i.groupId).map((i) => i.groupId));
  if (!groups.size) return ids;
  const out = [...ids];
  for (const i of items) if (i.groupId && groups.has(i.groupId) && !out.includes(i.id)) out.push(i.id);
  return out;
}
/** drop groupIds that no longer have at least two members */
function pruneGroups(items: BoardItem[]): BoardItem[] {
  const n = new Map<string, number>();
  items.forEach((i) => i.groupId && n.set(i.groupId, (n.get(i.groupId) || 0) + 1));
  return items.map((i) => (i.groupId && (n.get(i.groupId) || 0) < 2 ? { ...i, groupId: undefined } : i));
}

/** where new items appear: the START spot on screen, converted to board px for the current view */
function startPt() {
  const { zoom, panX, panY } = useBoard.getState().view;
  return { x: (START.x - panX) / zoom, y: (START.y - panY) / zoom };
}


function snapshot(s: Store): HistoryEntry {
  return { items: s.items.map((i) => ({ ...i })), boardColor: s.boardColor, boardImage: s.boardImage ?? null };
}

let topZ = 10;
function nextZ() {
  return ++topZ;
}

type ReorderMode = "front" | "back" | "forward" | "backward";
/** Reassign clean sequential z values with `id` moved per `mode`. */
/** every item resting on `id`, directly or via a stack (e.g. Lego bricks on bricks), parents first */
export function descendantsOf(items: BoardItem[], id: string): string[] {
  const out: string[] = [];
  const seen = new Set([id]);
  for (let k = -1; k < out.length; k++) {
    const pid = k < 0 ? id : out[k];
    for (const c of items) {
      if (c.parentId === pid && !seen.has(c.id)) {
        seen.add(c.id);
        out.push(c.id);
      }
    }
  }
  return out;
}

function reorderItems(items: BoardItem[], id: string, mode: ReorderMode): BoardItem[] {
  const sorted = [...items].sort((a, b) => (a.z || 0) - (b.z || 0));
  const idx = sorted.findIndex((i) => i.id === id);
  if (idx < 0) return items;
  const [it] = sorted.splice(idx, 1);
  const target =
    mode === "front"
      ? sorted.length
      : mode === "back"
        ? 0
        : mode === "forward"
          ? Math.min(sorted.length, idx + 1)
          : Math.max(0, idx - 1);
  sorted.splice(target, 0, it);
  // base 10 keeps every item above the board fill/peg-holes (z-index 0/1)
  const z = new Map(sorted.map((i, k) => [i.id, 10 + k]));
  topZ = 10 + sorted.length; // keep freshly-added items on top
  return items.map((i) => ({ ...i, z: z.get(i.id) ?? i.z }));
}

export const useBoard = create<Store>((set, get) => ({
  title: "My Pegboard",
  author: "",
  boardColor: BOARD_COLORS[0].name,
  boardImage: null,
  items: [],
  captionPos: null,
  selectedId: null,
  selectedIds: [],
  editingId: null,
  editModalId: null,
  customTrinkets: loadCustom(),
  poofs: [],
  view: { ...DEFAULT_VIEW },
  clipboard: [],
  past: [],
  future: [],

  setTitle: (title) => set({ title }),
  setAuthor: (author) => set({ author }),
  setBoardColor: (boardColor) => {
    set((s) => ({ past: [...s.past, snapshot(s)], future: [] }));
    // choosing a color clears any background image
    set({ boardColor, boardImage: null });
  },
  setBoardImage: (boardImage) => {
    set((s) => ({ past: [...s.past, snapshot(s)], future: [] }));
    set({ boardImage });
  },
  setCaptionPos: (captionPos) => set({ captionPos }),
  select: (selectedId) =>
    set((s) => ({
      selectedId,
      selectedIds: selectedId ? withGroups(s.items, [selectedId]) : [],
      // selecting a different item stops any in-progress note editing
      editingId: s.editingId === selectedId ? s.editingId : null,
    })),
  toggleSelect: (id) =>
    set((s) => {
      const has = s.selectedIds.includes(id);
      const members = withGroups(s.items, [id]);
      const selectedIds = has
        ? s.selectedIds.filter((x) => !members.includes(x))
        : [...s.selectedIds, ...members.filter((x) => !s.selectedIds.includes(x))];
      return {
        selectedIds,
        selectedId: has ? selectedIds[selectedIds.length - 1] ?? null : id,
        editingId: null,
      };
    }),
  setSelection: (ids) =>
    set((s) => ({
      selectedIds: withGroups(s.items, ids),
      selectedId: ids[ids.length - 1] ?? null,
      editingId: null,
    })),
  setEditing: (editingId) => set({ editingId }),
  openEditModal: (editModalId) => set({ editModalId }),
  closeEditModal: () => set({ editModalId: null }),

  addTrinket: (kind, label, at) =>
    set((s) => {
      const item: BoardItem = {
        id: nanoid(8),
        type: "trinket",
        kind,
        label,
        x: at?.x ?? startPt().x + Math.random() * 40,
        y: at?.y ?? startPt().y + Math.random() * 40,
        scale: 1,
        // bricks sit square so their studs line up when stacked
        rotation: isLego(kind) ? 0 : (Math.random() - 0.5) * 8,
        z: nextZ(),
      };
      return {
        past: [...s.past, snapshot(s)],
        future: [],
        items: [...s.items, item],
        selectedId: item.id,
        selectedIds: [item.id],
      };
    }),

  addCustomTrinket: (src, label, at) =>
    set((s) => {
      const item: BoardItem = {
        id: nanoid(8),
        type: "trinket",
        kind: "custom",
        src,
        label,
        x: at?.x ?? startPt().x,
        y: at?.y ?? startPt().y,
        scale: 1,
        rotation: (Math.random() - 0.5) * 6,
        z: nextZ(),
      };
      // register in the "Made by you" palette (dedupe by image)
      let customTrinkets = s.customTrinkets;
      if (!customTrinkets.some((c) => c.src === src)) {
        customTrinkets = [{ id: nanoid(6), src, label }, ...customTrinkets].slice(0, 60);
        saveCustom(customTrinkets);
      }
      return {
        past: [...s.past, snapshot(s)],
        future: [],
        items: [...s.items, item],
        customTrinkets,
        selectedId: item.id,
        selectedIds: [item.id],
      };
    }),

  addShelf: (kind, width, at) =>
    set((s) => {
      const item: BoardItem = {
        id: nanoid(8),
        type: "shelf",
        kind,
        // attachments mount on the pegs — snap the starting position to the grid
        x: snapToPeg(at?.x ?? startPt().x - width / 2),
        y: snapToPeg(at?.y ?? startPt().y),
        scale: 1,
        rotation: 0,
        z: nextZ(),
        width,
      };
      return {
        past: [...s.past, snapshot(s)],
        future: [],
        items: [...s.items, item],
        selectedId: item.id,
        selectedIds: [item.id],
      };
    }),

  addNote: (kind, at) =>
    set((s) => {
      const item: BoardItem = {
        id: nanoid(8),
        type: "note",
        kind,
        text: "",
        x: at?.x ?? startPt().x + Math.random() * 30,
        y: at?.y ?? startPt().y + Math.random() * 30,
        scale: 1,
        rotation: (Math.random() - 0.5) * 5,
        z: nextZ(),
        width: 150,
      };
      return {
        past: [...s.past, snapshot(s)],
        future: [],
        items: [...s.items, item],
        selectedId: item.id,
        selectedIds: [item.id],
        editingId: item.id,
      };
    }),

  addBook: ({ title, src, link, orientation, color }) =>
    set((s) => {
      const item: BoardItem = {
        id: nanoid(8),
        type: "book",
        kind: "book",
        text: title,
        src,
        link: link || undefined,
        orientation,
        bookColor: color,
        x: startPt().x + Math.random() * 30,
        y: startPt().y + Math.random() * 30,
        scale: 1,
        rotation: (Math.random() - 0.5) * 6,
        z: nextZ(),
      };
      return {
        past: [...s.past, snapshot(s)],
        future: [],
        items: [...s.items, item],
        selectedId: item.id,
        selectedIds: [item.id],
      };
    }),

  addVinyl: ({ title, src, link, sleeveColor, vinylColor }) =>
    set((s) => {
      const item: BoardItem = {
        id: nanoid(8),
        type: "vinyl",
        kind: "vinyl",
        text: title,
        src,
        link: link || undefined,
        bookColor: sleeveColor,
        vinylColor,
        x: startPt().x + Math.random() * 30,
        y: startPt().y + Math.random() * 30,
        scale: 1,
        rotation: (Math.random() - 0.5) * 6,
        z: nextZ(),
      };
      return {
        past: [...s.past, snapshot(s)],
        future: [],
        items: [...s.items, item],
        selectedId: item.id,
        selectedIds: [item.id],
      };
    }),

  addPolaroid: ({ src, caption, format }) =>
    set((s) => {
      const item: BoardItem = {
        id: nanoid(8),
        type: "polaroid",
        kind: format,
        text: caption || undefined,
        src,
        x: startPt().x + Math.random() * 30,
        y: startPt().y + Math.random() * 30,
        scale: 1,
        rotation: (Math.random() - 0.5) * 8,
        z: nextZ(),
      };
      return {
        past: [...s.past, snapshot(s)],
        future: [],
        items: [...s.items, item],
        selectedId: item.id,
        selectedIds: [item.id],
      };
    }),

  setText: (id, text) =>
    set((s) => ({
      items: s.items.map((i) => (i.id === id ? { ...i, text } : i)),
    })),

  removeCustom: (id) =>
    set((s) => {
      const customTrinkets = s.customTrinkets.filter((c) => c.id !== id);
      saveCustom(customTrinkets);
      return { customTrinkets };
    }),

  updateCustom: (id, src) =>
    set((s) => {
      const old = s.customTrinkets.find((c) => c.id === id);
      const customTrinkets = s.customTrinkets.map((c) =>
        c.id === id ? { ...c, src } : c
      );
      saveCustom(customTrinkets);
      // also refresh any copies already placed on the board
      const items = old
        ? s.items.map((i) =>
            i.type === "trinket" && i.kind === "custom" && i.src === old.src
              ? { ...i, src }
              : i
          )
        : s.items;
      return { customTrinkets, items };
    }),

  addPoof: (x, y) => {
    const id = nanoid(6);
    set((s) => ({ poofs: [...s.poofs, { id, x, y }] }));
    setTimeout(() => {
      set((s) => ({ poofs: s.poofs.filter((p) => p.id !== id) }));
    }, 700);
  },

  moveItem: (id, x, y, parentId) =>
    set((s) => {
      const items = s.items.map((i) => {
        if (i.id !== id) return i;
        const next = { ...i, x, y };
        if (parentId !== undefined) next.parentId = parentId ?? undefined;
        return next;
      });
      return { items };
    }),

  dragMoveBy: (id, dx, dy) =>
    set((s) => {
      const item = s.items.find((i) => i.id === id);
      if (!item) return {};
      // whatever rests on it (shelf trinkets, stacked bricks) moves along
      const ids = new Set<string>([id, ...descendantsOf(s.items, id)]);
      return {
        items: s.items.map((i) =>
          ids.has(i.id) ? { ...i, x: i.x + dx, y: i.y + dy } : i
        ),
      };
    }),

  moveSelectionBy: (dx, dy) =>
    set((s) => {
      const ids = new Set(s.selectedIds);
      // also carry along anything resting on a selected item (shelf trinkets, stacked bricks)
      s.selectedIds.forEach((id) => descendantsOf(s.items, id).forEach((c) => ids.add(c)));
      return {
        items: s.items.map((i) =>
          ids.has(i.id) ? { ...i, x: i.x + dx, y: i.y + dy } : i
        ),
      };
    }),

  setParent: (id, parentId) =>
    set((s) => ({
      items: s.items.map((i) =>
        i.id === id ? { ...i, parentId: parentId ?? undefined } : i
      ),
    })),

  updateItem: (id, patch) =>
    set((s) => ({
      past: [...s.past, snapshot(s)],
      future: [],
      items: s.items.map((i) => (i.id === id ? { ...i, ...patch } : i)),
    })),

  liveUpdate: (id, patch) =>
    set((s) => ({
      items: s.items.map((i) => (i.id === id ? { ...i, ...patch } : i)),
    })),

  bringToFront: (id) =>
    set((s) => {
      // keep anything stacked on it above it
      let items = reorderItems(s.items, id, "front");
      for (const c of descendantsOf(items, id)) items = reorderItems(items, c, "front");
      return { items };
    }),
  sendToBack: (id) =>
    set((s) => ({ items: reorderItems(s.items, id, "back") })),
  bringForward: (id) =>
    set((s) => ({ items: reorderItems(s.items, id, "forward") })),
  sendBackward: (id) =>
    set((s) => ({ items: reorderItems(s.items, id, "backward") })),

  removeItem: (id) =>
    set((s) => ({
      past: [...s.past, snapshot(s)],
      future: [],
      // remove the item; its resting trinkets stay put (orphaned)
      items: pruneGroups(
        s.items
          .filter((i) => i.id !== id)
          .map((i) => (i.parentId === id ? { ...i, parentId: undefined } : i))
      ),
      selectedId: s.selectedId === id ? null : s.selectedId,
      selectedIds: s.selectedIds.filter((x) => x !== id),
      editingId: s.editingId === id ? null : s.editingId,
    })),

  removeSelection: () =>
    set((s) => {
      if (s.selectedIds.length === 0) return {};
      const gone = new Set(s.selectedIds);
      return {
        past: [...s.past, snapshot(s)],
        future: [],
        items: pruneGroups(
          s.items
            .filter((i) => !gone.has(i.id))
            .map((i) => (i.parentId && gone.has(i.parentId) ? { ...i, parentId: undefined } : i))
        ),
        selectedId: null,
        selectedIds: [],
        editingId: null,
      };
    }),

  duplicateItem: (id) =>
    set((s) => {
      const src = s.items.find((i) => i.id === id);
      if (!src) return {};
      const copy: BoardItem = {
        ...src,
        id: nanoid(8),
        x: src.x + 24,
        y: src.y + 24,
        z: nextZ(),
        parentId: undefined,
        groupId: undefined,
      };
      return {
        past: [...s.past, snapshot(s)],
        future: [],
        items: [...s.items, copy],
        selectedId: copy.id,
        selectedIds: [copy.id],
      };
    }),

  copySelection: () =>
    set((s) => {
      const picked = s.items.filter((i) => s.selectedIds.includes(i.id));
      return picked.length ? { clipboard: picked.map((i) => ({ ...i })) } : {};
    }),

  pasteClipboard: () =>
    set((s) => {
      if (!s.clipboard.length) return {};
      // pasted groups become new groups (not members of the originals)
      const regroup = new Map<string, string>();
      const copies = s.clipboard.map((c) => ({
        ...c,
        groupId: c.groupId
          ? regroup.get(c.groupId) ?? (regroup.set(c.groupId, nanoid(8)), regroup.get(c.groupId))
          : undefined,
        id: nanoid(8),
        x: c.x + 24,
        y: c.y + 24,
        z: nextZ(),
        parentId: undefined,
      }));
      return {
        past: [...s.past, snapshot(s)],
        future: [],
        items: [...s.items, ...copies],
        selectedId: copies[copies.length - 1].id,
        selectedIds: copies.map((c) => c.id),
      };
    }),

  groupSelection: () =>
    set((s) => {
      if (s.selectedIds.length < 2) return {};
      const ids = new Set(s.selectedIds);
      const gid = nanoid(8);
      return {
        past: [...s.past, snapshot(s)],
        future: [],
        items: pruneGroups(s.items.map((i) => (ids.has(i.id) ? { ...i, groupId: gid } : i))),
      };
    }),

  ungroupSelection: () =>
    set((s) => {
      const ids = new Set(s.selectedIds);
      if (!s.items.some((i) => ids.has(i.id) && i.groupId)) return {};
      return {
        past: [...s.past, snapshot(s)],
        future: [],
        items: s.items.map((i) => (ids.has(i.id) && i.groupId ? { ...i, groupId: undefined } : i)),
      };
    }),

  loadBoard: (state) => {
    if (state.items) {
      topZ = Math.max(10, ...state.items.map((i) => i.z || 0));
    }
    set((s) => ({
      title: state.title ?? s.title,
      author: state.author ?? s.author,
      boardColor: state.boardColor ?? s.boardColor,
      boardImage: state.boardImage ?? null,
      items: state.items ?? s.items,
      captionPos: state.captionPos ?? null,
      selectedId: null,
      selectedIds: [],
      editingId: null,
      past: [],
      future: [],
      view: { ...DEFAULT_VIEW },
    }));
  },

  setView: (v) => set((s) => ({ view: clampView({ ...s.view, ...v }) })),

  resetView: () => set({ view: { ...DEFAULT_VIEW } }),

  clearBoard: () =>
    set((s) => ({
      past: [...s.past, snapshot(s)],
      future: [],
      items: [],
      selectedId: null,
      selectedIds: [],
      editingId: null,
    })),

  undo: () =>
    set((s) => {
      const prev = s.past[s.past.length - 1];
      if (!prev) return {};
      return {
        past: s.past.slice(0, -1),
        future: [snapshot(s), ...s.future],
        items: prev.items,
        boardColor: prev.boardColor,
        boardImage: prev.boardImage,
        selectedId: null,
        selectedIds: [],
        editingId: null,
      };
    }),

  redo: () =>
    set((s) => {
      const nxt = s.future[0];
      if (!nxt) return {};
      return {
        past: [...s.past, snapshot(s)],
        future: s.future.slice(1),
        items: nxt.items,
        boardColor: nxt.boardColor,
        boardImage: nxt.boardImage,
        selectedId: null,
        selectedIds: [],
        editingId: null,
      };
    }),
}));

// --- drag history: snapshot at drag start, commit at drag end ---
let pending: HistoryEntry | null = null;

export function beginDrag() {
  const s = useBoard.getState();
  pending = { items: s.items.map((i) => ({ ...i })), boardColor: s.boardColor, boardImage: s.boardImage ?? null };
}

export function endDrag() {
  if (!pending) return;
  const snap = pending;
  pending = null;
  useBoard.setState((s) => ({ past: [...s.past, snap], future: [] }));
}
