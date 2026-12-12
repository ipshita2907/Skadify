import { useState } from "react";
import { useBoard } from "../lib/store";
import { PolaroidArt, POLAROID_FORMATS } from "./Item";
import type { BoardItem } from "../types";

/** Downscale an uploaded photo so boards (localStorage / share links) stay small. */
function loadPhoto(file: File, max = 900): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onerror = reject;
    r.onload = () => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const k = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.round(img.width * k);
        c.height = Math.round(img.height * k);
        c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL("image/jpeg", 0.85));
      };
      img.src = r.result as string;
    };
    r.readAsDataURL(file);
  });
}

/** Upload one or more photos and print them as polaroids (mini / square / wide). */
export function PolaroidModal({ item, onClose }: { item?: BoardItem; onClose: () => void }) {
  const addPolaroid = useBoard((s) => s.addPolaroid);
  const updateItem = useBoard((s) => s.updateItem);
  const editing = !!item;
  const [photos, setPhotos] = useState<string[]>(item?.src ? [item.src] : []);
  const [caption, setCaption] = useState(item?.text ?? "");
  const [format, setFormat] = useState(item?.kind && POLAROID_FORMATS[item.kind] ? item.kind : "square");

  const onFiles = async (files: FileList) => {
    const list = Array.from(files).filter((f) => f.type.startsWith("image/"));
    const urls = await Promise.all(list.map((f) => loadPhoto(f)));
    setPhotos((p) => (editing ? urls.slice(0, 1) : [...p, ...urls]));
  };

  const save = () => {
    if (!photos.length) return;
    if (item) {
      updateItem(item.id, { src: photos[0], text: caption.trim() || undefined, kind: format });
    } else {
      photos.forEach((src) => addPolaroid({ src, caption: caption.trim(), format }));
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[60] grid place-items-center p-4"
      style={{ background: "rgba(40,30,20,0.45)" }}
      onClick={onClose}
    >
      <div className="card w-full max-w-[520px] p-6" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between mb-1">
          <h2 className="font-display text-[22px] font-bold">{editing ? "Edit polaroid 📸" : "Add polaroids 📸"}</h2>
          <button className="chip" onClick={onClose}>✕</button>
        </div>
        <p className="text-[13px] mb-4" style={{ color: "var(--muted)" }}>
          Upload {editing ? "a photo" : "one or more photos"}, pick a size, and add a caption.
        </p>

        <div className="flex gap-4">
          {/* live preview */}
          <div
            className="shrink-0 grid place-items-center rounded-2xl"
            style={{ background: "var(--bg)", width: 200, minHeight: 190 }}
          >
            <div style={{ transform: "rotate(-3deg)" }}>
              <PolaroidArt src={photos[0]} caption={caption} format={format} />
            </div>
          </div>

          <div className="flex-1 flex flex-col gap-3 min-w-0">
            <div className="flex flex-col gap-1.5">
              <span className="text-[11px] font-bold uppercase" style={{ color: "var(--muted)" }}>Photo{editing ? "" : "s"}</span>
              <div className="flex items-center gap-1.5 flex-wrap">
                <label className="chip cursor-pointer">
                  🖼️ {photos.length ? (editing ? "Change" : "Add more") : "Upload"}
                  <input
                    type="file"
                    accept="image/*"
                    multiple={!editing}
                    hidden
                    onChange={(e) => {
                      if (e.target.files?.length) onFiles(e.target.files);
                      e.currentTarget.value = "";
                    }}
                  />
                </label>
                {!editing && photos.length > 0 && (
                  <button className="chip" onClick={() => setPhotos([])}>Clear</button>
                )}
              </div>
              {!editing && photos.length > 1 && (
                <div className="flex gap-1.5 flex-wrap">
                  {photos.map((p, i) => (
                    <button
                      key={i}
                      className="relative w-9 h-9 rounded overflow-hidden border"
                      style={{ borderColor: "var(--line)" }}
                      title="Remove"
                      onClick={() => setPhotos((ps) => ps.filter((_, j) => j !== i))}
                    >
                      <img src={p} alt="" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-[11px] font-bold uppercase" style={{ color: "var(--muted)" }}>Size</span>
              <div className="flex gap-1.5 flex-wrap">
                {Object.entries(POLAROID_FORMATS).map(([id, f]) => (
                  <button
                    key={id}
                    className="chip"
                    style={format === id ? { background: "var(--ink)", color: "var(--card)" } : undefined}
                    onClick={() => setFormat(id)}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-bold uppercase" style={{ color: "var(--muted)" }}>Caption</span>
              <input
                className="field px-3 py-2 font-semibold"
                value={caption}
                maxLength={40}
                placeholder="summer '26 ☀️"
                onChange={(e) => setCaption(e.target.value)}
              />
            </label>
          </div>
        </div>

        <div className="flex gap-2 mt-5">
          <button className="btn btn-ghost flex-1 justify-center" onClick={onClose}>Cancel</button>
          <button
            className="btn btn-primary flex-1 justify-center"
            disabled={!photos.length}
            style={!photos.length ? { opacity: 0.5, cursor: "not-allowed" } : undefined}
            onClick={save}
          >
            {editing ? "Save changes" : photos.length > 1 ? `Add ${photos.length} to board` : "Add to board"}
          </button>
        </div>
      </div>
    </div>
  );
}
