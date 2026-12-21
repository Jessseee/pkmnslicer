import { prepareCanvas } from "../canvas.ts";
import type { Photo } from "../types.ts";
import { crop, sourceRect } from "../editor/crop.ts";
import type { PrintPlan } from "./layout.ts";
import {
  cutDash,
  previewGuideStyle,
  cutGuides,
  scissorsPath,
} from "./cutGuides.ts";
import { watermark, sheetLabel, watermarkLeft } from "./watermark.ts";

export function drawSheet(
  canvas: HTMLCanvasElement,
  photos: Photo[],
  plan: PrintPlan,
  currentSheet: number,
  expanded: boolean,
  lines: boolean,
  mark?: HTMLCanvasElement,
) {
  const sheet = plan.pages[currentSheet];
  if (!sheet) return;
  const scale = (expanded ? 2200 : 600) / Math.max(plan.pw, plan.ph);
  const ctx = prepareCanvas(
    canvas,
    Math.round(plan.pw * scale),
    Math.round(plan.ph * scale),
  );
  ctx.scale(scale, scale);
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, plan.pw, plan.ph);
  // Rasterize each trim edge once so the image and its dash meet on a pixel boundary.
  const { snap, width } = previewGuideStyle(scale, expanded);
  for (const piece of sheet) {
    const left = snap(piece.left);
    const top = snap(piece.top);
    const photo = photos[piece.image];

    const frame = crop(photo, plan.grids[piece.image]);
    ctx.drawImage(
      photo.source,
      ...sourceRect(frame, piece),
      left,
      top,
      snap(piece.left + piece.printWidth) - left,
      snap(piece.top + plan.h) - top,
    );
  }
  ctx.strokeStyle = "#64748b";
  ctx.lineWidth = width;
  if (lines) {
    const guides = cutGuides(sheet, plan, ctx.lineWidth, snap);
    ctx.save();
    ctx.translate(0, guides[0].y1);
    ctx.scale(1 / 72, 1 / 72);
    ctx.lineWidth = 1.2;
    ctx.stroke(new Path2D(scissorsPath));
    ctx.restore();
    ctx.setLineDash(cutDash);
    ctx.beginPath();
    for (const { x1, y1, x2, y2 } of guides) {
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
    }
    ctx.stroke();
  }
  if (expanded) {
    ctx.fillStyle = "black";
    ctx.font = `${8 / 72}px Arial, sans-serif`;
    ctx.fillText(
      sheetLabel(currentSheet + 1, plan.pages.length),
      20 / 72,
      plan.ph - 6 / 72,
    );
  }
  if (mark) {
    ctx.drawImage(
      mark,
      watermarkLeft(plan.pw) / 72,
      plan.ph - (watermark.bottom + watermark.height) / 72,
      watermark.width / 72,
      watermark.height / 72,
    );
  }
}
