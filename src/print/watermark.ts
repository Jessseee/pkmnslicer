// Render once at 432 DPI so the preview and PDF use the same wordmark.
export const watermark = { width: 60, height: 12, right: 20, bottom: 3 };

export function createWatermark(logo: HTMLImageElement) {
  const canvas = document.createElement("canvas");
  canvas.width = watermark.width * 6;
  canvas.height = watermark.height * 6;
  const ctx = canvas.getContext("2d")!;
  ctx.scale(6, 6);
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, watermark.width, watermark.height);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(logo, 5, 5, 20, 20, 1, 1, 10, 10);
  ctx.font = "bold 8px Arial, sans-serif";
  ctx.fillStyle = "#666";
  ctx.fillText("PkmnSlicer", 14, 9, 45);

  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = pixels.data;
  for (let i = 0; i < data.length; i += 4) {
    const gray = (data[i] + data[i + 1] + data[i + 2]) / 3;
    data[i] = data[i + 1] = data[i + 2] = gray;
  }
  ctx.putImageData(pixels, 0, 0);
  return canvas;
}

export function watermarkLeft(widthInches: number) {
  return widthInches * 72 - watermark.right - watermark.width;
}

export function sheetLabel(number: number, total: number) {
  return `Print at 100% (actual size)    /    Sheet ${number} of ${total}`;
}
