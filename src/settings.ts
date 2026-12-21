import type { EditorState } from "./types.ts";

export const seam = 1 / 8;
export const trimGap = 3 / 16; // Inches between separate inserts on the print sheet.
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

export function initialState(): EditorState {
  return {
    photos: [],
    defaults: { rows: 3, cols: 3, links: [], empty: [] },
    selected: 0,
    size: "Full pocket",
    paper: "A4",
    align: true,
    lines: true,
    editingPockets: true,
    showSheets: false,
    sheetIndex: 0,
  };
}
