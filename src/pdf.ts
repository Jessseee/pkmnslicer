import { watermark } from "./watermark.ts";
import {
  cutDash,
  cutGuides,
  pdfGuidePoints,
  scissorsPath,
  type layout,
} from "./layout.ts";
import { PDFDocument, grayscale } from "pdf-lib";
export async function download(
  images: {
    source: HTMLCanvasElement;
    frame: { x: number; y: number; dpi: number };
  }[],
  { pages, pw, ph, h, paper }: ReturnType<typeof layout>,

  lines: boolean,
  mark?: HTMLCanvasElement,
) {
  const pdf = await PDFDocument.create();

  const logo = mark && (await pdf.embedPng(mark.toDataURL()));
  const canvas = document.createElement("canvas");
  for (const sheet of pages) {
    const page = pdf.addPage([pw * 72, ph * 72]);
    for (const p of sheet) {
      const {
        source,
        frame: { x, y, dpi },
      } = images[p.image];
      const resolution = Math.max(150, Math.min(300, dpi));
      canvas.width = Math.round(p.printWidth * resolution);
      canvas.height = Math.round(h * resolution);
      const ctx = canvas.getContext("2d")!;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(
        source,
        x + p.x * dpi,
        y + p.y * dpi,
        p.cropWidth * dpi,
        p.cropHeight * dpi,
        0,
        0,
        canvas.width,
        canvas.height,
      );
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/jpeg", 0.94),
      );
      if (!blob) throw new Error("Image encoding failed");
      const image = await pdf.embedJpg(await blob.arrayBuffer());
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
        x: pw * 72 - watermark.right - watermark.width,
        y: watermark.bottom,
        width: watermark.width,
        height: watermark.height,
      });
    }
    page.drawText(
      "Print at 100% (actual size)    /    Sheet " +
        pdf.getPageCount() +
        " of " +
        pages.length,
      { x: 20, y: 6, size: 8 },
    );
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
