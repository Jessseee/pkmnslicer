import assert from "node:assert/strict";
import test from "node:test";
import { crop, adjustCrop } from "../../src/editor/crop.ts";

const photo = {
  source: { width: 1200, height: 800 },
  cx: 600,
  cy: 400,
  zoom: 1,
};
const grid = { width: 4, height: 4 };

test("pan stops at the image edges without leaving blank space", () => {
  const frame = crop({ ...photo, cx: -500, cy: 1200, zoom: 2 }, grid);
  assert.deepEqual(frame, { dpi: 100, x: 0, y: 400, w: 400, h: 400 });
});

test("zoom keeps the image point under the cursor fixed", () => {
  const before = crop(photo, grid);
  const after = crop(
    { ...photo, ...adjustCrop(before, photo.zoom, 2, 0.25, 0.75) },
    grid,
  );
  assert.equal(after.x + after.w * 0.25, before.x + before.w * 0.25);
  assert.equal(after.y + after.h * 0.75, before.y + before.h * 0.75);
  assert.equal(after.dpi, before.dpi / 2);
});
