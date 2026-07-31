/**
 * Turn a user photo into a trinket:
 *  1. detect the most prominent object (COCO-SSD) to get a label + crop box
 *  2. remove the background (@imgly/background-removal)
 *  3. return a tidy, cropped, transparent PNG data URL + label
 *
 * Heavy models are loaded lazily so they never touch the initial bundle.
 */

export interface TrinketResult {
  src: string;
  label: string;
  confidence: number;
}

let cocoModelPromise: Promise<any> | null = null;

async function getCocoModel() {
  if (!cocoModelPromise) {
    cocoModelPromise = (async () => {
      await import("@tensorflow/tfjs");
      const cocoSsd = await import("@tensorflow-models/coco-ssd");
      return cocoSsd.load({ base: "lite_mobilenet_v2" });
    })();
  }
  return cocoModelPromise;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => res(img);
    img.onerror = rej;
    img.src = src;
  });
}

function titleCase(s: string) {
  return s.replace(/\b\w/g, (c) => c.toUpperCase());
}

export async function photoToTrinket(
  dataUrl: string,
  onStage?: (msg: string) => void
): Promise<TrinketResult> {
  const img = await loadImage(dataUrl);

  // 1) detect
  let label = "Trinket";
  let confidence = 0;
  let box: [number, number, number, number] | null = null;
  try {
    onStage?.("Looking at your photo…");
    const model = await getCocoModel();
    const preds = await model.detect(img, 5);
    if (preds.length) {
      preds.sort((a: any, b: any) => b.score - a.score);
      const best = preds[0];
      label = titleCase(best.class);
      confidence = best.score;
      box = best.bbox as [number, number, number, number];
    }
  } catch (e) {
    console.warn("detection failed", e);
  }

  // 2) remove background
  let cutoutUrl = dataUrl;
  try {
    onStage?.("Cutting it out…");
    const { removeBackground } = await import("@imgly/background-removal");
    const blob = await removeBackground(dataUrl);
    cutoutUrl = await blobToDataUrl(blob);
  } catch (e) {
    console.warn("bg removal failed, using original", e);
  }

  // 3) crop tightly around subject (use detection box if available, else full)
  onStage?.("Framing your trinket…");
  const cut = await loadImage(cutoutUrl);
  const cropped = cropToContent(cut, box);

  return { src: cropped, label, confidence };
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result as string);
    r.onerror = rej;
    r.readAsDataURL(blob);
  });
}

/** Crop to the given box (padded) or to the non-transparent bounds. */
function cropToContent(
  img: HTMLImageElement,
  box: [number, number, number, number] | null
): string {
  const canvas = document.createElement("canvas");
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(img, 0, 0);

  let x0 = 0,
    y0 = 0,
    x1 = img.width,
    y1 = img.height;

  if (box) {
    const [bx, by, bw, bh] = box;
    const pad = 0.08;
    x0 = Math.max(0, bx - bw * pad);
    y0 = Math.max(0, by - bh * pad);
    x1 = Math.min(img.width, bx + bw * (1 + pad));
    y1 = Math.min(img.height, by + bh * (1 + pad));
  } else {
    // find non-transparent bounds
    const { data } = ctx.getImageData(0, 0, img.width, img.height);
    x0 = img.width;
    y0 = img.height;
    x1 = 0;
    y1 = 0;
    for (let y = 0; y < img.height; y++) {
      for (let x = 0; x < img.width; x++) {
        if (data[(y * img.width + x) * 4 + 3] > 20) {
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (y < y0) y0 = y;
          if (y > y1) y1 = y;
        }
      }
    }
    if (x1 <= x0 || y1 <= y0) {
      x0 = 0; y0 = 0; x1 = img.width; y1 = img.height;
    }
  }

  const w = Math.max(1, x1 - x0);
  const h = Math.max(1, y1 - y0);
  const out = document.createElement("canvas");
  out.width = w;
  out.height = h;
  out.getContext("2d")!.drawImage(canvas, x0, y0, w, h, 0, 0, w, h);
  return out.toDataURL("image/png");
}
