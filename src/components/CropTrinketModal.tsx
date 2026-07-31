import { useRef, useState } from "react";
import { useBoard, type CustomTrinket } from "../lib/store";

type Rect = { x: number; y: number; w: number; h: number };
type Corner = "tl" | "tr" | "bl" | "br";

const MAX_W = 380;
const MAX_H = 340;
const MIN = 28; // smallest crop, in displayed px

/** Crop a "Made by you" trinket: drag the box to move, drag a corner to resize. */
export function CropTrinketModal({
  trinket,
  onClose,
}: {
  trinket: CustomTrinket;
  onClose: () => void;
}) {
  const updateCustom = useBoard((s) => s.updateCustom);
  const imgRef = useRef<HTMLImageElement>(null);

  // displayed size of the image (set on load) and the current crop rect
  const [disp, setDisp] = useState<{ w: number; h: number } | null>(null);
  const [crop, setCrop] = useState<Rect | null>(null);
  const drag = useRef<
    | { mode: "move"; sx: number; sy: number; rect: Rect }
    | { mode: "resize"; corner: Corner; sx: number; sy: number; rect: Rect }
    | null
  >(null);

  const onImgLoad = () => {
    const img = imgRef.current;
    if (!img) return;
    const nw = img.naturalWidth || 1;
    const nh = img.naturalHeight || 1;
    const scale = Math.min(MAX_W / nw, MAX_H / nh, 1);
    const w = Math.round(nw * scale);
    const h = Math.round(nh * scale);
    setDisp({ w, h });
    // start with a centered inset crop
    const inset = 0.12;
    setCrop({
      x: Math.round(w * inset),
      y: Math.round(h * inset),
      w: Math.round(w * (1 - inset * 2)),
      h: Math.round(h * (1 - inset * 2)),
    });
  };

  const clampRect = (r: Rect): Rect => {
    if (!disp) return r;
    let { x, y, w, h } = r;
    w = Math.max(MIN, Math.min(w, disp.w));
    h = Math.max(MIN, Math.min(h, disp.h));
    x = Math.max(0, Math.min(x, disp.w - w));
    y = Math.max(0, Math.min(y, disp.h - h));
    return { x, y, w, h };
  };

  const startMove = (e: React.PointerEvent) => {
    if (!crop) return;
    e.preventDefault();
    e.stopPropagation();
    drag.current = { mode: "move", sx: e.clientX, sy: e.clientY, rect: crop };
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
  };

  const startResize = (corner: Corner) => (e: React.PointerEvent) => {
    if (!crop) return;
    e.preventDefault();
    e.stopPropagation();
    drag.current = { mode: "resize", corner, sx: e.clientX, sy: e.clientY, rect: crop };
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
  };

  const onMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.sx;
    const dy = e.clientY - d.sy;
    const r = d.rect;
    if (d.mode === "move") {
      setCrop(clampRect({ ...r, x: r.x + dx, y: r.y + dy }));
      return;
    }
    // resize: keep the opposite edge anchored
    let { x, y, w, h } = r;
    if (d.corner === "br") {
      w = r.w + dx;
      h = r.h + dy;
    } else if (d.corner === "bl") {
      x = r.x + dx;
      w = r.w - dx;
      h = r.h + dy;
    } else if (d.corner === "tr") {
      y = r.y + dy;
      w = r.w + dx;
      h = r.h - dy;
    } else {
      x = r.x + dx;
      y = r.y + dy;
      w = r.w - dx;
      h = r.h - dy;
    }
    // prevent inversion, then clamp
    if (w < MIN) {
      if (d.corner === "bl" || d.corner === "tl") x = r.x + r.w - MIN;
      w = MIN;
    }
    if (h < MIN) {
      if (d.corner === "tl" || d.corner === "tr") y = r.y + r.h - MIN;
      h = MIN;
    }
    setCrop(clampRect({ x, y, w, h }));
  };

  const endDrag = (e: React.PointerEvent) => {
    drag.current = null;
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
  };

  const apply = () => {
    const img = imgRef.current;
    if (!img || !crop || !disp) return;
    const scale = (img.naturalWidth || 1) / disp.w; // displayed → natural
    const sw = Math.max(1, Math.round(crop.w * scale));
    const sh = Math.max(1, Math.round(crop.h * scale));
    const canvas = document.createElement("canvas");
    canvas.width = sw;
    canvas.height = sh;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(img, crop.x * scale, crop.y * scale, sw, sh, 0, 0, sw, sh);
    updateCustom(trinket.id, canvas.toDataURL("image/png"));
    onClose();
  };

  const corners: { c: Corner; s: React.CSSProperties; cur: string }[] = [
    { c: "tl", s: { left: -7, top: -7 }, cur: "nwse-resize" },
    { c: "tr", s: { right: -7, top: -7 }, cur: "nesw-resize" },
    { c: "bl", s: { left: -7, bottom: -7 }, cur: "nesw-resize" },
    { c: "br", s: { right: -7, bottom: -7 }, cur: "nwse-resize" },
  ];

  return (
    <div
      className="fixed inset-0 z-[60] grid place-items-center p-4"
      style={{ background: "rgba(40,30,20,0.45)" }}
      onClick={onClose}
    >
      <div className="card w-full max-w-[440px] p-6" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between mb-1">
          <h2 className="font-display text-[22px] font-bold">Crop trinket ✂️</h2>
          <button className="chip" onClick={onClose}>✕</button>
        </div>
        <p className="text-[13px] mb-4" style={{ color: "var(--muted)" }}>
          Drag the box to move it, or drag a corner to resize. Everything outside the
          box is trimmed away.
        </p>

        <div className="rounded-2xl grid place-items-center p-4" style={{ background: "var(--bg)" }}>
          <div
            className="relative select-none"
            style={{ width: disp?.w, height: disp?.h, touchAction: "none" }}
          >
            <img
              ref={imgRef}
              src={trinket.src}
              alt={trinket.label}
              draggable={false}
              onLoad={onImgLoad}
              style={{ width: disp?.w, height: disp?.h, display: "block", pointerEvents: "none" }}
            />
            {crop && disp && (
              <div
                className="absolute"
                style={{
                  left: crop.x,
                  top: crop.y,
                  width: crop.w,
                  height: crop.h,
                  boxShadow: "0 0 0 9999px rgba(30,22,14,0.55)",
                  outline: "2px solid #fff",
                  cursor: "move",
                }}
                onPointerDown={startMove}
                onPointerMove={onMove}
                onPointerUp={endDrag}
              >
                {/* rule-of-thirds guides */}
                <div className="absolute inset-0" style={{ pointerEvents: "none" }}>
                  <div style={{ position: "absolute", left: "33.3%", top: 0, bottom: 0, width: 1, background: "rgba(255,255,255,0.4)" }} />
                  <div style={{ position: "absolute", left: "66.6%", top: 0, bottom: 0, width: 1, background: "rgba(255,255,255,0.4)" }} />
                  <div style={{ position: "absolute", top: "33.3%", left: 0, right: 0, height: 1, background: "rgba(255,255,255,0.4)" }} />
                  <div style={{ position: "absolute", top: "66.6%", left: 0, right: 0, height: 1, background: "rgba(255,255,255,0.4)" }} />
                </div>
                {corners.map((k) => (
                  <span
                    key={k.c}
                    className="absolute"
                    style={{
                      width: 14,
                      height: 14,
                      borderRadius: 4,
                      background: "#fff",
                      border: "2px solid var(--accent)",
                      boxShadow: "0 1px 4px rgba(0,0,0,0.3)",
                      cursor: k.cur,
                      touchAction: "none",
                      ...k.s,
                    }}
                    onPointerDown={startResize(k.c)}
                    onPointerMove={onMove}
                    onPointerUp={endDrag}
                  />
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex gap-2 mt-4">
          <button className="btn btn-ghost flex-1 justify-center" onClick={onClose}>
            Cancel
          </button>
          <button className="btn btn-primary flex-1 justify-center" onClick={apply}>
            Apply crop
          </button>
        </div>
      </div>
    </div>
  );
}
