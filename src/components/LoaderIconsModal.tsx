import { useMemo, useState } from "react";
import { CATALOG, isAlnum, isLego } from "../data/catalog";
import {
  DEFAULT_LOADER_ICONS,
  LOADER_SLOTS,
  getLoaderIcons,
  setLoaderIcons,
} from "../lib/loaderIcons";

export function LoaderIconsModal({ onClose }: { onClose: () => void }) {
  const [icons, setIcons] = useState<string[]>(getLoaderIcons);
  const [active, setActive] = useState(0); // which slot we're editing

  // palette: the defaults first (so ⭐/📌 are always here), then every emoji
  // trinket in the catalog, de-duplicated. Letters/numbers are excluded.
  const palette = useMemo(() => {
    const seen = new Set<string>();
    const out: string[] = [];
    const add = (k: string) => {
      if (isAlnum(k) || isLego(k) || seen.has(k)) return;
      seen.add(k);
      out.push(k);
    };
    DEFAULT_LOADER_ICONS.forEach(add);
    CATALOG.forEach((c) => c.items.forEach((it) => add(it.kind)));
    return out;
  }, []);

  const pick = (glyph: string) => {
    setIcons((cur) => {
      const next = [...cur];
      next[active] = glyph;
      return next;
    });
    // advance to the next slot for quick sequential picking
    setActive((a) => (a + 1) % LOADER_SLOTS);
  };

  const save = () => {
    setLoaderIcons(icons);
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="card modal-panel w-[420px] max-w-[94vw] p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between mb-1">
          <h2 className="font-display text-[20px] font-bold">Loading screen icons</h2>
          <button className="btn btn-ghost !px-2 !py-1" onClick={onClose} title="Close">✕</button>
        </div>
        <p className="text-[12px] mb-4" style={{ color: "var(--muted)" }}>
          Pick the six trinkets that drop onto the pegboard while Skadify loads.
          Tap a slot, then choose a trinket below.
        </p>

        {/* the six slots, laid out like the mini board (two rows of three) */}
        <div className="grid grid-cols-3 gap-2 mb-4">
          {icons.map((g, i) => (
            <button
              key={i}
              onClick={() => setActive(i)}
              className={`aspect-square rounded-xl grid place-items-center text-[30px] border-2 transition ${
                active === i ? "border-[color:var(--ink)]" : "border-[color:var(--line)]"
              }`}
              style={{ background: "var(--bg)" }}
              title={`Slot ${i + 1}`}
            >
              {g}
            </button>
          ))}
        </div>

        {/* palette */}
        <div
          className="panel-scroll rounded-xl border p-2 mb-4"
          style={{ borderColor: "var(--line)", maxHeight: 200 }}
        >
          <div className="grid grid-cols-7 gap-1">
            {palette.map((g) => (
              <button
                key={g}
                onClick={() => pick(g)}
                className={`aspect-square rounded-lg grid place-items-center text-[20px] hover:bg-[color:var(--bg)] transition ${
                  icons[active] === g ? "bg-[color:var(--bg)]" : ""
                }`}
                title={g}
              >
                {g}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between gap-2">
          <button
            className="btn btn-ghost"
            onClick={() => {
              setIcons([...DEFAULT_LOADER_ICONS]);
              setActive(0);
            }}
          >
            Reset
          </button>
          <div className="flex gap-2">
            <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button className="btn btn-primary" onClick={save}>Save</button>
          </div>
        </div>
      </div>
    </div>
  );
}
