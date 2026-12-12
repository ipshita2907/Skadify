import { useRef, useState } from "react";
import { DEFAULT_SHADOW, type BoardItem, type BookOrientation } from "../types";
import { useBoard, beginDrag, endDrag, snapToPeg, descendantsOf } from "../lib/store";
import { NOTES, ATTACHMENT_MAP, WASHI_MAP, isWashi, isAlnum, isLego } from "../data/catalog";
import { LegoPiece, legoAnchors } from "./LegoPiece";

const EMOJI_BASE = 56; // px at scale 1

const NOTE_MAP = Object.fromEntries(NOTES.map((n) => [n.kind, n]));

/** decorative washi tape strip (reused in the sidebar preview) */
export function WashiTape({ kind, width = 88 }: { kind: string; width?: number }) {
  const s = WASHI_MAP[kind];
  return <span className="washi" style={{ width, background: s?.bg }} />;
}

/**
 * Draws a pegboard attachment (shelf / rail / basket / hook / pin / clip).
 * Holders include a `data-shelf-top` surface so trinkets can rest on them.
 * Also reused (with holds=false) for the sidebar previews.
 */
export function AttachmentArt({
  kind,
  id,
  width,
  holds,
}: {
  kind: string;
  id: string;
  width: number;
  holds: boolean;
}) {
  if (kind === "rail") {
    return (
      <>
        <div
          data-shelf-top={holds ? id : undefined}
          style={{
            width,
            height: 9,
            borderRadius: 999,
            background: "linear-gradient(180deg,#cf9a5c,#9c6a34)",
            boxShadow: "inset 0 2px 0 rgba(255,255,255,0.3), inset 0 -2px 4px rgba(60,30,10,0.4)",
          }}
        />
        <div style={{ display: "flex", justifyContent: "space-between", padding: "0 8px" }}>
          <div className="shelf-bracket" style={{ width: 8, height: 10, borderRadius: "0 0 3px 3px" }} />
          <div className="shelf-bracket" style={{ width: 8, height: 10, borderRadius: "0 0 3px 3px" }} />
        </div>
      </>
    );
  }

  if (kind === "basket") {
    const bodyH = Math.min(120, Math.max(44, width * 0.5));
    return (
      <div style={{ width }}>
        <div
          data-shelf-top={holds ? id : undefined}
          style={{ width, height: 7, borderRadius: "4px 4px 0 0", background: "linear-gradient(180deg,#caa06a,#a97e46)" }}
        />
        <div
          style={{
            width,
            height: bodyH,
            background: "#b98a54",
            backgroundImage:
              "repeating-linear-gradient(90deg, rgba(80,50,15,0.28) 0 2px, transparent 2px 12px), repeating-linear-gradient(0deg, rgba(255,255,255,0.14) 0 2px, transparent 2px 11px)",
            clipPath: "polygon(6% 0, 94% 0, 84% 100%, 16% 100%)",
          }}
        />
      </div>
    );
  }

  if (kind === "hook") {
    return (
      <div style={{ position: "relative", width, height: 58 }}>
        <svg width={width} height={58} viewBox="0 0 40 58" xmlns="http://www.w3.org/2000/svg">
          <rect x="12" y="0" width="16" height="9" rx="2.5" fill="#8a5a2c" />
          <circle cx="20" cy="4.5" r="1.6" fill="#5f3d18" />
          <path d="M20 9 V30 a11 11 0 1 0 -11 11" fill="none" stroke="#c7c1b4" strokeWidth="4.5" strokeLinecap="round" />
          <path d="M20 9 V30 a11 11 0 1 0 -11 11" fill="none" stroke="#eceae2" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
        {holds && (
          <div data-shelf-top={id} style={{ position: "absolute", left: 2, bottom: 8, width: width - 4, height: 4, opacity: 0 }} />
        )}
      </div>
    );
  }

  if (kind === "pin") {
    return (
      <svg width={width} height={width * 1.15} viewBox="0 0 28 32" xmlns="http://www.w3.org/2000/svg">
        <ellipse cx="14" cy="10" rx="9" ry="8" fill="#e8724c" />
        <ellipse cx="11" cy="7" rx="3" ry="2.4" fill="rgba(255,255,255,0.55)" />
        <rect x="12.5" y="16" width="3" height="13" rx="1.5" fill="#8f8f8f" />
        <path d="M13 29 h3 l-1.5 3 z" fill="#6f6f6f" />
      </svg>
    );
  }

  if (kind === "clip") {
    return (
      <svg width={width} height={width * 1.2} viewBox="0 0 30 36" xmlns="http://www.w3.org/2000/svg">
        <rect x="6" y="2" width="8" height="32" rx="3" fill="#e0b25a" />
        <rect x="16" y="2" width="8" height="32" rx="3" fill="#c98f52" />
        <circle cx="15" cy="13" r="4" fill="none" stroke="#9a9a9a" strokeWidth="2" />
      </svg>
    );
  }

  // default: wall shelf (plank + brackets)
  return (
    <>
      <div data-shelf-top={holds ? id : undefined} className="shelf-top" style={{ width, height: 14 }} />
      <div style={{ display: "flex", justifyContent: "space-between", padding: "0 12px" }}>
        <div className="shelf-bracket" style={{ width: 10, height: 16, borderRadius: "0 0 3px 3px" }} />
        <div className="shelf-bracket" style={{ width: 10, height: 16, borderRadius: "0 0 3px 3px" }} />
      </div>
    </>
  );
}

/**
 * On-canvas transform grips for a selected item: four corner handles that
 * resize (scale) it, plus a rotation handle above it. Rendered inside the
 * `.item` so they rotate/scale with it; each grip is counter-scaled so it
 * stays a constant on-screen size.
 */
function TransformHandles({
  item,
  elRef,
}: {
  item: BoardItem;
  elRef: React.RefObject<HTMLDivElement>;
}) {
  const liveUpdate = useBoard((s) => s.liveUpdate);
  const inv = 1 / (item.scale || 1);
  const anchor = useRef<{ cx: number; cy: number } | null>(null);
  const resize = useRef<{ dist: number; scale: number } | null>(null);
  const rotate = useRef<{ angle: number; rot: number } | null>(null);

  const center = () => {
    const r = elRef.current!.getBoundingClientRect();
    return { cx: r.left + r.width / 2, cy: r.top + r.height / 2 };
  };

  const startResize = (e: React.PointerEvent) => {
    e.stopPropagation();
    const c = center();
    anchor.current = c;
    const d = Math.hypot(e.clientX - c.cx, e.clientY - c.cy) || 1;
    resize.current = { dist: d, scale: item.scale };
    beginDrag();
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
  };
  const moveResize = (e: React.PointerEvent) => {
    if (!resize.current || !anchor.current) return;
    const d = Math.hypot(e.clientX - anchor.current.cx, e.clientY - anchor.current.cy);
    const next = Math.max(0.4, Math.min(2.6, resize.current.scale * (d / resize.current.dist)));
    liveUpdate(item.id, { scale: Math.round(next * 100) / 100 });
  };
  const endResize = (e: React.PointerEvent) => {
    if (!resize.current) return;
    resize.current = null;
    anchor.current = null;
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
    endDrag();
  };

  const startRotate = (e: React.PointerEvent) => {
    e.stopPropagation();
    const c = center();
    anchor.current = c;
    rotate.current = {
      angle: Math.atan2(e.clientY - c.cy, e.clientX - c.cx),
      rot: item.rotation,
    };
    beginDrag();
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
  };
  const moveRotate = (e: React.PointerEvent) => {
    if (!rotate.current || !anchor.current) return;
    const a = Math.atan2(e.clientY - anchor.current.cy, e.clientX - anchor.current.cx);
    let deg = rotate.current.rot + ((a - rotate.current.angle) * 180) / Math.PI;
    deg = (((deg + 180) % 360) + 360) % 360 - 180; // normalize to -180..180
    liveUpdate(item.id, { rotation: Math.round(deg) });
  };
  const endRotate = (e: React.PointerEvent) => {
    if (!rotate.current) return;
    rotate.current = null;
    anchor.current = null;
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
    endDrag();
  };

  const corners: { k: string; s: React.CSSProperties; cur: string }[] = [
    { k: "tl", s: { top: 0, left: 0, transform: `translate(-50%,-50%) scale(${inv})` }, cur: "nwse-resize" },
    { k: "tr", s: { top: 0, right: 0, transform: `translate(50%,-50%) scale(${inv})` }, cur: "nesw-resize" },
    { k: "bl", s: { bottom: 0, left: 0, transform: `translate(-50%,50%) scale(${inv})` }, cur: "nesw-resize" },
    { k: "br", s: { bottom: 0, right: 0, transform: `translate(50%,50%) scale(${inv})` }, cur: "nwse-resize" },
  ];

  return (
    <>
      {corners.map((c) => (
        <span
          key={c.k}
          className="sel-handle"
          style={{ ...c.s, cursor: c.cur }}
          onPointerDown={startResize}
          onPointerMove={moveResize}
          onPointerUp={endResize}
        />
      ))}
      <span
        className="sel-rotate"
        style={{ bottom: 0, left: "50%", transform: `translate(-50%,260%) scale(${inv})` }}
        title="Drag to rotate"
        onPointerDown={startRotate}
        onPointerMove={moveRotate}
        onPointerUp={endRotate}
      >
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 12a9 9 0 1 1-2.64-6.36" />
          <path d="M21 3v5h-5" />
        </svg>
      </span>
    </>
  );
}

/** A book rendered in one of three orientations (front cover / spine / angled). */
export function BookArt({
  orientation,
  title,
  color,
  src,
}: {
  orientation: BookOrientation;
  title: string;
  color: string;
  src?: string;
}) {
  if (orientation === "spine") {
    return (
      <div className="book book-spine" style={{ ["--bc" as string]: color }}>
        <span className="book-spine-title">{title}</span>
      </div>
    );
  }
  if (orientation === "angled") {
    return (
      <div className="book book-angled">
        <div className="book-angled-inner" style={{ ["--bc" as string]: color }}>
          <div className="book-angled-spine">
            <span>{title}</span>
          </div>
          <div className="book-angled-cover">
            {src ? (
              <img src={src} alt={title} draggable={false} />
            ) : (
              <span className="book-cover-title">{title}</span>
            )}
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className="book book-cover" style={{ ["--bc" as string]: color }}>
      <div className="book-cover-face">
        {src ? (
          <img src={src} alt={title} draggable={false} className="book-cover-img" />
        ) : (
          <span className="book-cover-title">{title}</span>
        )}
      </div>
    </div>
  );
}

/** Polaroid formats: photo-window size in px (frame adds a border + thick chin). */
export const POLAROID_FORMATS: Record<string, { label: string; w: number; h: number }> = {
  mini: { label: "Mini", w: 74, h: 98 },
  square: { label: "Square", w: 120, h: 120 },
  wide: { label: "Wide", w: 168, h: 126 },
};

/** A polaroid print: white frame, photo window, handwritten caption on the chin. */
export function PolaroidArt({ src, caption, format }: { src?: string; caption?: string; format: string }) {
  const f = POLAROID_FORMATS[format] ?? POLAROID_FORMATS.square;
  return (
    <div className="polaroid" style={{ ["--pw" as string]: `${f.w}px`, ["--ph" as string]: `${f.h}px` }}>
      <div className="polaroid-photo">
        {src && <img src={src} alt={caption || "Polaroid"} draggable={false} />}
      </div>
      <div className="polaroid-caption">{caption}</div>
    </div>
  );
}

/** A vinyl record: album sleeve with the disc peeking out of the right side. */
export function VinylArt({
  title,
  sleeveColor,
  vinylColor,
  src,
}: {
  title: string;
  sleeveColor: string;
  vinylColor: string;
  src?: string;
}) {
  return (
    <div className="vinyl" style={{ ["--sc" as string]: sleeveColor, ["--vc" as string]: vinylColor }}>
      <div className="vinyl-disc" aria-hidden="true">
        <div className="vinyl-label" />
        <div className="vinyl-hole" />
      </div>
      <div className="vinyl-sleeve">
        {src ? (
          <img src={src} alt={title} draggable={false} className="vinyl-cover-img" />
        ) : (
          <span className="vinyl-title">{title}</span>
        )}
      </div>
    </div>
  );
}

export function Item({
  item,
  boardRef,
  interactive = true,
  onContext,
}: {
  item: BoardItem;
  boardRef: React.RefObject<HTMLDivElement>;
  interactive?: boolean;
  onContext?: (e: React.MouseEvent, id: string) => void;
}) {
  const selectedIds = useBoard((s) => s.selectedIds);
  const select = useBoard((s) => s.select);
  const toggleSelect = useBoard((s) => s.toggleSelect);
  const bringToFront = useBoard((s) => s.bringToFront);
  const dragMoveBy = useBoard((s) => s.dragMoveBy);
  const moveSelectionBy = useBoard((s) => s.moveSelectionBy);
  const setParent = useBoard((s) => s.setParent);
  const moveItem = useBoard((s) => s.moveItem);
  const editingId = useBoard((s) => s.editingId);
  const setEditing = useBoard((s) => s.setEditing);
  const openEditModal = useBoard((s) => s.openEditModal);
  const setText = useBoard((s) => s.setText);
  const addPoof = useBoard((s) => s.addPoof);

  const editing = editingId === item.id;

  const drag = useRef<{
    on: boolean;
    lx: number;
    ly: number;
    moved: boolean;
    group: boolean;
  } | null>(null);
  const elRef = useRef<HTMLDivElement>(null);

  // brief "drop & settle" bounce when a trinket lands on a shelf
  const [landed, setLanded] = useState(false);
  const landTimer = useRef<number>();
  const triggerLand = () => {
    window.clearTimeout(landTimer.current);
    setLanded(true);
    landTimer.current = window.setTimeout(() => setLanded(false), 520);
  };

  const selected = selectedIds.includes(item.id);
  const soleSelected = selected && selectedIds.length === 1;

  const onPointerDown = (e: React.PointerEvent) => {
    if (!interactive) return;
    // only the left button drags — right/middle are for the context menu
    if (e.button !== 0) return;
    e.stopPropagation();
    // while editing a note, let the textarea handle the pointer (no drag)
    if (editing) return;
    // shift-click toggles this item in the multi-selection (no drag)
    if (e.shiftKey) {
      toggleSelect(item.id);
      return;
    }
    // grabbing an item that's part of a multi-selection (or a group) drags them all
    const inMulti = selected && selectedIds.length > 1;
    if (!inMulti) select(item.id); // selecting a grouped item selects its whole group
    const group = useBoard.getState().selectedIds.length > 1;
    drag.current = { on: true, lx: e.clientX, ly: e.clientY, moved: false, group };
    if (!group) bringToFront(item.id);
    beginDrag();
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {
      /* synthetic or unsupported pointer — dragging still works via move events */
    }
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!drag.current?.on) return;
    // screen px → board px (the board may be zoomed)
    const z = useBoard.getState().view.zoom;
    const dx = (e.clientX - drag.current.lx) / z;
    const dy = (e.clientY - drag.current.ly) / z;
    if (Math.abs(dx) + Math.abs(dy) > 1) drag.current.moved = true;
    drag.current.lx = e.clientX;
    drag.current.ly = e.clientY;
    if (drag.current.group) moveSelectionBy(dx, dy);
    else dragMoveBy(item.id, dx, dy);
  };

  const onCtx = (e: React.MouseEvent) => {
    if (!interactive || !onContext) return;
    // keep the group if right-clicking within it; otherwise select just this
    if (!(selected && selectedIds.length > 1)) select(item.id);
    onContext(e, item.id);
  };

  // a book's link opens on ⌘/Ctrl-click in the editor, or plain click when viewing
  const onBookClick = (e: React.MouseEvent) => {
    if (item.type !== "book" || !item.link) return;
    if (!interactive || e.metaKey || e.ctrlKey) {
      window.open(item.link, "_blank", "noopener,noreferrer");
    }
  };

  // "play" a vinyl: open its music link (Spotify/Apple/YouTube/…) in a new tab
  const onVinylPlay = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (item.link) window.open(item.link, "_blank", "noopener,noreferrer");
  };

  const onPointerUp = (e: React.PointerEvent) => {
    if (!drag.current?.on) return;
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
    const moved = drag.current.moved;
    const group = drag.current.group;
    drag.current.on = false;
    // group drags move freely; single drags snap to shelves/pegs
    if (moved && !group && (item.type === "trinket" || item.type === "book" || item.type === "vinyl" || item.type === "polaroid")) attemptSnap();
    else if (moved && !group && item.type === "shelf") snapAttachmentToPeg();
    endDrag();
  };

  /** snap an attachment (and any trinkets resting on it) to the nearest peg */
  const snapAttachmentToPeg = () => {
    const cur = useBoard.getState().items.find((i) => i.id === item.id);
    if (!cur) return;
    const dx = snapToPeg(cur.x) - cur.x;
    const dy = snapToPeg(cur.y) - cur.y;
    if (dx || dy) dragMoveBy(item.id, dx, dy);
  };

  /** click a Lego piece onto the studs of the nearest brick below it; true if it stacked */
  const attemptLegoStack = (board: HTMLElement): boolean => {
    const me = legoAnchors(item.kind);
    const state = useBoard.getState();
    const cur = state.items.find((i) => i.id === item.id);
    if (!me || !cur || Math.abs(cur.rotation % 360) > 2) return false;
    const svgOf = (id: string) =>
      board.querySelector<SVGSVGElement>(`[data-item="${id}"] svg.lego-piece`)?.getBoundingClientRect();
    const mr = svgOf(item.id);
    if (!mr) return false;
    const mk = mr.width / me.size[0]; // px per stud
    const bx = mr.left + me.bottom.x * mk;
    const by = mr.top + me.bottom.y * mk;
    const exclude = new Set([item.id, ...descendantsOf(state.items, item.id)]);
    let best: { id: string; dx: number; dy: number; d: number } | null = null;
    for (const o of state.items) {
      if (exclude.has(o.id) || o.type !== "trinket" || !isLego(o.kind)) continue;
      if (Math.abs(o.rotation % 360) > 2) continue;
      const a = legoAnchors(o.kind);
      const r = a?.top && svgOf(o.id);
      if (!a?.top || !r) continue;
      const k = r.width / a.size[0];
      if (Math.abs(k - mk) / k > 0.12) continue; // studs must be the same pitch
      const ax = r.left + a.top.x * k;
      const ay = r.top + a.top.y * k;
      const dy = ay - by;
      if (Math.abs(dy) > k * 1.1) continue;
      // which stud column lines up, keeping at least one stud overlapping
      const raw = (bx - ax) / k;
      if (raw < -me.bottom.foot - 0.4 || raw > a.top.studs + 0.4) continue;
      const col = Math.max(-(me.bottom.foot - 1), Math.min(a.top.studs - 1, Math.round(raw)));
      const dx = ax + col * k - bx;
      const d = Math.hypot(dx, dy);
      if (!best || d < best.d) best = { id: o.id, dx, dy, d };
    }
    if (!best) return false;
    const z = state.view.zoom;
    dragMoveBy(item.id, best.dx / z, best.dy / z);
    setParent(item.id, best.id);
    triggerLand();
    return true;
  };

  const attemptSnap = () => {
    const board = boardRef.current;
    const el = elRef.current;
    if (!board || !el) return;
    if (item.type === "trinket" && isLego(item.kind) && attemptLegoStack(board)) return;
    const boardRect = board.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    const anchorX = r.left + r.width / 2;
    const anchorBottom = r.bottom;

    const tops = Array.from(board.querySelectorAll<HTMLElement>("[data-shelf-top]"));
    let target: { id: string; topY: number } | null = null;
    for (const t of tops) {
      const tr = t.getBoundingClientRect();
      const within = anchorX >= tr.left - 10 && anchorX <= tr.right + 10;
      const nearY = anchorBottom >= tr.top - 60 && anchorBottom <= tr.bottom + 30;
      if (within && nearY) {
        target = { id: t.dataset.shelfTop!, topY: tr.top };
        break;
      }
    }

    if (target) {
      // rest the trinket's bottom on the shelf surface
      // emoji glyphs don't fill the bottom of their line-box, so the visible
      // trinket floats above the shelf — sink it down so the glyph sits flush.
      const isEmoji = item.type === "trinket" && item.kind !== "custom" && !isWashi(item.kind) && !isLego(item.kind);
      const overlap = isEmoji ? r.height * 0.13 : 0;
      const deltaY = target.topY - anchorBottom + overlap;
      // dragMoveBy so anything stacked on it (e.g. bricks) comes along
      const { zoom, panX, panY } = useBoard.getState().view;
      dragMoveBy(item.id, 0, deltaY / zoom);
      setParent(item.id, target.id);
      // make the snap obvious: a little drop-and-settle bounce…
      triggerLand();
      // …plus a soft sparkle "poof" where it landed (board coords)
      addPoof((anchorX - boardRect.left - panX) / zoom, (target.topY - boardRect.top - panY) / zoom);
    } else {
      setParent(item.id, null);
    }
  };

  const commonStyle: React.CSSProperties = {
    left: item.x,
    top: item.y,
    transform: `rotate(${item.rotation}deg) scale(${item.scale})`,
    transformOrigin: "center bottom",
    zIndex: item.z,
    // shadow-strength multiplier read by the trinket shadow filters
    ["--sh" as string]: item.shadow ?? DEFAULT_SHADOW,
  };

  if (item.type === "shelf") {
    const meta = ATTACHMENT_MAP[item.kind];
    const holds = meta ? meta.holds : true;
    const w = item.width ?? 220;
    return (
      <div
        ref={elRef}
        data-item={item.id}
        data-z={item.z}
        className={`item ${selected ? "selected" : ""}`}
        style={{ ...commonStyle, width: w }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onContextMenu={onCtx}
      >
        <AttachmentArt kind={item.kind} id={item.id} width={w} holds={holds} />
        {soleSelected && interactive && <TransformHandles item={item} elRef={elRef} />}
      </div>
    );
  }

  if (item.type === "book") {
    const title = item.text || "Untitled";
    const color = item.bookColor || "#8a5a44";
    const orient = item.orientation ?? "cover";
    return (
      <div
        ref={elRef}
        data-item={item.id}
        data-z={item.z}
        className={`item book-item ${selected ? "selected" : ""}`}
        style={commonStyle}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onContextMenu={onCtx}
        onClick={onBookClick}
        onDoubleClick={() => interactive && openEditModal(item.id)}
        title={item.link ? `${title} — double-click to edit, ⌘/Ctrl-click to open link` : `${title} — double-click to edit`}
      >
        <BookArt orientation={orient} title={title} color={color} src={item.src} />
        {item.link && (
          <span className="book-link-badge" aria-hidden="true">
            🔗
          </span>
        )}
        {soleSelected && interactive && <TransformHandles item={item} elRef={elRef} />}
      </div>
    );
  }

  if (item.type === "vinyl") {
    const title = item.text || "Untitled";
    const sleeveColor = item.bookColor || "#2f6d6a";
    const vinylColor = item.vinylColor || "#1a1a1a";
    return (
      <div
        ref={elRef}
        data-item={item.id}
        data-z={item.z}
        className={`item vinyl-item ${selected ? "selected" : ""}`}
        style={commonStyle}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onContextMenu={onCtx}
        onClick={(e) => {
          // plain click plays when viewing; ⌘/Ctrl-click plays while editing
          if (item.link && (!interactive || e.metaKey || e.ctrlKey)) onVinylPlay(e);
        }}
        onDoubleClick={() => interactive && openEditModal(item.id)}
        title={item.link ? `${title} — double-click to edit, click ▶ to play` : `${title} — double-click to edit`}
      >
        <VinylArt title={title} sleeveColor={sleeveColor} vinylColor={vinylColor} src={item.src} />
        {item.link && (
          <button
            className="vinyl-play"
            title="Play"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={onVinylPlay}
          >
            ▶
          </button>
        )}
        {soleSelected && interactive && <TransformHandles item={item} elRef={elRef} />}
      </div>
    );
  }

  if (item.type === "polaroid") {
    return (
      <div
        ref={elRef}
        data-item={item.id}
        data-z={item.z}
        className={`item polaroid-item ${selected ? "selected" : ""}`}
        style={commonStyle}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onContextMenu={onCtx}
        onDoubleClick={() => interactive && openEditModal(item.id)}
        title={`${item.text || "Polaroid"} — double-click to edit`}
      >
        <PolaroidArt src={item.src} caption={item.text} format={item.kind} />
        {soleSelected && interactive && <TransformHandles item={item} elRef={elRef} />}
      </div>
    );
  }

  if (item.type === "note") {
    const w = item.width ?? 150;
    const ns = NOTE_MAP[item.kind] ?? NOTES[0];
    return (
      <div
        ref={elRef}
        data-item={item.id}
        data-z={item.z}
        className={`item ${selected ? "selected" : ""}`}
        style={{ ...commonStyle, width: w, cursor: editing ? "text" : undefined }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onContextMenu={onCtx}
        onDoubleClick={() => {
          select(item.id);
          setEditing(item.id);
        }}
      >
        <div
          className={`note ${ns.lined ? "note-lined" : ""}`}
          style={{ width: w, background: ns.bg, color: ns.ink }}
        >
          {ns.tape && <span className="note-tape" />}
          {editing ? (
            <textarea
              autoFocus
              className="note-text note-edit"
              value={item.text ?? ""}
              placeholder="Type your note…"
              spellCheck={false}
              style={{ color: ns.ink }}
              ref={(el) => {
                if (el) {
                  el.style.height = "auto";
                  el.style.height = el.scrollHeight + "px";
                }
              }}
              onChange={(e) => {
                setText(item.id, e.target.value);
                e.target.style.height = "auto";
                e.target.style.height = e.target.scrollHeight + "px";
              }}
              onBlur={() => setEditing(null)}
              onPointerDown={(e) => e.stopPropagation()}
              onFocus={(e) => e.currentTarget.select()}
            />
          ) : (
            <div className="note-text">
              {item.text?.trim() ? item.text : "Double-click to edit"}
            </div>
          )}
        </div>
        {soleSelected && interactive && !editing && (
          <TransformHandles item={item} elRef={elRef} />
        )}
      </div>
    );
  }

  // trinket
  return (
    <div
      ref={elRef}
      data-item={item.id}
      data-z={item.z}
      className={`item ${selected ? "selected" : ""}`}
      style={commonStyle}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onContextMenu={onCtx}
      title={item.label}
    >
      {isWashi(item.kind) ? (
        <WashiTape kind={item.kind} />
      ) : (
        <span className={`trinket-plush ${landed ? "land-bounce" : ""}`}>
          {item.kind === "custom" && item.src ? (
            <img
              src={item.src}
              alt={item.label}
              draggable={false}
              style={{ height: EMOJI_BASE * 1.4, width: "auto", display: "block", pointerEvents: "none" }}
            />
          ) : isLego(item.kind) ? (
            <LegoPiece kind={item.kind} />
          ) : isAlnum(item.kind) ? (
            <span className="alnum-glyph" style={{ fontSize: EMOJI_BASE }}>
              {item.kind}
            </span>
          ) : (
            <span className="emoji" style={{ fontSize: EMOJI_BASE }}>
              {item.kind}
            </span>
          )}
        </span>
      )}
      {soleSelected && interactive && <TransformHandles item={item} elRef={elRef} />}
    </div>
  );
}
