import { useState } from "react";
import { useBoard } from "../lib/store";
import { VinylArt } from "./Item";
import type { BoardItem } from "../types";

// album sleeve colors (used behind title text or as a fallback for no cover)
const SLEEVE_COLORS = [
  "#2f6d6a",
  "#b5613f",
  "#3a5a86",
  "#7a4a86",
  "#8a4a5a",
  "#c9a23f",
  "#3a3f4a",
  "#5a7a3a",
];

// the record disc — classic black plus a range of "colored vinyl"
const VINYL_COLORS = [
  "#1a1a1a",
  "#c0392b",
  "#2c6fb5",
  "#e0b53f",
  "#3a8a5a",
  "#c15a92",
  "#7a52c0",
  "#e8e2d4",
];

/** Add a vinyl record: title-on-sleeve or an uploaded cover, sleeve + disc
 *  colors, and a music link (Spotify / Apple Music / YouTube / …). */
export function MusicModal({ item, onClose }: { item?: BoardItem; onClose: () => void }) {
  const addVinyl = useBoard((s) => s.addVinyl);
  const updateItem = useBoard((s) => s.updateItem);
  const editing = !!item;
  const [title, setTitle] = useState(item?.text ?? "");
  const [src, setSrc] = useState<string | undefined>(item?.src);
  const [link, setLink] = useState(item?.link ?? "");
  const [sleeveColor, setSleeveColor] = useState(item?.bookColor ?? SLEEVE_COLORS[0]);
  const [vinylColor, setVinylColor] = useState(item?.vinylColor ?? VINYL_COLORS[0]);

  const onFile = (file: File) => {
    const r = new FileReader();
    r.onload = () => setSrc(r.result as string);
    r.readAsDataURL(file);
  };

  const add = () => {
    if (item) {
      updateItem(item.id, {
        text: title.trim() || "Untitled",
        src,
        link: link.trim() || undefined,
        bookColor: sleeveColor,
        vinylColor,
      });
    } else {
      addVinyl({
        title: title.trim() || "Untitled",
        src,
        link: link.trim() || undefined,
        sleeveColor,
        vinylColor,
      });
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[60] grid place-items-center p-4"
      style={{ background: "rgba(40,30,20,0.45)" }}
      onClick={onClose}
    >
      <div className="card w-full max-w-[480px] p-6" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between mb-1">
          <h2 className="font-display text-[22px] font-bold">{editing ? "Edit record 💿" : "Add a record 💿"}</h2>
          <button className="chip" onClick={onClose}>✕</button>
        </div>
        <p className="text-[13px] mb-4" style={{ color: "var(--muted)" }}>
          Type an album/song title (it prints on the sleeve) or upload a cover, pick the
          sleeve and vinyl colors, and paste a music link to play it.
        </p>

        <div className="flex gap-4">
          {/* live preview */}
          <div
            className="shrink-0 grid place-items-center rounded-2xl"
            style={{ background: "var(--bg)", width: 172, minHeight: 176 }}
          >
            <VinylArt
              title={title || "Album title"}
              sleeveColor={sleeveColor}
              vinylColor={vinylColor}
              src={src}
            />
          </div>

          {/* form */}
          <div className="flex-1 flex flex-col gap-3 min-w-0">
            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-bold uppercase" style={{ color: "var(--muted)" }}>Title</span>
              <input
                className="field px-3 py-2 font-semibold"
                value={title}
                placeholder="Album or song"
                onChange={(e) => setTitle(e.target.value)}
                autoFocus
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-bold uppercase" style={{ color: "var(--muted)" }}>Music link</span>
              <input
                className="field px-3 py-2 text-[13px]"
                value={link}
                placeholder="Spotify / Apple Music / YouTube…"
                onChange={(e) => setLink(e.target.value)}
              />
            </label>

            <div className="flex flex-col gap-1.5">
              <span className="text-[11px] font-bold uppercase" style={{ color: "var(--muted)" }}>Cover</span>
              <div className="flex items-center gap-1.5 flex-wrap">
                {SLEEVE_COLORS.map((c) => (
                  <button
                    key={c}
                    className="w-6 h-6 rounded-full border-2"
                    style={{ background: c, borderColor: !src && sleeveColor === c ? "var(--ink)" : "rgba(0,0,0,0.12)" }}
                    onClick={() => { setSleeveColor(c); setSrc(undefined); }}
                    title="Sleeve color"
                  />
                ))}
                <label className="chip cursor-pointer">
                  🖼️ {src ? "Change" : "Upload"}
                  <input
                    type="file"
                    accept="image/*"
                    hidden
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) onFile(f);
                      e.currentTarget.value = "";
                    }}
                  />
                </label>
                {src && (
                  <button className="chip" onClick={() => setSrc(undefined)}>Remove</button>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-[11px] font-bold uppercase" style={{ color: "var(--muted)" }}>Vinyl</span>
              <div className="flex items-center gap-1.5 flex-wrap">
                {VINYL_COLORS.map((c) => (
                  <button
                    key={c}
                    className="w-6 h-6 rounded-full border-2"
                    style={{ background: c, borderColor: vinylColor === c ? "var(--ink)" : "rgba(0,0,0,0.12)" }}
                    onClick={() => setVinylColor(c)}
                    title="Vinyl color"
                  />
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="flex gap-2 mt-5">
          <button className="btn btn-ghost flex-1 justify-center" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary flex-1 justify-center" onClick={add}>{editing ? "Save changes" : "Add to board"}</button>
        </div>
      </div>
    </div>
  );
}
