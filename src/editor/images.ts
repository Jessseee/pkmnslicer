export function transform(
  image: HTMLCanvasElement | HTMLImageElement,
  rotate = false,
) {
  const scale = Math.min(1, Math.sqrt(16e6 / (image.width * image.height)));
  const c = document.createElement("canvas");
  c.width = Math.max(
    1,
    Math.round((rotate ? image.height : image.width) * scale),
  );
  c.height = Math.max(
    1,
    Math.round((rotate ? image.width : image.height) * scale),
  );
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, c.width, c.height);
  if (rotate) {
    ctx.translate(c.width, 0);
    ctx.rotate(Math.PI / 2);
  }
  ctx.scale(scale, scale);
  ctx.drawImage(image, 0, 0);
  return {
    source: c,
    thumbnail: thumbnail(c),
    zoom: 1,
    cx: c.width / 2,
    cy: c.height / 2,
  };
}
export function thumbnail(c: HTMLCanvasElement) {
  const thumb = document.createElement("canvas");
  const ratio = 72 / Math.max(c.width, c.height);
  thumb.width = Math.max(1, Math.round(c.width * ratio));
  thumb.height = Math.max(1, Math.round(c.height * ratio));
  thumb.getContext("2d")!.drawImage(c, 0, 0, thumb.width, thumb.height);
  return thumb.toDataURL();
}
export async function decode(blob: Blob) {
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function restoreImage(blob: Blob) {
  const image = await decode(blob);
  const canvas = document.createElement("canvas");
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  canvas.getContext("2d")!.drawImage(image, 0, 0);
  return canvas;
}
