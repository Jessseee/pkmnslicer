export const seam = 1 / 8;
export const sizes = {
  Card: [2.5, 3.5],
  "Full pocket": [2.7, 3.75],
  "Top loader": [3.3, 4.5],
};
export const papers = { "US Letter": [8.5, 11], A4: [210 / 25.4, 297 / 25.4] };

export type PocketLayout = {
  cols: number;
  rows: number;
  empty: number[];
  links: number[];
};

export function imageGrid(
  { cols, rows, empty, links }: PocketLayout,
  size: keyof typeof sizes,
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
  size: keyof typeof sizes,
  align: boolean,
  paper: keyof typeof papers,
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
    const dy = down * h + (down - 1) * seam <= ph - 0.5 ? seam : 0;
    // A linked pair always includes its physical seam. Only shrink the
    // whitespace between separate pieces when it unlocks another column.
    const across = Math.floor(available / w);

    const rows: Piece[][] = [];
    const singles = batch.filter((p) => p.printWidth === w);
    const doubles = batch.filter((p) => p.printWidth > w);
    let next = 0;
    // Place wide pieces first, then fill leftover row space with singles.
    // Two pairs may fit on landscape paper with a smaller gutter.
    let pairIndex = 0;
    while (pairIndex < doubles.length) {
      const row = [doubles[pairIndex++]];
      let used = row[0].printWidth;
      if (pairIndex < doubles.length && 2 * used <= available) {
        row.push(doubles[pairIndex++]);
        used *= 2;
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
        seam,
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
  const portrait = pack(short, long),
    landscape = pack(long, short);
  const plan =
    landscape.pages.length < portrait.pages.length ? landscape : portrait;
  return { grids, count: batch.length, h, ...plan };
}
