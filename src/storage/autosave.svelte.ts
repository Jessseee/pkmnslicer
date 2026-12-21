import { onMount, untrack } from "svelte";
import type { Editor } from "../editor/editor.svelte.ts";
import { restoreImage, thumbnail } from "../editor/images.ts";
import { initialState } from "../settings.ts";
import { DraftConflict, openDraft, type Draft } from "./draft.ts";

// Keep immutable pixels and layout snapshots stable while panning and zooming.
function snapshotLayout(editor: Editor) {
  const { photos, ...settings } = editor.data;
  return {
    ...$state.snapshot(settings),
    photos: photos.map(({ source, layout, name }) => ({
      source,
      layout: $state.snapshot(layout),
      name,
    })),
  };
}

export function autosave(editor: Editor) {
  const status = $state({
    restoring: true,
    clearing: false,
    saving: false,
    showSaving: false,
    canClear: false,
    warning: "",
    conflict: undefined as DraftConflict | undefined,
    overwriting: false,
  });
  let store: Awaited<ReturnType<typeof openDraft>> | undefined;
  const layout = $derived(snapshotLayout(editor));
  let previousLayout: typeof layout | undefined;
  let skipInitial = true;
  let restoreFailed = false;
  let pending: Draft | undefined;
  let writing = false;
  let timer: number | undefined;

  function snapshot(): Draft {
    const photos = layout.photos.map((photo, index) => {
      const { zoom, cx, cy } = editor.data.photos[index];
      return { ...photo, zoom, cx, cy };
    });
    return { ...layout, photos };
  }

  async function overwrite() {
    if (
      !store ||
      !status.conflict ||
      status.overwriting ||
      editor.loading ||
      editor.busy
    )
      return;
    status.overwriting = status.saving = true;
    try {
      await store.save(snapshot(), status.conflict);
      skipInitial = true;
      status.conflict = undefined;
      status.warning = "";
      status.canClear = true;
    } catch (error) {
      if (!warnIfStale(error)) {
        status.warning =
          "Couldn’t save this draft. Your edits are still here. Try again.";
      } else if (!status.conflict?.cleared) {
        status.warning =
          "The draft changed again. Confirm again to replace that version.";
      }
    } finally {
      status.overwriting = status.saving = false;
    }
  }

  async function restore() {
    try {
      store = await openDraft();
      const draft = await store.restore(restoreImage);
      if (!draft) return;
      editor.data = {
        ...draft,
        photos: draft.photos.map((photo) => ({
          ...photo,
          thumbnail: thumbnail(photo.source),
        })),
      };
      status.canClear = true;
    } catch {
      restoreFailed = true;
      status.canClear = !!store;
      status.warning = store
        ? "Couldn’t restore your draft. Clear it to enable saving again."
        : "This tab can’t save your edits. Keep it open until you’ve downloaded your PDF.";
    } finally {
      status.restoring = false;
    }
  }

  function warnIfStale(error: unknown) {
    if (!(error instanceof DraftConflict)) return false;
    window.clearTimeout(timer);
    pending = undefined;
    status.conflict = error;
    status.canClear = false;
    status.warning = error.cleared
      ? "The saved draft is gone. This tab still has your edits, but saving is paused."
      : "Saving is paused in this tab so you can choose which version to keep.";
    return true;
  }

  async function checkTab() {
    if (
      !store ||
      status.restoring ||
      status.clearing ||
      status.saving ||
      status.conflict ||
      restoreFailed
    )
      return;
    try {
      await store.checkRevision();
    } catch (error) {
      // An edit started during the read will check the revision itself.
      if (!status.saving && !status.clearing) warnIfStale(error);
    }
  }

  async function flush() {
    window.clearTimeout(timer);
    if (!store || writing || !pending) return;
    const draft = pending;
    pending = undefined;
    writing = true;
    try {
      await store.save(draft);
      status.warning = "";
    } catch (error) {
      if (!warnIfStale(error))
        status.warning =
          "Changes weren’t saved. Keep this tab open and download your PDF before leaving.";
    } finally {
      writing = false;
      status.canClear = !status.conflict;
      if (pending) void flush();
      else status.saving = false;
    }
  }

  $effect(() => {
    if (
      status.restoring ||
      status.clearing ||
      status.conflict ||
      restoreFailed ||
      !store
    )
      return;
    const cropOnly = previousLayout === layout;
    previousLayout = layout;
    const draft = snapshot();
    if (skipInitial) {
      skipInitial = false;
      return;
    }
    pending = draft;
    status.saving = true;
    // Save discrete edits immediately. Coalesce only continuous crop changes.
    window.clearTimeout(timer);
    if (cropOnly) timer = window.setTimeout(flush, 150);
    else untrack(() => void flush());
  });

  // Short writes should not make the header flicker.
  $effect(() => {
    const next = status.saving;
    if (status.showSaving === next) return;
    const id = window.setTimeout(() => (status.showSaving = next), 400);
    return () => window.clearTimeout(id);
  });

  onMount(() => {
    void restore();
    function onVisibilityChange() {
      if (document.hidden) void flush();
      else void checkTab();
    }
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("focus", checkTab);
    window.addEventListener("pagehide", flush);
    window.addEventListener("pointerup", flush);
    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("focus", checkTab);
      window.removeEventListener("pagehide", flush);
      window.removeEventListener("pointerup", flush);
      window.clearTimeout(timer);
      store?.close();
    };
  });

  async function clear() {
    if (
      !store ||
      status.clearing ||
      status.conflict ||
      status.saving ||
      editor.loading ||
      editor.busy
    )
      return;
    status.clearing = true;
    try {
      await store.clear();
      editor.data = initialState();
      editor.error = "";
      status.warning = "";
      status.canClear = restoreFailed = false;
    } catch (error) {
      if (!warnIfStale(error))
        status.warning =
          "Couldn’t clear the draft. Your edits are still here. Try Clear draft again.";
    } finally {
      skipInitial = true;
      status.clearing = false;
    }
  }

  return { status, clear, overwrite };
}
export type DraftStatus = ReturnType<typeof autosave>["status"];
