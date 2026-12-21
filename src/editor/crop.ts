import type { ImageGrid } from "../print/layout.ts";
import type { Photo } from "../types.ts";

type CropInput = Pick<Photo, "zoom" | "cx" | "cy"> & {
  source: { width: number; height: number };
};
const clamp = (v: number, max: number) => Math.min(max, Math.max(0, v));
export function crop(
  { source, zoom, cx, cy }: CropInput,
  grid: Pick<ImageGrid, "width" | "height">,
) {
  const dpi =
    Math.min(source.width / grid.width, source.height / grid.height) / zoom;
  const w = grid.width * dpi,
    h = grid.height * dpi;
  return {
    dpi,
    w,
    h,
    x: clamp(cx - w / 2, source.width - w),
    y: clamp(cy - h / 2, source.height - h),
  };
}

export type Frame = ReturnType<typeof crop>;

export function sourceRect(
  frame: Frame,
  piece: ImageGrid["pieces"][number],
): [number, number, number, number] {
  return [
    frame.x + piece.x * frame.dpi,
    frame.y + piece.y * frame.dpi,
    piece.cropWidth * frame.dpi,
    piece.cropHeight * frame.dpi,
  ];
}

export function adjustCrop(
  frame: Frame,
  zoom: number,
  next: number,
  x = 0.5,
  y = 0.5,
  dx = 0,
  dy = 0,
) {
  const z = Math.max(1, Math.min(8, next));
  const ratio = zoom / z;
  return {
    zoom: z,
    cx: frame.x + frame.w * (x - dx + (0.5 - x) * ratio),
    cy: frame.y + frame.h * (y - dy + (0.5 - y) * ratio),
  };
}
