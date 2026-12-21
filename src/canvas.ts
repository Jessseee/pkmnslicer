// Resizing clears the bitmap and resets all context state. Reuse it for pan and zoom.
export function prepareCanvas(
  canvas: HTMLCanvasElement,
  width: number,
  height: number,
) {
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  ctx.resetTransform();
  ctx.setLineDash([]);
  ctx.clearRect(0, 0, width, height);
  return ctx;
}
