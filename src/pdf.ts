import type { layout } from "./layout.ts";
import { PDFDocument, grayscale } from "pdf-lib";
export async function download(
  images: {
    source: HTMLCanvasElement;
    frame: { x: number; y: number; dpi: number };
  }[],
  { pages, pw, ph, h }: ReturnType<typeof layout>,

  lines: boolean,
) {
  const pdf = await PDFDocument.create();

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
      if (lines)
        page.drawRectangle({
          ...rect,
          borderWidth: 0.4,
          borderColor: grayscale(0.4),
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
  link.download = "binder.pdf";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
}
