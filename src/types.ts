import type { papers, sizes } from "./settings.ts";

export type PaperSize = keyof typeof papers;
export type PocketSize = keyof typeof sizes;

export type PocketLayout = {
  cols: number;
  rows: number;
  empty: number[];
  links: number[];
};

export type Photo = {
  layout: PocketLayout;
  name: string;
  source: HTMLCanvasElement;
  thumbnail: string;
  zoom: number;
  cx: number;
  cy: number;
};

export type EditorState = {
  photos: Photo[];
  defaults: PocketLayout;
  selected: number;
  size: PocketSize;
  paper: PaperSize;
  align: boolean;
  lines: boolean;
  editingPockets: boolean;
  showSheets: boolean;
  sheetIndex: number;
};
