import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useBoard } from "../lib/store";
import { BOARD_COLORS } from "../data/catalog";
import { exportPNG, exportJPG, exportPDF, exportGIF, makeThumbnail, withExportView } from "../lib/export";
import { encodeBoard, publishBoard } from "../lib/share";
import { Logo } from "./Logo";

export function Toolbar({ boardRef }: { boardRef: React.RefObject<HTMLDivElement> }) {
  const nav = useNavigate();
  const title = useBoard((s) => s.title);
  const setTitle = useBoard((s) => s.setTitle);
  const author = useBoard((s) => s.author);
  const setAuthor = useBoard((s) => s.setAuthor);
  const boardColor = useBoard((s) => s.boardColor);
  const setBoardColor = useBoard((s) => s.setBoardColor);
  const boardImage = useBoard((s) => s.boardImage);
  const setBoardImage = useBoard((s) => s.setBoardImage);
  const undo = useBoard((s) => s.undo);
  const redo = useBoard((s) => s.redo);
  const clearBoard = useBoard((s) => s.clearBoard);
  const canUndo = useBoard((s) => s.past.length > 0);
  const canRedo = useBoard((s) => s.future.length > 0);

  const [menu, setMenu] = useState<null | "color" | "share">(null);
  const [toast, setToast] = useState<string | null>(null);
  const [gifP, setGifP] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  const notify = (m: string) => {
    setToast(m);
    setTimeout(() => setToast(null), 2600);
  };

  const state = () => useBoard.getState();
  const name = () => (title || "pegboard").replace(/[^\w-]+/g, "_").toLowerCase();

  const run = async (fn: () => Promise<void>) => {
    if (!boardRef.current) return;
    setBusy(true);
    try {
      await withExportView(boardRef.current, fn);
    } catch (e) {
      console.error(e);
      notify("Something went wrong exporting.");
    } finally {
      setBusy(false);
      setMenu(null);
    }
  };

  const doShareLink = async () => {
    const hash = encodeBoard({
      title: state().title,
      author: state().author,
      boardColor: state().boardColor,
      items: state().items,
      captionPos: state().captionPos,
    });
    const url = `${location.origin}/?board=${hash}`;
    try {
      await navigator.clipboard.writeText(url);
      notify("Share link copied to clipboard!");
    } catch {
      notify(url);
    }
    setMenu(null);
  };

  const doPublish = async () => {
    if (!boardRef.current) return;
    setBusy(true);
    try {
      const node = boardRef.current;
      const thumb = await withExportView(node, () => makeThumbnail(node));
      const { id } = await publishBoard(
        {
          title: state().title,
          author: state().author,
          boardColor: state().boardColor,
          items: state().items,
          captionPos: state().captionPos,
        },
        thumb
      );
      const url = `${location.origin}/b/${id}`;
      try {
        await navigator.clipboard.writeText(url);
      } catch { /* ignore */ }
      notify("Published to the gallery! Link copied.");
      setTimeout(() => nav(`/b/${id}`), 900);
    } catch (e) {
      console.error(e);
      notify("Couldn't publish. Is the server running?");
    } finally {
      setBusy(false);
      setMenu(null);
    }
  };

  const isHex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(boardColor);
  const swatch = (BOARD_COLORS.find((b) => b.name === boardColor)?.board) ?? (isHex ? boardColor : BOARD_COLORS[0].board);

  const onBoardImageFile = (file: File) => {
    const r = new FileReader();
    r.onload = () => {
      setBoardImage(r.result as string);
      setMenu(null);
    };
    r.readAsDataURL(file);
  };

  return (
    <header className="glass flex items-center gap-2 px-3 sm:px-4 py-2.5 border-b relative z-40 flex-wrap"
      style={{ borderColor: "var(--line)" }}>
      <Link to="/" className="font-display font-bold text-[18px] flex items-center gap-2 mr-1">
        <Logo />
        <span className="hidden sm:inline">Skadify</span>
      </Link>

      <input
        className="field px-2.5 py-1.5 font-bold text-[15px] min-w-0 flex-1 max-w-[220px]"
        value={title}
        placeholder="Name your board"
        onChange={(e) => setTitle(e.target.value)}
      />
      <input
        className="field px-2.5 py-1.5 text-[13px] w-[110px] hidden sm:block"
        value={author}
        placeholder="your name"
        onChange={(e) => setAuthor(e.target.value)}
      />

      <div className="flex-1" />

      {/* undo / redo */}
      <button className="btn btn-ghost !px-3" onClick={undo} disabled={!canUndo} title="Undo" style={{ opacity: canUndo ? 1 : 0.4 }}>↩︎</button>
      <button className="btn btn-ghost !px-3" onClick={redo} disabled={!canRedo} title="Redo" style={{ opacity: canRedo ? 1 : 0.4 }}>↪︎</button>

      {/* board background */}
      <div className="relative">
        <button className="btn btn-ghost !px-3" onClick={() => setMenu(menu === "color" ? null : "color")} title="Board background">
          <span
            className="inline-block w-4 h-4 rounded-full border"
            style={{
              background: boardImage ? `center/cover url(${boardImage})` : swatch,
              borderColor: "rgba(0,0,0,0.15)",
            }}
          />
        </button>
        {menu === "color" && (
          <div className="card absolute right-0 mt-2 p-3 w-[212px]">
            <div className="grid grid-cols-4 gap-2">
              {BOARD_COLORS.map((b) => (
                <button
                  key={b.name}
                  title={b.name}
                  onClick={() => { setBoardColor(b.name); setMenu(null); }}
                  className="rounded-lg h-9 border-2"
                  style={{
                    background: b.board,
                    borderColor: !boardImage && b.name === boardColor ? "var(--ink)" : "rgba(60,45,30,0.18)",
                  }}
                />
              ))}

              {/* custom color picker */}
              <label
                className="rounded-lg h-9 border-2 grid place-items-center cursor-pointer relative overflow-hidden"
                title="Custom color"
                style={{
                  background: "conic-gradient(from 0deg, #ff9e86, #ffe486, #93e7cb, #8fbef0, #c9b2f2, #ff9e86)",
                  borderColor: !boardImage && isHex ? "var(--ink)" : "rgba(60,45,30,0.18)",
                }}
              >
                <span className="text-[13px]" style={{ textShadow: "0 1px 2px rgba(0,0,0,0.35)" }}>🎨</span>
                <input
                  type="color"
                  value={isHex ? boardColor : "#8fbef0"}
                  onChange={(e) => setBoardColor(e.target.value)}
                  className="absolute inset-0 opacity-0 cursor-pointer"
                />
              </label>
            </div>

            {/* image upload */}
            <label className="btn btn-ghost w-full justify-center mt-2.5 cursor-pointer !py-2">
              🖼️ {boardImage ? "Change image" : "Add image"}
              <input
                type="file"
                accept="image/*"
                hidden
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) onBoardImageFile(f);
                  e.currentTarget.value = "";
                }}
              />
            </label>
            {boardImage && (
              <button className="btn btn-ghost w-full justify-center mt-1.5 !py-2" onClick={() => { setBoardImage(null); setMenu(null); }}>
                ✕ Remove image
              </button>
            )}
          </div>
        )}
      </div>

      <button className="btn btn-ghost hidden sm:inline-flex" onClick={() => { if (confirm("Clear the whole board?")) clearBoard(); }}>Clear</button>

      <Link to="/gallery" className="btn btn-ghost">Gallery</Link>

      {/* share + download combined */}
      <div className="relative">
        <button className="btn btn-primary" onClick={() => setMenu(menu === "share" ? null : "share")} disabled={busy}>
          {busy ? <span className="spinner" /> : "Share"} ▾
        </button>
        {menu === "share" && (
          <div className="card absolute right-0 mt-2 p-2 w-[220px] flex flex-col">
            <MenuLabel>Share</MenuLabel>
            <MenuItem onClick={doShareLink}>🔗 Copy share link</MenuItem>
            <MenuItem onClick={doPublish}>🌍 Publish to gallery</MenuItem>

            <div className="my-1.5 h-px" style={{ background: "var(--line)" }} />

            <MenuLabel>Download</MenuLabel>
            <MenuItem onClick={() => run(() => exportPNG(boardRef.current!, name()))}>🖼️ PNG image</MenuItem>
            <MenuItem onClick={() => run(() => exportJPG(boardRef.current!, name()))}>📷 JPG image</MenuItem>
            <MenuItem onClick={() => run(() => exportPDF(boardRef.current!, name()))}>📄 PDF</MenuItem>
            <MenuItem
              onClick={() =>
                run(async () => {
                  setGifP(0);
                  await exportGIF(boardRef.current!, name(), setGifP);
                  setGifP(null);
                })
              }
            >
              🎞️ Animated GIF
              {gifP !== null && <span className="text-[11px] ml-1">{Math.round(gifP * 100)}%</span>}
            </MenuItem>
          </div>
        )}
      </div>

      {toast && (
        <div className="fixed left-1/2 -translate-x-1/2 bottom-6 z-[60] card px-4 py-2.5 font-semibold text-[13px] pop">
          {toast}
        </div>
      )}

    </header>
  );
}

function MenuLabel({ children }: { children: React.ReactNode }) {
  return (
    <span className="px-3 pt-1 pb-0.5 text-[10px] font-bold uppercase tracking-wide" style={{ color: "var(--muted)" }}>
      {children}
    </span>
  );
}

function MenuItem({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return (
    <button
      className="text-left px-3 py-2 rounded-lg font-semibold text-[14px] hover:bg-[color:var(--bg)] flex items-center gap-1"
      onClick={onClick}
    >
      {children}
    </button>
  );
}
