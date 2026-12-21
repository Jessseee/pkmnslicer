import type { PocketLayout } from "../types.ts";
import type { ImageGrid } from "../print/layout.ts";
import { prepareCanvas } from "../canvas.ts";
import { sourceRect, type Frame } from "./crop.ts";

export function drawBinder(
  canvas: HTMLCanvasElement,
  grid: ImageGrid,
  settings: PocketLayout,
  source?: HTMLCanvasElement,
  frame?: Frame,
) {
  const align = grid.gap > 0;
  const k = 1400 / Math.max(grid.width, grid.height);
  const ctx = prepareCanvas(
    canvas,
    Math.round(grid.width * k),
    Math.round(grid.height * k),
  );
  // Canvas strokes straddle their path. Keep the full outline inside the bitmap.
  const borderWidth = align ? 3 : 5;
  const inset = borderWidth / 2;
  if (!align) {
    // Draw once so fractional pocket boundaries and linked print crops
    // cannot leave seams in the continuous binder preview.
    const { width, height } = canvas;
    if (source && frame) {
      ctx.drawImage(
        source,
        frame.x,
        frame.y,
        frame.w,
        frame.h,
        0,
        0,
        width,
        height,
      );
    } else {
      ctx.fillStyle = "#e2e8f0";
      ctx.fillRect(0, 0, width, height);
    }
    const { cols, rows, empty, links } = settings;
    ctx.beginPath();
    for (let i = 0; i < cols * rows; i++) {
      if (links.includes(i - 1)) continue;
      const col = i % cols;
      const row = Math.floor(i / cols);
      const span = links.includes(i) ? 2 : 1;
      const left = Math.round((col * width) / cols);
      const top = Math.round((row * height) / rows);
      const w = Math.round(((col + span) * width) / cols) - left;
      const h = Math.round(((row + 1) * height) / rows) - top;
      if (empty.includes(i)) ctx.clearRect(left, top, w, h);
      const x = Math.max(left, inset);
      const y = Math.max(top, inset);
      ctx.rect(
        x,
        y,
        Math.min(left + w, width - inset) - x,
        Math.min(top + h, height - inset) - y,
      );
    }
    // A light outline keeps the dark divider visible over dark artwork.
    ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
    ctx.lineWidth = borderWidth + 4;
    ctx.stroke();
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = borderWidth;
    ctx.stroke();
    return;
  }
  ctx.scale(k, k);
  for (const p of grid.pieces) {
    if (source && frame)
      ctx.drawImage(
        source,
        ...sourceRect(frame, p),
        p.x,
        p.y,
        p.cropWidth,
        p.cropHeight,
      );
    else {
      ctx.fillStyle = "#e2e8f0";
      ctx.fillRect(p.x, p.y, p.cropWidth, p.cropHeight);
    }
  }
  ctx.resetTransform();
  ctx.strokeStyle = "#64748b88";
  ctx.lineWidth = borderWidth;
  for (const p of grid.pieces) {
    const x = Math.round(p.x * k);
    const y = Math.round(p.y * k);
    ctx.strokeRect(
      x + inset,
      y + inset,
      Math.round((p.x + p.cropWidth) * k) - x - ctx.lineWidth,
      Math.round((p.y + p.cropHeight) * k) - y - ctx.lineWidth,
    );
  }
}
