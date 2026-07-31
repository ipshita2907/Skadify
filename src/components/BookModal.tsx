import { useState } from "react";
import { useBoard } from "../lib/store";
import { BookArt } from "./Item";
import type { BoardItem, BookOrientation } from "../types";

const BOOK_COLORS = [
  "#8a5a44",
  "#b5613f",
  "#7a6a3a",
  "#3f6d5a",
  "#4a5a86",
  "#5a4a86",
  "#8a4a5a",
  "#3a3f4a",
];

const ORIENTS: { id: BookOrientation; label: string }[] = [
  { id: "cover", label: "Cover" },
  { id: "angled", label: "Angled" },
  { id: "spine", label: "Spine" },
];

/** Create or edit a book: title-on-cover or an uploaded cover, an orientation, and an optional link.
 *  Pass `item` to edit an existing book on the board (double-click). */
export function BookModal({ item, onClose }: { item?: BoardItem; onClose: () => void }) {
  const addBook = useBoard((s) => s.addBook);
  const updateItem = useBoard((s) => s.updateItem);
  const editing = !!item;
  const [title, setTitle] = useState(item?.text ?? "");
  const [src, setSrc] = useState<string | undefined>(item?.src);
  const [link, setLink] = useState(item?.link ?? "");
  const [color, setColor] = useState(item?.bookColor ?? BOOK_COLORS[0]);
  const [orientation, setOrientation] = useState<BookOrientation>(item?.orientation ?? "cover");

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
        orientation,
        bookColor: color,
      });
    } else {
      addBook({
        title: title.trim() || "Untitled",
        src,
        link: link.trim() || undefined,
        orientation,
        color,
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
      <div className="card w-full max-w-[470px] p-6" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between mb-1">
          <h2 className="font-display text-[22px] font-bold">{editing ? "Edit book 📚" : "Add a book 📚"}</h2>
          <button className="chip" onClick={onClose}>✕</button>
        </div>
        <p className="text-[13px] mb-4" style={{ color: "var(--muted)" }}>
          Type a title (it prints on the cover) or upload a cover, choose how it sits, and add a link.
        </p>

        <div className="flex gap-4">
          {/* live preview */}
          <div
            className="shrink-0 grid place-items-center rounded-2xl"
            style={{ background: "var(--bg)", width: 150, minHeight: 176 }}
          >
            <BookArt orientation={orientation} title={title || "Book title"} color={color} src={src} />
          </div>

          {/* form */}
          <div className="flex-1 flex flex-col gap-3 min-w-0">
            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-bold uppercase" style={{ color: "var(--muted)" }}>Title</span>
              <input
                className="field px-3 py-2 font-semibold"
                value={title}
                placeholder="Book title"
                onChange={(e) => setTitle(e.target.value)}
                autoFocus
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-bold uppercase" style={{ color: "var(--muted)" }}>Link (optional)</span>
              <input
                className="field px-3 py-2 text-[13px]"
                value={link}
                placeholder="https://…"
                onChange={(e) => setLink(e.target.value)}
              />
            </label>

            <div className="flex flex-col gap-1.5">
              <span className="text-[11px] font-bold uppercase" style={{ color: "var(--muted)" }}>Cover</span>
              <div className="flex items-center gap-1.5 flex-wrap">
                {BOOK_COLORS.map((c) => (
                  <button
                    key={c}
                    className="w-6 h-6 rounded-full border-2"
                    style={{ background: c, borderColor: !src && color === c ? "var(--ink)" : "rgba(0,0,0,0.12)" }}
                    onClick={() => { setColor(c); setSrc(undefined); }}
                    title="Cover color"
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
              <span className="text-[11px] font-bold uppercase" style={{ color: "var(--muted)" }}>Orientation</span>
              <div className="flex gap-1.5">
                {ORIENTS.map((o) => (
                  <button
                    key={o.id}
                    className={`chip flex-1 justify-center ${orientation === o.id ? "active" : ""}`}
                    onClick={() => setOrientation(o.id)}
                  >
                    {o.label}
                  </button>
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
