import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Pegboard } from "../components/Pegboard";
import { useBoard } from "../lib/store";
import { fetchBoard } from "../lib/share";
import { exportPNG } from "../lib/export";
import { Logo } from "../components/Logo";

export default function ViewBoard() {
  const { id } = useParams();
  const nav = useNavigate();
  const boardRef = useRef<HTMLDivElement>(null);
  const loadBoard = useBoard((s) => s.loadBoard);
  const [status, setStatus] = useState<"loading" | "ok" | "error">("loading");

  useEffect(() => {
    if (!id) return;
    fetchBoard(id)
      .then((b) => {
        loadBoard(b);
        setStatus("ok");
      })
      .catch(() => setStatus("error"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  return (
    <div className="relative z-10 flex flex-col h-full">
      <header className="flex items-center gap-3 px-4 sm:px-6 py-3 border-b"
        style={{ borderColor: "var(--line)", background: "var(--card)" }}>
        <Link to="/" className="font-display font-bold text-[18px] flex items-center gap-2">
          <Logo /> Skadify
        </Link>
        <div className="flex-1" />
        <Link to="/gallery" className="btn btn-ghost">Gallery</Link>
        <button
          className="btn btn-ghost"
          onClick={() => boardRef.current && exportPNG(boardRef.current)}
        >
          Download
        </button>
        <button className="btn btn-primary" onClick={() => nav("/")}>Remix this ✨</button>
      </header>

      <main className="flex-1 min-h-0 p-3 sm:p-6 grid place-items-center">
        {status === "error" && (
          <div className="text-center">
            <div className="text-4xl mb-2">😕</div>
            <p className="font-bold">This board couldn't be found.</p>
            <Link to="/gallery" className="btn btn-primary mt-4 inline-flex">Back to gallery</Link>
          </div>
        )}
        {status !== "error" && (
          <div className="w-full h-full max-w-[1100px] relative">
            <Pegboard boardRef={boardRef} interactive={false} />
          </div>
        )}
      </main>
    </div>
  );
}
