import test from "node:test";
import assert from "node:assert/strict";
import { sizes, papers } from "../../src/settings.ts";
import { layout } from "../../src/print/layout.ts";
import {
  pdfGuidePoints,
  previewGuideStyle,
  cutGuides,
} from "../../src/print/cutGuides.ts";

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
