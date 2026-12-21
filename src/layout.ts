export const seam = 1 / 8;
const trimGap = 3 / 16; // Inches between separate inserts on the print sheet.
export const sizes = {
  Card: [2.5, 3.5],
  "Full pocket": [2.7, 3.75],
  "Top loader": [3.3, 4.5],
};
export const papers = {
  A3: [297 / 25.4, 420 / 25.4],
  A4: [210 / 25.4, 297 / 25.4],
  A5: [148 / 25.4, 210 / 25.4],
  "US Letter": [8.5, 11],
  "US Legal": [8.5, 14],
  "US Tabloid": [11, 17],
};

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

// Coordinates and dash lengths are in inches, measured from the top left.
export const pdfGuidePoints = 0.7;
export function previewGuideStyle(scale: number, expanded: boolean) {
  return {
    width: (expanded ? 3 : 2) / scale,
    // Keep half-pixel edges stable across equivalent floating-point calculations.
    snap: (edge: number) => Math.round(edge * scale + 1e-7) / scale,
  };
}

export const cutDash = [1 / 12, 1 / 18];

// Scissors in PDF points, centered vertically on the first horizontal cut.
export const scissorsPath = [
  "M 6 -3 C 6 -6 2 -6 2 -3 C 2 0 6 0 6 -3 Z",
  "M 6 3 C 6 6 2 6 2 3 C 2 0 6 0 6 3 Z",
  "M 5.5 -1.5 L 15 3.5 M 5.5 1.5 L 15 -3.5",
].join(" ");

export function cutGuides(
  sheet: { left: number; top: number; printWidth: number }[],
  { pw, ph, h }: { pw: number; ph: number; h: number },
  strokeWidth: number,
  snap = (edge: number) => edge,
) {
  // The inside of the stroke meets the trim edge. Shared edges stay
  // centered so their extensions in the margins mark the exact cut.
  function edges(bounds: (piece: (typeof sheet)[number]) => [number, number]) {
    const offsets = new Map<number, number>();
    for (const piece of sheet) {
      const [start, end] = bounds(piece);
      for (const edge of [start, end]) {
        const key = Number(edge.toFixed(8));
        const offset = ((edge === start ? -1 : 1) * strokeWidth) / 2;
        const previous = offsets.get(key);
        offsets.set(
          key,
          previous === undefined || previous === offset ? offset : 0,
        );
      }
    }
    return offsets;
  }

  const guides = [];
  for (const [edge, offset] of edges((p) => [p.top, p.top + h])) {
    const y = snap(edge) + offset;
    let x: number = guides.length ? 0 : 17 / 72;
    // Touching rows have no gutter. Keep the guide only in exposed paper.
    if (offset === 0) {
      const adjacent = sheet
        .filter(
          (p) =>
            Math.abs(edge - p.top) < 1e-8 || Math.abs(edge - p.top - h) < 1e-8,
        )
        .sort((a, b) => a.left - b.left);
      for (const p of adjacent) {
        const left = snap(p.left);
        if (left > x) guides.push({ x1: x, y1: y, x2: left, y2: y });
        x = Math.max(x, snap(p.left + p.printWidth));
      }
    }
    guides.push({ x1: x, y1: y, x2: pw, y2: y });
  }

  // Only keep uninterrupted segments that follow at least one insert edge.
  for (const [edge, offset] of edges((p) => [p.left, p.left + p.printWidth])) {
    const x = snap(edge) + offset;
    let y = 0;
    let hasEdge = false;
    for (const p of sheet) {
      const right = p.left + p.printWidth;
      if (edge < p.left - 1e-8 || edge > right + 1e-8) continue;
      if (edge <= p.left + 1e-8 || edge >= right - 1e-8) {
        if (offset === 0) {
          if (snap(p.top) > y)
            guides.push({ x1: x, y1: y, x2: x, y2: snap(p.top) });
          y = snap(p.top + h);
        }
        hasEdge = true;
        continue;
      }
      if (hasEdge && snap(p.top) > y)
        guides.push({ x1: x, y1: y, x2: x, y2: snap(p.top) });
      y = snap(p.top + h);
      hasEdge = false;
    }
    if (hasEdge) guides.push({ x1: x, y1: y, x2: x, y2: ph });
  }
  return guides;
}
