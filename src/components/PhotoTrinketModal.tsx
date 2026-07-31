import { useRef, useState } from "react";
import { photoToTrinket, type TrinketResult } from "../lib/vision";
import { useBoard } from "../lib/store";

export function PhotoTrinketModal({ onClose }: { onClose: () => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [stage, setStage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<TrinketResult | null>(null);
  const [label, setLabel] = useState("");
  const [error, setError] = useState<string | null>(null);
  const addCustomTrinket = useBoard((s) => s.addCustomTrinket);

  const handleFile = async (file: File) => {
    setError(null);
    setResult(null);
    setBusy(true);
    try {
      const dataUrl = await new Promise<string>((res, rej) => {
        const r = new FileReader();
        r.onload = () => res(r.result as string);
        r.onerror = rej;
        r.readAsDataURL(file);
      });
      const out = await photoToTrinket(dataUrl, setStage);
      setResult(out);
      setLabel(out.label);
    } catch (e) {
      console.error(e);
      setError("Couldn't process that image. Try another photo.");
    } finally {
      setBusy(false);
      setStage(null);
    }
  };

  const add = () => {
    if (!result) return;
    addCustomTrinket(result.src, label || "Trinket");
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center p-4"
      style={{ background: "rgba(40,30,20,0.45)" }}
      onClick={onClose}
    >
      <div
        className="card w-full max-w-[440px] p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between mb-1">
          <h2 className="font-display text-[22px] font-bold">Make a trinket 📸</h2>
          <button className="chip" onClick={onClose}>✕</button>
        </div>
        <p className="text-[13px] mb-4" style={{ color: "var(--muted)" }}>
          Snap or upload a photo of an object. We'll figure out what it is and cut it
          out into a little trinket for your board.
        </p>

        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          capture="environment"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleFile(f);
          }}
        />

        {!result && !busy && (
          <button
            className="w-full rounded-2xl border-2 border-dashed py-10 grid place-items-center gap-2 transition hover:bg-[color:var(--bg)]"
            style={{ borderColor: "var(--line)" }}
            onClick={() => fileRef.current?.click()}
          >
            <span className="text-4xl">🖼️</span>
            <span className="font-bold">Choose or take a photo</span>
            <span className="text-[12px]" style={{ color: "var(--muted)" }}>
              PNG or JPG · processed privately on your device
            </span>
          </button>
        )}

        {busy && (
          <div className="rounded-2xl py-10 grid place-items-center gap-3" style={{ background: "var(--bg)" }}>
            <div className="text-3xl" style={{ animation: "floaty 1.4s ease-in-out infinite" }}>✨</div>
            <div className="flex items-center gap-2 font-bold">
              <span className="spinner" style={{ borderColor: "rgba(0,0,0,0.15)", borderTopColor: "var(--accent)" }} />
              {stage ?? "Working…"}
            </div>
            <span className="text-[12px]" style={{ color: "var(--muted)" }}>
              First run downloads the AI models — hang tight.
            </span>
          </div>
        )}

        {error && (
          <div className="text-[13px] mt-3" style={{ color: "#c0392b" }}>{error}</div>
        )}

        {result && (
          <div className="flex flex-col gap-4">
            <div
              className="rounded-2xl grid place-items-center p-4"
              style={{ background: "var(--bg)", minHeight: 180 }}
            >
              <img
                src={result.src}
                alt={label}
                style={{ maxHeight: 200, maxWidth: "100%", filter: "drop-shadow(0 8px 10px rgba(0,0,0,0.25))" }}
              />
            </div>
            <div>
              <label className="text-[12px] font-bold" style={{ color: "var(--muted)" }}>
                Identified as {result.confidence > 0 ? `(${Math.round(result.confidence * 100)}% sure)` : ""}
              </label>
              <input
                className="field w-full mt-1 px-3 py-2 font-semibold"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
              />
            </div>
            <div className="flex gap-2">
              <button className="btn btn-ghost flex-1 justify-center" onClick={() => fileRef.current?.click()}>
                Retry
              </button>
              <button className="btn btn-primary flex-1 justify-center" onClick={add}>
                Add to board
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
