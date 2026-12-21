import { initialState } from "../settings.ts";
import { imageGrid, layout } from "../print/layout.ts";
import type { Photo } from "../types.ts";
import { adjustCrop, crop } from "./crop.ts";
import { decode, transform } from "./images.ts";

function toggle(list: number[], i: number) {
  return list.includes(i) ? list.filter((n) => n !== i) : [...list, i];
}

export class Editor {
  data = $state(initialState());
  loading = $state(false);
  busy = $state(false);
  error = $state("");
  active: Photo | undefined = $derived(this.data.photos[this.data.selected]);
  settings = $derived(this.active?.layout ?? this.data.defaults);
  plan = $derived(
    layout(
      this.data.photos.map((p) => p.layout),
      this.data.size,
      this.data.align,
      this.data.paper,
    ),
  );
  grid = $derived(
    this.plan.grids[this.data.selected] ??
      imageGrid(this.data.defaults, this.data.size, this.data.align),
  );
  frame = $derived(this.active ? crop(this.active, this.grid) : undefined);

  resize(axis: "rows" | "cols", value: number) {
    if (this.settings[axis] === value) return;
    this.settings[axis] = value;
    this.settings.empty = [];
    this.settings.links = [];
  }

  togglePocket(i: number) {
    const settings = this.settings;
    settings.empty = toggle(settings.empty, i);
    settings.links = settings.links.filter((n) => n !== i && n !== i - 1);
  }

  toggleLink(i: number) {
    this.settings.links = toggle(this.settings.links, i);
  }

  adjust(zoom: number, x = 0.5, y = 0.5, dx = 0, dy = 0) {
    if (this.active && this.frame)
      Object.assign(
        this.active,
        adjustCrop(this.frame, this.active.zoom, zoom, x, y, dx, dy),
      );
  }

  rotate() {
    if (this.active)
      Object.assign(this.active, transform(this.active.source, true));
  }

  reset() {
    const photo = this.active;
    if (!photo) return;
    photo.zoom = 1;
    photo.cx = photo.source.width / 2;
    photo.cy = photo.source.height / 2;
  }

  duplicate() {
    if (!this.active) return;
    const copy = {
      ...this.active,
      layout: $state.snapshot(this.active.layout),
    };
    this.data.photos.splice(this.data.selected + 1, 0, copy);
    this.data.selected++;
  }

  remove() {
    const data = this.data;
    data.photos.splice(data.selected, 1);
    data.selected = Math.max(
      0,
      Math.min(data.selected, data.photos.length - 1),
    );
  }

  async openFiles(files?: FileList | null, replace = false) {
    if (!files?.length || this.busy || this.loading) return;
    const inherited = $state.snapshot(this.settings);
    const { photos, selected } = this.data;
    const start = replace ? selected : photos.length;
    this.loading = true;
    this.error = "";
    const failed: string[] = [];
    for (const file of Array.from(files)) {
      try {
        const image = await decode(file);
        const photo = {
          name: file.name,
          layout: replace ? photos[start].layout : structuredClone(inherited),
          ...transform(image),
        };
        if (replace) photos[start] = photo;
        else photos.push(photo);
      } catch {
        failed.push(file.name);
      }
    }
    if (photos[start]) this.data.selected = start;
    if (failed.length) this.error = "Could not open " + failed.join(", ");
    this.loading = false;
  }
}
