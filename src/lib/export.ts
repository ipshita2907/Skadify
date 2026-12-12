import * as htmlToImage from "html-to-image";
import { jsPDF } from "jspdf";
import { GIFEncoder, quantize, applyPalette } from "gifenc";
import { useBoard, DEFAULT_VIEW } from "./store";

const nextFrame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));

/**
 * Exports capture the board as it renders, so temporarily drop the user's zoom/pan
 * (and hide the zoom controls) while `fn` runs, then put their view back.
 */
export async function withExportView<T>(node: HTMLElement, fn: () => Promise<T>): Promise<T> {
  const prev = useBoard.getState().view;
  useBoard.getState().setView(DEFAULT_VIEW);
  node.dataset.exporting = "";
  await nextFrame();
  await nextFrame();
  try {
    return await fn();
  } finally {
    delete node.dataset.exporting;
    useBoard.getState().setView(prev);
  }
}

function triggerDownload(dataUrl: string, filename: string) {
  const a = document.createElement("a");
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

const baseOpts = { cacheBust: true, pixelRatio: 2, backgroundColor: undefined };

export async function exportPNG(node: HTMLElement, name = "pegboard") {
  const url = await htmlToImage.toPng(node, baseOpts);
  triggerDownload(url, `${name}.png`);
}

export async function exportJPG(node: HTMLElement, name = "pegboard") {
  const url = await htmlToImage.toJpeg(node, { ...baseOpts, quality: 0.95 });
  triggerDownload(url, `${name}.jpg`);
}

export async function exportPDF(node: HTMLElement, name = "pegboard") {
  const url = await htmlToImage.toPng(node, baseOpts);
  const img = new Image();
  await new Promise((res, rej) => {
    img.onload = res;
    img.onerror = rej;
    img.src = url;
  });
  const orientation = img.width >= img.height ? "landscape" : "portrait";
  const pdf = new jsPDF({ orientation, unit: "px", format: [img.width, img.height] });
  pdf.addImage(url, "PNG", 0, 0, img.width, img.height);
  pdf.save(`${name}.pdf`);
}

/** thumbnail data URL for gallery */
export async function makeThumbnail(node: HTMLElement, maxW = 640): Promise<string> {
  const canvas = await htmlToImage.toCanvas(node, { cacheBust: true, pixelRatio: 1 });
  const scale = Math.min(1, maxW / canvas.width);
  const out = document.createElement("canvas");
  out.width = Math.round(canvas.width * scale);
  out.height = Math.round(canvas.height * scale);
  const ctx = out.getContext("2d")!;
  ctx.drawImage(canvas, 0, 0, out.width, out.height);
  return out.toDataURL("image/jpeg", 0.82);
}

/**
 * Build a "reveal" GIF: items pop in one-by-one in the order they were placed,
 * then the finished board holds for a moment.
 */
export async function exportGIF(
  node: HTMLElement,
  name = "pegboard",
  onProgress?: (p: number) => void
) {
  // Work on an offscreen clone so the user's live board doesn't flicker.
  const rect = node.getBoundingClientRect();
  const clone = node.cloneNode(true) as HTMLElement;
  const holder = document.createElement("div");
  holder.style.cssText = `position:fixed;left:-99999px;top:0;width:${rect.width}px;height:${rect.height}px;`;
  clone.style.width = `${rect.width}px`;
  clone.style.height = `${rect.height}px`;
  holder.appendChild(clone);
  document.body.appendChild(holder);

  const els = Array.from(clone.querySelectorAll<HTMLElement>("[data-item]"));
  // reveal in z order (placement order)
  els.sort((a, b) => Number(a.dataset.z || 0) - Number(b.dataset.z || 0));

  const targetW = 560;
  const scale = targetW / rect.width;
  const targetH = Math.round(rect.height * scale);

  const gif = GIFEncoder();

  const capture = async (delay: number) => {
    const canvas = await htmlToImage.toCanvas(clone, { pixelRatio: scale });
    const out = document.createElement("canvas");
    out.width = targetW;
    out.height = targetH;
    const ctx = out.getContext("2d")!;
    ctx.drawImage(canvas, 0, 0, targetW, targetH);
    const { data } = ctx.getImageData(0, 0, targetW, targetH);
    const palette = quantize(data, 256);
    const index = applyPalette(data, palette);
    gif.writeFrame(index, targetW, targetH, { palette, delay });
  };

  try {
    // hide all items
    els.forEach((el) => (el.style.visibility = "hidden"));
    const total = els.length + 6;
    let step = 0;

    // empty board frame
    await capture(220);
    onProgress?.(++step / total);

    for (const el of els) {
      el.style.visibility = "visible";
      await capture(220);
      onProgress?.(++step / total);
    }
    // hold the finished board
    for (let i = 0; i < 5; i++) {
      await capture(300);
      onProgress?.(++step / total);
    }

    gif.finish();
    const bytes = gif.bytes();
    const blob = new Blob([bytes as BlobPart], { type: "image/gif" });
    triggerDownload(URL.createObjectURL(blob), `${name}.gif`);
  } finally {
    holder.remove();
  }
}
