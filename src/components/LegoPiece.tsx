import { LEGO_MAP, type LegoPieceDef } from "../data/catalog";

// All geometry is in "stud units" (1 = one stud pitch); the SVG viewBox uses the
// same units, so the rendered size is just dims × unit px.
const KX = 0.42; // oblique depth offset per stud (x)
const KY = 0.32; // oblique depth offset per stud (y)
const STUD_H = 0.2;
const STUD_R = 0.3;
const PAD = 0.06;
const SKIN = "#f7c9a0";

/** mix a hex color toward white (f > 1) or black (f < 1) */
function shade(hex: string, f: number) {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) =>
    Math.round(f >= 1 ? c + (255 - c) * (f - 1) : c * f)
  );
  return `rgb(${ch.join(",")})`;
}

function heightOf(p: LegoPieceDef) {
  return p.shape === "brick" || p.shape === "round" ? 1.2 : 0.4;
}

function dims(p: LegoPieceDef): [number, number] {
  switch (p.shape) {
    case "head":
      return [1, 1.25];
    case "figure":
      return [1.9, 4];
    case "round":
      return [p.w, heightOf(p) + p.w * 0.4 + STUD_H];
    default:
      return [p.w + p.d * KX, heightOf(p) + p.d * KY + (p.shape === "tile" ? 0 : STUD_H)];
  }
}

function Stud({ cx, cy, color, r = STUD_R, squash = 0.45 }: { cx: number; cy: number; color: string; r?: number; squash?: number }) {
  const ry = r * squash;
  const top = cy - STUD_H;
  const edge = shade(color, 0.55);
  return (
    <g strokeWidth={0.035} stroke={edge}>
      <path
        d={`M${cx - r},${cy} A${r},${ry} 0 0 0 ${cx + r},${cy} L${cx + r},${top} L${cx - r},${top} Z`}
        fill={shade(color, 0.82)}
      />
      <ellipse cx={cx} cy={top} rx={r} ry={ry} fill={shade(color, 1.12)} />
      <ellipse cx={cx - r * 0.25} cy={top - ry * 0.1} rx={r * 0.35} ry={ry * 0.3} fill="rgba(255,255,255,0.45)" stroke="none" />
    </g>
  );
}

function Block({ p, h }: { p: LegoPieceDef; h: number }) {
  const W = p.w;
  const D = p.d;
  const base = h;
  // project (x along front, y up, z depth) to the viewBox
  const P = (x: number, y: number, z: number) => [x + z * KX, base - y - z * KY] as const;
  const pts = (...a: (readonly [number, number])[]) => a.map((q) => q.join(",")).join(" ");
  const edge = shade(p.color, 0.55);
  const studs: JSX.Element[] = [];
  if (p.shape !== "tile") {
    for (let j = D - 1; j >= 0; j--)
      for (let i = 0; i < W; i++) {
        const [cx, cy] = P(i + 0.5, heightOf(p), j + 0.5);
        studs.push(<Stud key={`${i}-${j}`} cx={cx} cy={cy} color={p.color} />);
      }
  }
  const H = heightOf(p);
  return (
    <g strokeWidth={0.04} stroke={edge} strokeLinejoin="round">
      <polygon points={pts(P(0, H, 0), P(W, H, 0), P(W, H, D), P(0, H, D))} fill={shade(p.color, 1.1)} />
      <polygon points={pts(P(W, 0, 0), P(W, 0, D), P(W, H, D), P(W, H, 0))} fill={shade(p.color, 0.72)} />
      <polygon points={pts(P(0, 0, 0), P(W, 0, 0), P(W, H, 0), P(0, H, 0))} fill={p.color} />
      {/* soft sheen along the front face */}
      <rect x={0.08} y={base - H + 0.07} width={W - 0.16} height={Math.min(0.12, H * 0.2)} rx={0.05} fill="rgba(255,255,255,0.28)" stroke="none" />
      {studs}
    </g>
  );
}

function Round({ p, h }: { p: LegoPieceDef; h: number }) {
  const R = p.w / 2;
  const ry = R * 0.4;
  const H = heightOf(p);
  const bottom = h - ry;
  const top = bottom - H;
  const edge = shade(p.color, 0.55);
  const studOffsets = p.w > 1 ? [[0, -0.5], [-0.5, 0], [0.5, 0], [0, 0.5]] : [[0, 0]];
  return (
    <g strokeWidth={0.04} stroke={edge}>
      <path d={`M0,${top} L0,${bottom} A${R},${ry} 0 0 0 ${p.w},${bottom} L${p.w},${top} Z`} fill={p.color} />
      <path d={`M${p.w * 0.62},${top} L${p.w * 0.62},${bottom + ry * 0.9} A${R},${ry} 0 0 0 ${p.w},${bottom} L${p.w},${top} Z`} fill={shade(p.color, 0.78)} stroke="none" />
      <rect x={p.w * 0.12} y={top + 0.05} width={p.w * 0.1} height={H * 0.8} rx={0.04} fill="rgba(255,255,255,0.3)" stroke="none" />
      <ellipse cx={R} cy={top} rx={R} ry={ry} fill={shade(p.color, 1.1)} />
      {studOffsets
        .sort((a, b) => a[1] - b[1])
        .map(([dx, dz], k) => (
          <Stud key={k} cx={R + dx * R * 0.9} cy={top + dz * ry * 0.9 + 0.04} color={p.color} squash={0.4} />
        ))}
    </g>
  );
}

/** an original "block buddy" head: rounded cube, rosy cheeks, little smile */
function Head({ x = 0, y = 0, s = 1 }: { x?: number; y?: number; s?: number }) {
  const edge = shade(SKIN, 0.55);
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} strokeWidth={0.04} stroke={edge}>
      <rect x={0.05} y={0.1} width={0.9} height={1.05} rx={0.3} fill={SKIN} />
      <path d="M0.2,0.3 Q0.5,-0.02 0.8,0.3 Q0.62,0.2 0.5,0.3 Q0.38,0.2 0.2,0.3 Z" fill="#6b4a32" stroke="none" />
      <rect x={0.14} y={0.34} width={0.1} height={0.6} rx={0.05} fill="rgba(255,255,255,0.35)" stroke="none" />
      <ellipse cx={0.34} cy={0.6} rx={0.055} ry={0.08} fill="#2b2320" stroke="none" />
      <ellipse cx={0.66} cy={0.6} rx={0.055} ry={0.08} fill="#2b2320" stroke="none" />
      <ellipse cx={0.24} cy={0.8} rx={0.09} ry={0.055} fill="rgba(240,110,120,0.45)" stroke="none" />
      <ellipse cx={0.76} cy={0.8} rx={0.09} ry={0.055} fill="rgba(240,110,120,0.45)" stroke="none" />
      <path d="M0.42,0.82 Q0.5,0.9 0.58,0.82" fill="none" stroke="#2b2320" strokeWidth={0.045} strokeLinecap="round" />
    </g>
  );
}

function Figure({ p }: { p: LegoPieceDef }) {
  const torso = p.accent ?? "#d01712";
  const legs = "#3a3f52";
  const edgeT = shade(torso, 0.55);
  const edgeL = shade(legs, 0.6);
  const edgeS = shade(SKIN, 0.55);
  const mirror = (d: string) => d.replace(/(-?\d*\.?\d+),/g, (_, x) => `${(1.9 - parseFloat(x)).toFixed(3)},`);
  const arm = "M0.62,1.16 L0.42,1.22 L0.2,1.98 L0.44,2.04 Z";
  return (
    <g strokeWidth={0.04} strokeLinejoin="round">
      {/* legs & hips */}
      <g stroke={edgeL}>
        <rect x={0.47} y={2.55} width={0.47} height={1.22} rx={0.05} fill={legs} />
        <rect x={0.96} y={2.55} width={0.47} height={1.22} rx={0.05} fill={shade(legs, 0.85)} />
        <rect x={0.44} y={3.72} width={0.5} height={0.22} rx={0.05} fill={shade(legs, 0.9)} />
        <rect x={0.96} y={3.72} width={0.5} height={0.22} rx={0.05} fill={shade(legs, 0.8)} />
        <rect x={0.45} y={2.36} width={1} height={0.24} rx={0.05} fill={shade(legs, 1.1)} />
      </g>
      {/* arms behind torso */}
      <g stroke={edgeT}>
        <path d={arm} fill={shade(torso, 0.9)} />
        <path d={mirror(arm)} fill={shade(torso, 0.75)} />
      </g>
      <g stroke={edgeS}>
        <circle cx={0.31} cy={2.12} r={0.14} fill={SKIN} />
        <circle cx={1.59} cy={2.12} r={0.14} fill={shade(SKIN, 0.9)} />
      </g>
      {/* torso */}
      <polygon points="0.62,1.12 1.28,1.12 1.45,2.38 0.45,2.38" fill={torso} stroke={edgeT} />
      <polygon points="1.1,1.12 1.28,1.12 1.45,2.38 1.2,2.38" fill="rgba(0,0,0,0.14)" />
      <rect x={0.82} y={1.07} width={0.26} height={0.1} fill={shade(SKIN, 0.85)} stroke={edgeS} />
      <Head x={0.5} y={0} s={0.9} />
    </g>
  );
}

export interface LegoAnchors {
  /** full svg size in stud units (incl. padding) */
  size: [number, number];
  /** front-left corner of the stud surface (where a piece above lands), if it has studs */
  top?: { x: number; y: number; studs: number };
  /** front-left corner of the underside (what lands on a stud surface) */
  bottom: { x: number; y: number; foot: number };
}

/** stacking geometry in stud units, measured from the svg's top-left corner */
export function legoAnchors(kind: string): LegoAnchors | null {
  const p = LEGO_MAP[kind];
  if (!p) return null;
  const [w, h] = dims(p);
  const size: [number, number] = [w + PAD * 2, h + PAD * 2];
  const at = (x: number, y: number) => ({ x: x + PAD, y: y + PAD });
  switch (p.shape) {
    case "head":
      return { size, bottom: { ...at(0, 1.15), foot: 1 } };
    case "figure":
      return { size, bottom: { ...at(0.45, 3.94), foot: 1 } };
    case "round": {
      const bottom = h - (p.w / 2) * 0.4;
      return { size, top: { ...at(0, bottom - heightOf(p)), studs: p.w }, bottom: { ...at(0, bottom), foot: p.w } };
    }
    default:
      return {
        size,
        top: p.shape === "tile" ? undefined : { ...at(0, h - heightOf(p)), studs: p.w },
        bottom: { ...at(0, h), foot: p.w },
      };
  }
}

/** an SVG toy brick / figure. `unit` = px per stud; `fit` caps the longest side instead. */
export function LegoPiece({ kind, unit = 18, fit }: { kind: string; unit?: number; fit?: number }) {
  const p = LEGO_MAP[kind];
  if (!p) return null;
  const [w, h] = dims(p);
  const u = fit ? fit / Math.max(w, h) : unit;
  return (
    <svg
      className="lego-piece"
      width={(w + PAD * 2) * u}
      height={(h + PAD * 2) * u}
      viewBox={`${-PAD} ${-PAD} ${w + PAD * 2} ${h + PAD * 2}`}
      style={{ display: "block", overflow: "visible", pointerEvents: "none" }}
    >
      {p.shape === "head" ? (
        <Head />
      ) : p.shape === "figure" ? (
        <Figure p={p} />
      ) : p.shape === "round" ? (
        <Round p={p} h={h} />
      ) : (
        <Block p={p} h={h} />
      )}
    </svg>
  );
}
