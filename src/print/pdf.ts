import { sheetLabel, watermark, watermarkLeft } from "./watermark.ts";
import {
  cutDash,
  cutGuides,
  pdfGuidePoints,
  scissorsPath,
} from "./cutGuides.ts";
import type { PrintPlan } from "./layout.ts";
import { PDFDocument, grayscale, type PDFImage } from "pdf-lib";
import { sourceRect, type Frame } from "../editor/crop.ts";
import { prepareCanvas } from "../canvas.ts";

export async function download(
  images: {
    source: HTMLCanvasElement;
    frame: Frame;
  }[],
  { pages, pw, ph, h, paper }: PrintPlan,
  lines: boolean,
  mark?: HTMLCanvasElement,
) {
  const pdf = await PDFDocument.create();

  const logo = mark && (await pdf.embedPng(mark.toDataURL()));
  const canvas = document.createElement("canvas");
  const cache = new Map<HTMLCanvasElement, Map<string, PDFImage>>();
  for (const sheet of pages) {
    const page = pdf.addPage([pw * 72, ph * 72]);
    for (const p of sheet) {
      const { source, frame } = images[p.image];
      const resolution = Math.max(150, Math.min(300, frame.dpi));
      const width = Math.round(p.printWidth * resolution);
      const height = Math.round(h * resolution);
      const bounds = sourceRect(frame, p);
      // Duplicated photos share immutable source pixels but may have different crops.
      let crops = cache.get(source);
      if (!crops) {
        crops = new Map();
        cache.set(source, crops);
      }
      const key = [...bounds, width, height].join(",");
      let image = crops.get(key);
      if (!image) {
        const ctx = prepareCanvas(canvas, width, height);
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(source, ...bounds, 0, 0, width, height);
        const blob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob(resolve, "image/jpeg", 0.94),
        );
        if (!blob) throw new Error("Image encoding failed");
        image = await pdf.embedJpg(await blob.arrayBuffer());
        crops.set(key, image);
      }
      const rect = {
        x: p.left * 72,
        y: (ph - p.top - h) * 72,
        width: p.printWidth * 72,
        height: h * 72,
      };
      page.drawImage(image, rect);
    }
    if (lines) {
      const thickness = pdfGuidePoints;
      const guides = cutGuides(sheet, { pw, ph, h }, thickness / 72);
      page.drawSvgPath(scissorsPath, {
        x: 0,
        y: (ph - guides[0].y1) * 72,
        borderWidth: 1.2,
        borderColor: grayscale(0.35),
      });
      for (const { x1, y1, x2, y2 } of guides) {
        page.drawLine({
          start: { x: x1 * 72, y: (ph - y1) * 72 },
          end: { x: x2 * 72, y: (ph - y2) * 72 },
          dashArray: cutDash.map((length) => length * 72),
          thickness,
          color: grayscale(0.4),
        });
      }
    }
    if (logo) {
      page.drawImage(logo, {
        x: watermarkLeft(pw),
        y: watermark.bottom,
        width: watermark.width,
        height: watermark.height,
      });
    }
    page.drawText(sheetLabel(pdf.getPageCount(), pages.length), {
      x: 20,
      y: 6,
      size: 8,
    });
  }
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob([new Uint8Array(await pdf.save())], { type: "application/pdf" }),
  );
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, "0");
  const date = [now.getFullYear(), now.getMonth() + 1, now.getDate()]
    .map(pad)
    .join("-");
  const time = [now.getHours(), now.getMinutes(), now.getSeconds()]
    .map(pad)
    .join("-");
  link.download = `PkmnSlicer-Print-Sheets_${paper.replaceAll(" ", "-")}_${date}_${time}.pdf`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
}
