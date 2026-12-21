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
