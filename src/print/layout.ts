import { sizes, papers, seam, trimGap } from "../settings.ts";
import type { PocketLayout, PocketSize, PaperSize } from "../types.ts";

export function imageGrid(
  { cols, rows, empty, links }: PocketLayout,
  size: PocketSize,
  align: boolean,
) {
  const [w, h] = sizes[size],
    gap = align ? seam : 0;
  const width = cols * w + (cols - 1) * gap,
    height = rows * h + (rows - 1) * gap;

  const pieces: {
    i: number;
    x: number;
    y: number;
    cropWidth: number;
    cropHeight: number;
    printWidth: number;
  }[] = [];
  for (let i = 0; i < cols * rows; i++) {
    if (empty.includes(i)) continue;
    const double = links.includes(i);
    const printWidth = double ? 2 * w + seam : w;
    const cropWidth = double ? 2 * w + gap : w;
    const cropHeight = (h * cropWidth) / printWidth;
    pieces.push({
      i,
      x: (i % cols) * (w + gap),
      y: Math.floor(i / cols) * (h + gap) + (h - cropHeight) / 2,
      cropWidth,
      cropHeight,
      printWidth,
    });
    if (double) i++;
  }

  return { width, height, w, h, gap, pieces };
}

export function layout(
  configs: PocketLayout[],
  size: PocketSize,
  align: boolean,
  paper: PaperSize,
) {
  const [w, h] = sizes[size];
  const grids = configs.map((config) => imageGrid(config, size, align));
  const batch = grids.flatMap((grid, image) =>
    grid.pieces.map((piece) => ({ ...piece, image })),
  );
  type Piece = (typeof batch)[number];

  function pack(pw: number, ph: number) {
    const available = pw - 0.5;
    const down = Math.floor((ph - 0.5) / h);
    // Keep the sheet capacity and reduce only the trim gap on tight sheets.
    const across = Math.floor(available / w);

    const rows: Piece[][] = [];
    const singles = batch.filter((p) => p.printWidth === w);
    const doubles = batch.filter((p) => p.printWidth > w);
    let next = 0;
    // Place wide pieces first, then fill leftover row space with singles.
    // Wide sheets can fit three merged pairs in one row.
    let pairIndex = 0;
    while (pairIndex < doubles.length) {
      const row = [doubles[pairIndex++]];
      let used = row[0].printWidth;
      while (
        pairIndex < doubles.length &&
        used + doubles[pairIndex].printWidth <= available
      ) {
        used += doubles[pairIndex].printWidth;
        row.push(doubles[pairIndex++]);
      }
      while (next < singles.length && used + w <= available + 1e-8) {
        row.push(singles[next++]);
        used += w;
      }
      rows.push(row);
    }
    while (next < singles.length) {
      rows.push(singles.slice(next, next + across));
      next += across;
    }
    const pages: (Piece & { left: number; top: number })[][] = [];
    for (let start = 0; start < rows.length; start += down) {
      const group = rows.slice(start, start + down);
      const dy =
        group.length > 1
          ? Math.min(
              trimGap,
              (ph - 0.5 - group.length * h) / (group.length - 1),
            )
          : 0;
      const top = (ph - group.length * h - (group.length - 1) * dy) / 2;
      const dx = group.reduce(
        (gap, row) =>
          row.length < 2
            ? gap
            : Math.min(
                gap,
                (available - row.reduce((sum, p) => sum + p.printWidth, 0)) /
                  (row.length - 1),
              ),
        trimGap,
      );
      const widths = group.map(
        (row) =>
          row.reduce((sum, p) => sum + p.printWidth, 0) + (row.length - 1) * dx,
      );
      const margin = (pw - Math.max(...widths)) / 2;
      pages.push(
        group.flatMap((row, r) => {
          let left = margin;
          return row.map((p) => {
            const placed = { ...p, left, top: top + r * (h + dy) };
            left += p.printWidth + dx;
            return placed;
          });
        }),
      );
    }
    return { pages, pw, ph };
  }
  const [short, long] = papers[paper];
  // A5 needs landscape for merged full pockets and top loaders.
  const landscape = pack(long, short);
  const portrait = batch.some((piece) => piece.printWidth > short - 0.5)
    ? null
    : pack(short, long);
  const plan =
    !portrait || landscape.pages.length < portrait.pages.length
      ? landscape
      : portrait;
  return { grids, paper, count: batch.length, h, ...plan };
}

export type ImageGrid = ReturnType<typeof imageGrid>;
export type PrintPlan = ReturnType<typeof layout>;
