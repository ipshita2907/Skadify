import { forwardRef, useRef, useState } from "react";
import { useBoard } from "../lib/store";
import { BOARD_COLORS } from "../data/catalog";
import { Item } from "./Item";
import { ContextMenu } from "./ContextMenu";

const SPARK_COLORS = ["#ffffff", "#ff9e86", "#c9b2f2", "#93e7cb", "#ffe486"];

const HEX_RE = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

/** pick a peg-hole tint that reads on a given hex fill */
function holeForHex(hex: string): string {
  let h = hex.replace("#", "");
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.6 ? "rgba(60,70,110,0.22)" : "rgba(255,255,255,0.32)";
}

function Poof({ x, y }: { x: number; y: number }) {
  const sparks = Array.from({ length: 11 }, (_, i) => {
    const ang = (i / 11) * Math.PI * 2;
    const r = 20 + (i % 3) * 8;
    return {
      dx: Math.cos(ang) * r,
      dy: Math.sin(ang) * r - 10, // bias upward
      color: SPARK_COLORS[i % SPARK_COLORS.length],
      delay: (i % 4) * 0.03,
    };
  });
  return (
    <div className="poof" style={{ left: x, top: y }} aria-hidden="true">
      {sparks.map((s, i) => (
        <span
          key={i}
          className="poof-spark"
          style={
            {
              "--dx": `${s.dx}px`,
              "--dy": `${s.dy}px`,
              "--sp": s.color,
              animationDelay: `${s.delay}s`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}

export const Pegboard = forwardRef<
  HTMLDivElement,
  { interactive?: boolean; showCaption?: boolean; boardRef: React.RefObject<HTMLDivElement> }
>(function Pegboard({ interactive = true, showCaption = true, boardRef }, _ref) {
  const items = useBoard((s) => s.items);
  const boardColor = useBoard((s) => s.boardColor);
  const title = useBoard((s) => s.title);
  const author = useBoard((s) => s.author);
  const select = useBoard((s) => s.select);
  const setSelection = useBoard((s) => s.setSelection);
  const poofs = useBoard((s) => s.poofs);
  const captionPos = useBoard((s) => s.captionPos);
  const setCaptionPos = useBoard((s) => s.setCaptionPos);
  const boardImage = useBoard((s) => s.boardImage);

  // right-click context menu for a selected item
  const [ctxMenu, setCtxMenu] = useState<{ x: number; y: number; id: string } | null>(null);
  const openContext = (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    setCtxMenu({ x: e.clientX, y: e.clientY, id });
  };

  // marquee (rubber-band) selection — drag on empty board to select everything inside
  const [marquee, setMarquee] = useState<{ x0: number; y0: number; x1: number; y1: number } | null>(null);
  const marqueeRef = useRef<{ x0: number; y0: number; additive: boolean; base: string[] } | null>(null);

  const onBoardPointerDown = (e: React.PointerEvent) => {
    if (!interactive) return;
    if (e.button !== 0) return;
    // ignore clicks that landed on an item, the caption, or a control
    if ((e.target as HTMLElement).closest("[data-item]")) return;
    const base = e.shiftKey ? useBoard.getState().selectedIds : [];
    if (!e.shiftKey) select(null);
    marqueeRef.current = { x0: e.clientX, y0: e.clientY, additive: e.shiftKey, base };
    setMarquee({ x0: e.clientX, y0: e.clientY, x1: e.clientX, y1: e.clientY });
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
  };
  const onBoardPointerMove = (e: React.PointerEvent) => {
    if (!marqueeRef.current) return;
    const m = marqueeRef.current;
    setMarquee({ x0: m.x0, y0: m.y0, x1: e.clientX, y1: e.clientY });
    // live-select what's inside the band
    const rect = {
      left: Math.min(m.x0, e.clientX),
      top: Math.min(m.y0, e.clientY),
      right: Math.max(m.x0, e.clientX),
      bottom: Math.max(m.y0, e.clientY),
    };
    const hit = new Set(m.base);
    const board = boardRef.current;
    board?.querySelectorAll<HTMLElement>("[data-item]").forEach((el) => {
      const r = el.getBoundingClientRect();
      const overlaps = !(r.right < rect.left || r.left > rect.right || r.bottom < rect.top || r.top > rect.bottom);
      if (overlaps && el.dataset.item) hit.add(el.dataset.item);
    });
    setSelection([...hit]);
  };
  const onBoardPointerUp = (e: React.PointerEvent) => {
    if (!marqueeRef.current) return;
    marqueeRef.current = null;
    setMarquee(null);
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
  };

  // resolve the board fill: preset mood, custom hex, or image
  const preset = BOARD_COLORS.find((b) => b.name === boardColor);
  const isHex = HEX_RE.test(boardColor);
  const board = preset ? preset.board : isHex ? boardColor : BOARD_COLORS[0].board;
  const board2 = preset ? preset.board2 : isHex ? boardColor : BOARD_COLORS[0].board2;
  const hole = preset ? preset.hole : isHex ? holeForHex(boardColor) : boardImage ? "rgba(255,255,255,0.32)" : BOARD_COLORS[0].hole;

  // --- draggable title plaque ---
  const capRef = useRef<HTMLDivElement>(null);
  const capDrag = useRef<{ lx: number; ly: number } | null>(null);

  const onCapDown = (e: React.PointerEvent) => {
    if (!interactive) return;
    e.stopPropagation();
    const board = boardRef.current;
    // first drag: seed the position from where it currently renders
    if (!useBoard.getState().captionPos && capRef.current && board) {
      const br = board.getBoundingClientRect();
      const r = capRef.current.getBoundingClientRect();
      setCaptionPos({ x: r.left + r.width / 2 - br.left, y: r.top - br.top });
    }
    capDrag.current = { lx: e.clientX, ly: e.clientY };
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
  };
  const onCapMove = (e: React.PointerEvent) => {
    if (!capDrag.current) return;
    const dx = e.clientX - capDrag.current.lx;
    const dy = e.clientY - capDrag.current.ly;
    capDrag.current.lx = e.clientX;
    capDrag.current.ly = e.clientY;
    const cur = useBoard.getState().captionPos;
    if (!cur) return;
    const board = boardRef.current;
    const el = capRef.current;
    let nx = cur.x + dx;
    let ny = cur.y + dy;
    if (board && el) {
      const bw = board.clientWidth;
      const bh = board.clientHeight;
      const hw = el.offsetWidth / 2;
      nx = Math.max(hw + 6, Math.min(bw - hw - 6, nx));
      ny = Math.max(6, Math.min(bh - el.offsetHeight - 6, ny));
    }
    setCaptionPos({ x: nx, y: ny });
  };
  const onCapUp = (e: React.PointerEvent) => {
    capDrag.current = null;
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
  };

  return (
    <div
      ref={boardRef}
      className="pegboard board-frame relative w-full h-full overflow-hidden rounded-[34px]"
      style={
        {
          "--board": board,
          "--board-2": board2,
          "--hole": hole,
        } as React.CSSProperties
      }
      onPointerDown={onBoardPointerDown}
      onPointerMove={onBoardPointerMove}
      onPointerUp={onBoardPointerUp}
    >
      {/* plain fill: custom image, or the color gradient */}
      {boardImage ? (
        <div className="board-fill" style={{ backgroundImage: `url(${boardImage})` }} />
      ) : (
        <div className="board-fill board-fill-gradient" />
      )}
      <div className="peg-holes" />

      {/* rubber-band selection rectangle */}
      {marquee && boardRef.current && (() => {
        const br = boardRef.current.getBoundingClientRect();
        return (
          <div
            className="marquee"
            style={{
              left: Math.min(marquee.x0, marquee.x1) - br.left,
              top: Math.min(marquee.y0, marquee.y1) - br.top,
              width: Math.abs(marquee.x1 - marquee.x0),
              height: Math.abs(marquee.y1 - marquee.y0),
            }}
          />
        );
      })()}

      {/* --- placed items --- */}
      {items.map((item) => (
        <Item
          key={item.id}
          item={item}
          boardRef={boardRef}
          interactive={interactive}
          onContext={interactive ? openContext : undefined}
        />
      ))}

      {ctxMenu && (
        <ContextMenu
          x={ctxMenu.x}
          y={ctxMenu.y}
          itemId={ctxMenu.id}
          onClose={() => setCtxMenu(null)}
        />
      )}

      {/* --- signature poofs --- */}
      {poofs.map((p) => (
        <Poof key={p.id} x={p.x} y={p.y} />
      ))}

      {showCaption && (title || author) && (
        <div
          ref={capRef}
          className={`flex items-center gap-3 px-5 py-2.5 rounded-[12px] absolute select-none ${
            captionPos ? "" : "left-1/2 -translate-x-1/2 bottom-5"
          }`}
          style={{
            ...(captionPos ? { left: captionPos.x, top: captionPos.y, transform: "translateX(-50%)" } : {}),
            background: "var(--card)",
            boxShadow: "0 12px 26px -12px rgba(70,105,175,0.6)",
            zIndex: 6,
            pointerEvents: interactive ? "auto" : "none",
            cursor: interactive ? "grab" : "default",
            touchAction: "none",
          }}
          title={interactive ? "Drag to reposition" : undefined}
          onPointerDown={onCapDown}
          onPointerMove={onCapMove}
          onPointerUp={onCapUp}
        >
          <span className="font-display font-bold text-[15px]">{title || "Untitled"}</span>
          {author && <span className="text-[13px]" style={{ color: "var(--muted)" }}>by {author}</span>}
        </div>
      )}
    </div>
  );
});
