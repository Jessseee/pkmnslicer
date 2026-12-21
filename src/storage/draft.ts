import { papers, sizes } from "../settings.ts";
import type { EditorState, Photo, PocketLayout } from "../types.ts";

export type Draft<T = HTMLCanvasElement> = Omit<EditorState, "photos"> & {
  photos: (Omit<Photo, "source" | "thumbnail"> & { source: T })[];
};

export class DraftConflict extends Error {
  readonly revision: string | undefined;
  get cleared() {
    return this.revision === undefined;
  }
  constructor(current: unknown) {
    super("Draft changed in another tab");
    this.revision = revisionOf(current);
  }
}

function revisionOf(token: unknown) {
  return typeof token === "string" ? token : undefined;
}

function validLayout({ rows, cols, empty, links }: PocketLayout) {
  return (
    [rows, cols].every((n) => Number.isInteger(n) && n >= 1 && n <= 4) &&
    [empty, links].every(
      (list) =>
        Array.isArray(list) &&
        list.length <= rows * cols &&
        list.every((i) => Number.isInteger(i) && i >= 0 && i < rows * cols),
    ) &&
    links.every(
      (i) =>
        (i + 1) % cols !== 0 &&
        !links.includes(i + 1) &&
        !empty.includes(i) &&
        !empty.includes(i + 1),
    )
  );
}

function valid(d: Draft<string>) {
  return (
    Object.hasOwn(sizes, d.size) &&
    Object.hasOwn(papers, d.paper) &&
    [d.align, d.lines, d.editingPockets, d.showSheets].every(
      (v) => typeof v === "boolean",
    ) &&
    Number.isSafeInteger(d.sheetIndex) &&
    d.sheetIndex >= 0 &&
    validLayout(d.defaults) &&
    Array.isArray(d.photos) &&
    Number.isInteger(d.selected) &&
    d.selected >= 0 &&
    d.selected < Math.max(1, d.photos.length) &&
    d.photos.every(
      (p) =>
        typeof p.name === "string" &&
        typeof p.source === "string" &&
        validLayout(p.layout) &&
        [p.cx, p.cy, p.zoom].every(Number.isFinite) &&
        p.zoom >= 1 &&
        p.zoom <= 8,
    )
  );
}

function png(canvas: HTMLCanvasElement) {
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (blob) =>
        blob ? resolve(blob) : reject(new Error("Image encoding failed")),
      "image/png",
    ),
  );
}

export async function openDraft() {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("pkmnslicer", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("draft");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  db.onversionchange = () => db.close();

  // Canvases are immutable. Copies share one PNG and crop edits only write metadata.
  const ids = new WeakMap<HTMLCanvasElement, string>();
  let saved = new Set<string>();
  let revision: string | undefined;

  async function restore(decode: (blob: Blob) => Promise<HTMLCanvasElement>) {
    const records = await new Promise<Map<IDBValidKey, unknown>>(
      (resolve, reject) => {
        const store = db.transaction("draft").objectStore("draft");
        const keys = store.getAllKeys();
        const values = store.getAll();
        store.transaction.oncomplete = () =>
          resolve(
            new Map(keys.result.map((key, i) => [key, values.result[i]])),
          );
        store.transaction.onabort = () => reject(store.transaction.error);
      },
    );
    if (!records.size) return;
    const draft = records.get("editor") as Draft<string>;
    const token = records.get("revision");
    revision = revisionOf(token);
    if (!revision || !valid(draft)) throw new Error("Invalid draft");
    const sources = new Map<string, HTMLCanvasElement>();
    for (const { source } of draft.photos) {
      if (sources.has(source)) continue;
      const blob = records.get(source);
      if (!(blob instanceof Blob) || blob.type !== "image/png")
        throw new Error("Invalid image");
      const canvas = await decode(blob);
      ids.set(canvas, source);
      sources.set(source, canvas);
    }
    saved = new Set(sources.keys());
    return {
      ...draft,
      photos: draft.photos.map((p) => ({
        ...p,
        source: sources.get(p.source)!,
      })),
    };
  }

  async function save(draft: Draft, overwrite?: DraftConflict) {
    const added = new Map<string, HTMLCanvasElement>();
    const photos = draft.photos.map(({ source, ...photo }) => {
      let id = ids.get(source);
      if (!id) {
        id = crypto.randomUUID();
        ids.set(source, id);
      }
      if (overwrite || !saved.has(id)) added.set(id, source);
      return { ...photo, source: id };
    });
    const blobs = new Map<string, Blob>();
    for (const [id, canvas] of added) blobs.set(id, await png(canvas));
    const next = new Set(photos.map((p) => p.source));
    const token = crypto.randomUUID();
    // Another tab may have removed our images. Replace all records atomically.
    await write(overwrite ? overwrite.revision : revision, (store) => {
      if (overwrite) store.clear();
      else for (const id of saved) if (!next.has(id)) store.delete(id);
      for (const [id, blob] of blobs) store.put(blob, id);
      store.put({ ...draft, photos }, "editor");
      store.put(token, "revision");
    });
    saved = next;
    revision = token;
  }

  function write(
    expected: string | undefined,
    change: (store: IDBObjectStore) => void,
  ) {
    return new Promise<void>((resolve, reject) => {
      const tx = db.transaction("draft", "readwrite");
      const store = tx.objectStore("draft");
      const current = store.get("revision");
      current.onsuccess = () => {
        // Check and modify in the same transaction, including for clears.
        if (revisionOf(current.result) !== expected) {
          reject(new DraftConflict(current.result));
          tx.abort();
          return;
        }
        change(store);
      };
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error);
    });
  }

  async function clear() {
    await write(revision, (store) => store.clear());
    saved.clear();
    revision = undefined;
  }

  // Check only the revision when returning to a tab. Writes still check atomically.
  function checkRevision() {
    const expected = revision;
    return new Promise<void>((resolve, reject) => {
      const request = db
        .transaction("draft")
        .objectStore("draft")
        .get("revision");
      request.onsuccess = () => {
        if (revision === expected && revisionOf(request.result) !== expected)
          reject(new DraftConflict(request.result));
        else resolve();
      };
      request.onerror = () => reject(request.error);
    });
  }

  return { restore, save, clear, checkRevision, close: () => db.close() };
}
