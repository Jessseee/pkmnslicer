import test from "node:test";
import assert from "node:assert/strict";
import {
  pdfGuidePoints,
  previewGuideStyle,
  cutGuides,
  imageGrid,
  layout,
  sizes,
  papers,
} from "../src/layout.ts";
test("pieces fit printable bounds without overlap", () => {
  for (const size of Object.keys(sizes) as (keyof typeof sizes)[])
    for (const paper of Object.keys(papers) as (keyof typeof papers)[])
      for (let cols = 1; cols <= 4; cols++)
        for (let rows = 1; rows <= 4; rows++)
          for (const align of [true, false]) {
            const g = layout(
              [{ cols, rows, empty: [], links: [] }],
              size,
              align,
              paper,
            );
            assert.equal(g.pages.flat().length, cols * rows);
            for (const sheet of g.pages)
              for (const [i, p] of sheet.entries()) {
                assert.ok(
                  p.left >= 0.24999 &&
                    p.top >= 0.24999 &&
                    p.left + p.printWidth <= g.pw - 0.24999 &&
                    p.top + g.h <= g.ph - 0.24999,
                );
                for (const q of sheet.slice(0, i))
                  assert.ok(
                    p.top >= q.top + g.h - 1e-6 ||
                      p.left >= q.left + q.printWidth - 1e-6,
                  );
              }
          }
});
test("links span a seam and preserve aspect ratio, empty pockets keep their place", () => {
  for (const align of [true, false]) {
    const g = imageGrid(
      { cols: 4, rows: 1, empty: [2], links: [0] },
      "Card",
      align,
    );
    const [pair, last] = g.pieces;
    assert.equal(pair.printWidth, 5.125);
    assert.ok(
      Math.abs(pair.cropWidth / pair.cropHeight - pair.printWidth / g.h) <
        1e-10,
    );
    assert.equal(last.x, 3 * (2.5 + g.gap));
  }
});
test("A5 switches to landscape for wide merged inserts without scaling", () => {
  const pair = { cols: 2, rows: 1, empty: [], links: [0] };
  for (const size of ["Full pocket", "Top loader"] as const) {
    const g = layout([pair], size, true, "A5");
    assert.deepEqual([g.pw, g.ph], [210 / 25.4, 148 / 25.4]);
    assert.equal(g.pages[0][0].printWidth, 2 * sizes[size][0] + 0.125);
  }
});
test("nine merged card pairs fit on one landscape A3 sheet", () => {
  const g = layout(
    Array(9).fill({ cols: 2, rows: 1, empty: [], links: [0] }),
    "Card",
    true,
    "A3",
  );
  assert.deepEqual([g.pw, g.ph], [420 / 25.4, 297 / 25.4]);
  assert.equal(g.pages.length, 1);
  assert.equal(g.pages[0].length, 9);
});
test("two full-pocket images share three landscape Letter sheets", () => {
  const g = layout(
    Array(2).fill({ cols: 3, rows: 3, empty: [], links: [] }),
    "Full pocket",
    true,
    "US Letter",
  );
  assert.deepEqual(
    g.pages.map((page) => page.length),
    [6, 6, 6],
  );
  assert.equal(g.pw, 11);
  assert.deepEqual(
    g.pages[1].map((p) => p.image),
    [0, 0, 0, 1, 1, 1],
  );
});
test("batch packing preserves every crop and linked pair without overlap", () => {
  for (const size of Object.keys(sizes) as (keyof typeof sizes)[])
    for (const paper of Object.keys(papers) as (keyof typeof papers)[]) {
      const g = layout(
        Array(7).fill({
          cols: 4,
          rows: 4,
          empty: [3, 7],
          links: [0, 5, 8, 10, 14],
        }),
        size,
        true,
        paper,
      );
      const placed = g.pages.flat();
      for (let image = 0; image < 7; image++) {
        assert.deepEqual(
          placed
            .filter((p) => p.image === image)
            .map((p) => p.i)
            .sort((a, b) => a - b),
          [0, 2, 4, 5, 8, 10, 12, 13, 14],
        );
      }
      for (const sheet of g.pages)
        for (const [i, p] of sheet.entries()) {
          assert.ok(
            p.left >= 0.24999 &&
              p.top >= 0.24999 &&
              p.left + p.printWidth <= g.pw - 0.24999 &&
              p.top + g.h <= g.ph - 0.24999,
          );
          for (const q of sheet.slice(0, i))
            assert.ok(
              p.top >= q.top + g.h - 1e-6 ||
                p.left >= q.left + q.printWidth - 1e-6,
            );
        }
    }
});
test("mixed grids share size and preserve source indices across skipped images", () => {
  const configs = [
    { cols: 3, rows: 3, empty: [8], links: [0] },
    { cols: 1, rows: 1, empty: [0], links: [] },
    { cols: 2, rows: 1, empty: [], links: [0] },
    { cols: 1, rows: 1, empty: [], links: [] },
  ];
  for (const size of Object.keys(sizes) as (keyof typeof sizes)[]) {
    const g = layout(configs, size, true, "A4");
    const [w, h] = sizes[size];
    assert.equal(g.count, 9);
    assert.deepEqual(
      g.grids.map((grid) => grid.pieces.length),
      [7, 0, 1, 1],
    );
    assert.equal(g.h, h);
    assert.equal(g.grids[2].width, 2 * w + 0.125);
    assert.equal(g.grids[3].height, h);
    const pieces = g.pages.flat();
    assert.equal(pieces.length, 9);
    assert.equal(
      pieces.filter((p) => p.image === 2)[0].printWidth,
      2 * w + 0.125,
    );
    assert.equal(pieces.filter((p) => p.image === 3)[0].printWidth, w);
    assert.ok(pieces.every((p) => p.image !== 1));
  }
});

test("cut guides span the sheet and share touching edges", () => {
  const guides = cutGuides(
    [
      { left: 1, top: 1, printWidth: 2 },
      { left: 3, top: 1, printWidth: 2 },
    ],
    { pw: 6, ph: 5, h: 3 },
    0.02,
  );
  assert.equal(guides.length, 6);
  assert.deepEqual(
    guides.filter((g) => g.y1 === g.y2),
    [
      { x1: 17 / 72, y1: 0.99, x2: 6, y2: 0.99 },
      { x1: 0, y1: 4.01, x2: 6, y2: 4.01 },
    ],
  );
  assert.deepEqual(
    guides.filter((g) => g.x1 === 3),
    [
      { x1: 3, y1: 0, x2: 3, y2: 1 },
      { x1: 3, y1: 4, x2: 3, y2: 5 },
    ],
  );
});

test("vertical guides skip the margin above merged artwork", () => {
  const guides = cutGuides(
    [
      { left: 1, top: 1, printWidth: 4 },
      { left: 1, top: 4, printWidth: 2 },
    ],
    { pw: 6, ph: 8, h: 3 },
    0.02,
  );
  assert.deepEqual(
    guides.filter((g) => g.x1 === 3.01),
    [{ x1: 3.01, y1: 4, x2: 3.01, y2: 8 }],
  );
});

test("vertical guides skip empty gaps between merged inserts and the margin below", () => {
  const guides = cutGuides(
    [
      { left: 1, top: 1, printWidth: 2 },
      { left: 1, top: 4, printWidth: 4 },
      { left: 1, top: 7, printWidth: 4 },
    ],
    { pw: 6, ph: 10, h: 2 },
    0.02,
  );
  assert.deepEqual(
    guides.filter((g) => g.x1 === 3.01),
    [{ x1: 3.01, y1: 0, x2: 3.01, y2: 4 }],
  );
});

test("print gutters widen independently of pocket seams and merged widths", () => {
  for (const align of [true, false]) {
    const plan = layout(
      [{ cols: 2, rows: 2, empty: [], links: [0] }],
      "Full pocket",
      align,
      "A4",
    );
    const [pair, left, right] = plan.pages[0];
    assert.equal(pair.printWidth, 2 * sizes["Full pocket"][0] + 1 / 8);
    assert.ok(Math.abs(left.top - pair.top - plan.h - 3 / 16) < 1e-8);
    assert.ok(
      Math.abs(right.left - left.left - left.printWidth - 3 / 16) < 1e-8,
    );
  }
});

test("tight sheets use available space without dropping a column or row", () => {
  const config = { cols: 3, rows: 3, empty: [], links: [] };
  const a4 = layout([config], "Card", true, "A4");
  const letter = layout([config], "Card", true, "US Letter");
  assert.equal(a4.pages[0].length, 9);
  assert.equal(letter.pages[0].length, 9);
  assert.ok(Math.abs(a4.pages[0][0].left - 0.25) < 1e-8);
  assert.equal(letter.pages[0][0].top, 0.25);
});

test("shared cuts stay in exposed paper when guides are drawn last", () => {
  const sheet = [
    { left: 1, top: 1, printWidth: 2 },
    { left: 3, top: 1, printWidth: 2 },
    { left: 1, top: 4, printWidth: 4 },
  ];
  const guides = cutGuides(sheet, { pw: 6, ph: 8, h: 3 }, 0.02);
  assert.deepEqual(
    guides.filter((g) => g.y1 === 4 && g.y2 === 4),
    [
      { x1: 0, y1: 4, x2: 1, y2: 4 },
      { x1: 5, y1: 4, x2: 6, y2: 4 },
    ],
  );
  assert.deepEqual(
    guides.filter((g) => g.x1 === 3),
    [{ x1: 3, y1: 0, x2: 3, y2: 1 }],
  );
});

test("the full guide stroke stays outside artwork in previews and PDFs", () => {
  for (const size of Object.keys(sizes) as (keyof typeof sizes)[])
    for (const paper of Object.keys(papers) as (keyof typeof papers)[])
      for (const links of [[], [0], [0, 2, 4, 6, 8]]) {
        const plan = layout(
          [{ rows: 4, cols: 4, links, empty: [] }],
          size,
          true,
          paper,
        );
        for (const sheet of plan.pages)
          for (const pixels of [600, 2200, 0]) {
            const scale = pixels / Math.max(plan.pw, plan.ph);
            const { snap, width } = scale
              ? previewGuideStyle(scale, pixels === 2200)
              : { snap: (edge: number) => edge, width: pdfGuidePoints / 72 };
            for (const { x1, y1, x2, y2 } of cutGuides(
              sheet,
              plan,
              width,
              snap,
            )) {
              const dx = x1 === x2 ? width / 2 : 0;
              const dy = y1 === y2 ? width / 2 : 0;
              for (const p of sheet)
                assert.ok(
                  x2 + dx <= snap(p.left) + 1e-6 ||
                    x1 - dx >= snap(p.left + p.printWidth) - 1e-6 ||
                    y2 + dy <= snap(p.top) + 1e-6 ||
                    y1 - dy >= snap(p.top + plan.h) - 1e-6,
                  `${size}, ${paper}, ${pixels || "PDF"}`,
                );
            }
          }
      }
});
