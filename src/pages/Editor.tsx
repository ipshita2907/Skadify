import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Toolbar } from "../components/Toolbar";
import { Sidebar } from "../components/Sidebar";
import { Pegboard } from "../components/Pegboard";
import { Logo } from "../components/Logo";
import { Inspector } from "../components/Inspector";
import { PhotoTrinketModal } from "../components/PhotoTrinketModal";
import { BookModal } from "../components/BookModal";
import { MusicModal } from "../components/MusicModal";
import { PolaroidModal } from "../components/PolaroidModal";
import { useBoard, clampZoom } from "../lib/store";
import { decodeBoard } from "../lib/share";

export default function Editor() {
  const boardRef = useRef<HTMLDivElement>(null);
  const [params, setParams] = useSearchParams();
  const [photoOpen, setPhotoOpen] = useState(false);
  const [bookOpen, setBookOpen] = useState(false);
  const [musicOpen, setMusicOpen] = useState(false);
  const [polaroidOpen, setPolaroidOpen] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const loadBoard = useBoard((s) => s.loadBoard);
  const itemCount = useBoard((s) => s.items.length);
  // a book/vinyl/polaroid opened for editing via double-click
  const editItem = useBoard((s) => s.items.find((i) => i.id === s.editModalId) ?? null);
  const closeEditModal = useBoard((s) => s.closeEditModal);

  // load a shared board from ?board=<hash>
  useEffect(() => {
    const hash = params.get("board");
    if (hash) {
      const decoded = decodeBoard(hash);
      if (decoded) loadBoard(decoded);
      params.delete("board");
      setParams(params, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // keyboard shortcuts: Delete/Backspace removes, Cmd/Ctrl+C / +V copy & paste, Cmd/Ctrl+Z undo,
  // Cmd/Ctrl + / − / 0 zoom in / out / reset, Cmd/Ctrl+G group, Shift+Cmd/Ctrl+G ungroup
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      const typing =
        !!t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable);
      const s = useBoard.getState();
      if (typing || s.editingId) return;

      if (e.key === "Delete" || e.key === "Backspace") {
        if (s.selectedIds.length) {
          e.preventDefault();
          s.removeSelection();
        }
      } else if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key.toLowerCase() === "z") {
        e.preventDefault();
        s.undo();
      } else if ((e.metaKey || e.ctrlKey) && (e.key === "=" || e.key === "+" || e.key === "-" || e.key === "0")) {
        // zoom the board around its center; ⌘/Ctrl 0 resets the view
        e.preventDefault();
        if (e.key === "0") return s.resetView();
        const b = boardRef.current;
        if (!b) return;
        const { zoom, panX, panY } = s.view;
        const next = clampZoom(zoom * (e.key === "-" ? 1 / 1.2 : 1.2));
        const cx = b.clientWidth / 2;
        const cy = b.clientHeight / 2;
        s.setView({
          zoom: next,
          panX: cx - ((cx - panX) / zoom) * next,
          panY: cy - ((cy - panY) / zoom) * next,
        });
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "g") {
        // ⌘/Ctrl G groups the selection, ⇧⌘/Ctrl G ungroups it
        e.preventDefault();
        if (e.shiftKey) s.ungroupSelection();
        else s.groupSelection();
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "a") {
        // select all items
        e.preventDefault();
        s.setSelection(s.items.map((i) => i.id));
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "c") {
        if (s.selectedIds.length) {
          e.preventDefault();
          s.copySelection();
        }
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "v") {
        if (s.clipboard.length) {
          e.preventDefault();
          s.pasteClipboard();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="relative z-10 flex flex-col h-full">
      <Toolbar boardRef={boardRef} />

      <div className="flex flex-1 min-h-0 relative">
        {/* sidebar — desktop */}
        <div
          className="glass hidden md:flex w-[340px] shrink-0 border-r"
          style={{ borderColor: "var(--line)" }}
        >
          <Sidebar
            onAddPhoto={() => setPhotoOpen(true)}
            onAddBook={() => setBookOpen(true)}
            onAddMusic={() => setMusicOpen(true)}
            onAddPolaroid={() => setPolaroidOpen(true)}
          />
        </div>

        {/* board area */}
        <main className="flex-1 min-w-0 p-3 sm:p-6 relative">
          <div className="w-full h-full relative">
            <Pegboard boardRef={boardRef} />

            {itemCount === 0 && (
              <div
                className="absolute inset-0 grid place-items-center pointer-events-none"
                // multiply the prompt into the board so the peg dots read through
                // it — it looks printed onto the pegboard, not layered on top
                style={{ mixBlendMode: "multiply" }}
              >
                <div className="text-center px-6" style={{ color: "var(--muted)" }}>
                  <div className="mb-3 grid place-items-center" style={{ color: "var(--ink)" }}>
                    <Logo size={56} />
                  </div>
                  <p className="font-display font-bold text-[20px]" style={{ color: "var(--ink)" }}>Your pegboard is empty</p>
                  <p className="text-[14px]">Pick a trinket from the left to get started.</p>
                </div>
              </div>
            )}

            {/* transform panel — positioned within the board so it never
               spills past the pegboard's bottom edge */}
            <Inspector />
          </div>
        </main>

        {/* mobile drawer */}
        {drawer && (
          <div className="md:hidden fixed inset-0 z-40 flex" onClick={() => setDrawer(false)}>
            <div className="absolute inset-0" style={{ background: "rgba(40,30,20,0.4)" }} />
            <div
              className="glass relative w-[86%] max-w-[320px] h-full shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <Sidebar
                onAddPhoto={() => {
                  setDrawer(false);
                  setPhotoOpen(true);
                }}
                onAddBook={() => {
                  setDrawer(false);
                  setBookOpen(true);
                }}
                onAddMusic={() => {
                  setDrawer(false);
                  setMusicOpen(true);
                }}
                onAddPolaroid={() => {
                  setDrawer(false);
                  setPolaroidOpen(true);
                }}
              />
            </div>
          </div>
        )}

        {/* mobile FAB */}
        <button
          className="md:hidden btn btn-primary fixed bottom-5 left-5 z-30 shadow-xl"
          onClick={() => setDrawer(true)}
        >
          ＋ Trinkets
        </button>
      </div>

      {photoOpen && <PhotoTrinketModal onClose={() => setPhotoOpen(false)} />}
      {bookOpen && <BookModal onClose={() => setBookOpen(false)} />}
      {musicOpen && <MusicModal onClose={() => setMusicOpen(false)} />}
      {polaroidOpen && <PolaroidModal onClose={() => setPolaroidOpen(false)} />}

      {/* edit an existing book / vinyl (double-click on the board) */}
      {editItem?.type === "book" && (
        <BookModal key={editItem.id} item={editItem} onClose={closeEditModal} />
      )}
      {editItem?.type === "vinyl" && (
        <MusicModal key={editItem.id} item={editItem} onClose={closeEditModal} />
      )}
      {editItem?.type === "polaroid" && (
        <PolaroidModal key={editItem.id} item={editItem} onClose={closeEditModal} />
      )}
    </div>
  );
}
