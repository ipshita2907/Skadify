import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  fetchGallery,
  likeBoard,
  deleteBoard,
  getAdminKey,
  setAdminKey,
} from "../lib/share";
import type { GalleryEntry } from "../types";
import { Logo } from "../components/Logo";

export default function Gallery() {
  const [entries, setEntries] = useState<GalleryEntry[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [admin, setAdmin] = useState(() => !!getAdminKey());

  useEffect(() => {
    fetchGallery().then(setEntries).catch(() => setError("Couldn't load the gallery."));
  }, []);

  // Secret owner shortcut to toggle admin mode — Ctrl/Cmd + Shift + K.
  // There is no visible button, so only someone who knows the shortcut can even
  // reach the unlock prompt (and the server still requires the key to delete).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === "k") {
        e.preventDefault();
        toggleAdmin();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [admin]);

  const like = async (id: string) => {
    const { likes } = await likeBoard(id);
    setEntries((e) => e?.map((x) => (x.id === id ? { ...x, likes } : x)) ?? null);
  };

  const toggleAdmin = () => {
    if (admin) {
      setAdminKey(null);
      setAdmin(false);
      return;
    }
    const key = window.prompt("Enter the admin key to manage boards:");
    if (key) {
      setAdminKey(key);
      setAdmin(true);
    }
  };

  const del = async (id: string) => {
    if (!window.confirm("Delete this board from the gallery? This can't be undone.")) return;
    try {
      await deleteBoard(id);
      setEntries((e) => e?.filter((x) => x.id !== id) ?? null);
    } catch (err) {
      if (err instanceof Error && err.message === "forbidden") {
        window.alert("That admin key isn't valid — deletion refused.");
        setAdminKey(null);
        setAdmin(false);
      } else {
        window.alert("Couldn't delete that board. Is the server running?");
      }
    }
  };

  return (
    <div className="h-full overflow-y-auto scroll-thin">
      <header className="flex items-center gap-3 px-4 sm:px-8 py-4 border-b sticky top-0 z-10"
        style={{ borderColor: "var(--line)", background: "var(--card)" }}>
        <Link to="/" className="font-display font-bold text-[18px] flex items-center gap-2">
          <Logo /> Skadify
        </Link>
        <div className="flex-1" />
        {/* no visible unlock control — admin is reached via the secret shortcut.
           Once unlocked, this quiet chip lets the owner exit. */}
        {admin && (
          <button
            className="btn btn-ghost !px-3"
            onClick={toggleAdmin}
            title="Admin mode on — click to exit"
            style={{ borderColor: "var(--ink)", color: "var(--ink)" }}
          >
            🔓 Admin
          </button>
        )}
        <Link to="/" className="btn btn-primary">＋ Make your own</Link>
      </header>

      <div className="max-w-[1100px] mx-auto px-4 sm:px-8 py-8">
        <h1 className="font-display text-[32px] sm:text-[40px] font-bold">The Pegboard Gallery</h1>
        <p className="text-[15px] mb-8" style={{ color: "var(--muted)" }}>
          Cozy little boards made by people around the world. Tap one to remix it.
        </p>

        {error && <p style={{ color: "#c0392b" }}>{error}</p>}
        {!entries && !error && <p style={{ color: "var(--muted)" }}>Loading…</p>}
        {entries && entries.length === 0 && (
          <div className="card p-10 text-center">
            <div className="text-4xl mb-2">🕸️</div>
            <p className="font-bold">No boards yet — be the first!</p>
            <Link to="/" className="btn btn-primary mt-4 inline-flex">Start building</Link>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {entries?.map((e) => (
            <div key={e.id} className="card overflow-hidden group relative">
              {admin && (
                <button
                  className="absolute top-2 right-2 z-10 w-8 h-8 rounded-full grid place-items-center font-bold shadow-md"
                  style={{ background: "#c0392b", color: "#fff" }}
                  title="Delete this board"
                  onClick={() => del(e.id)}
                >
                  ✕
                </button>
              )}
              <Link to={`/b/${e.id}`}>
                <div className="aspect-[4/3] overflow-hidden" style={{ background: "var(--bg)" }}>
                  <img
                    src={e.thumbnail}
                    alt={e.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition"
                  />
                </div>
              </Link>
              <div className="p-3 flex items-center gap-2">
                <div className="min-w-0">
                  <div className="font-bold truncate">{e.title}</div>
                  <div className="text-[12px] truncate" style={{ color: "var(--muted)" }}>by {e.author}</div>
                </div>
                <div className="flex-1" />
                <button className="chip" onClick={() => like(e.id)} title="Like">
                  ❤️ {e.likes}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
