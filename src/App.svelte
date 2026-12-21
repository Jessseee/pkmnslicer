<script lang="ts">
  import { onMount, untrack } from "svelte";
  import AutoHeight from "./components/AutoHeight.svelte";
  import { fly } from "svelte/transition";
  import { prefersReducedMotion } from "svelte/motion";
  import { openDraft, type Draft, type Photo } from "./draft.ts";
  import { createWatermark, watermark } from "./watermark.ts";
  import ActionButton from "./components/ActionButton.svelte";
  import ArrowButton from "./components/ArrowButton.svelte";
  import Callout from "./components/Callout.svelte";
  import Checkbox from "./components/Checkbox.svelte";
  import PocketOverlay from "./components/PocketOverlay.svelte";
  import Modal from "./components/Modal.svelte";
  import Panel from "./components/Panel.svelte";
  import Privacy from "./components/Privacy.svelte";
  import PrintTips from "./components/PrintTips.svelte";
  import ReplaceImage from "./components/ReplaceImage.svelte";
  import SelectField from "./components/SelectField.svelte";
  import {
    ArrowUpRight,
    GitFork,
    Info,
    Maximize2,
    ChevronRight,
    X,
    Upload,
    Plus,
    Copy,
    Trash2,
    RotateCw,
    Undo2,
    Move,
    Download,
    Grid2X2,
    Printer,
    Image as Picture,
    LockKeyhole,
    TriangleAlert,
  } from "@lucide/svelte";
  import {
    cutDash,
    previewGuideStyle,
    cutGuides,
    scissorsPath,
    layout,
    imageGrid,
    type PocketLayout,
    papers,
    sizes,
  } from "./layout.ts";
  let size = $state<keyof typeof sizes>("Full pocket"),
    paper = $state<keyof typeof papers>("A4"),
    align = $state(true),
    lines = $state(true);
  let selected = $state(0),
    loading = $state(false),
    error = $state(""),
    busy = $state(false);
  let guide: PrintTips;
  let replacement: HTMLInputElement,
    input: HTMLInputElement,
    canvas = $state<HTMLCanvasElement>();
  const photos = $state<Photo[]>([]);
  const active = $derived(photos[selected]);
  let thumbnailStrip = $state<HTMLDivElement>();
  let stripWidth = $state(0);

  $effect(() => {
    const strip = thumbnailStrip;
    if (!strip || !stripWidth || !active) return;
    const item = strip.children[selected] as HTMLElement | undefined;
    if (!item) return;
    // Scroll only the strip so the page stays put while editing.
    const left = item.offsetLeft;
    const right = left + item.offsetWidth;
    if (left < strip.scrollLeft) strip.scrollLeft = left;
    else if (right > strip.scrollLeft + stripWidth) strip.scrollLeft = right - stripWidth;
  });

  const source = $derived(active?.source);
  const zoom = $derived(active?.zoom ?? 1);
  const defaults = $state<PocketLayout>({
    rows: 3,
    cols: 3,
    links: [],
    empty: [],
  });
  let editingPockets = $state(true);
  const settings = $derived(active?.layout ?? defaults);
  const plan = $derived(
    layout(
      photos.map((photo) => photo.layout),
      size,
      align,
      paper,
    ),
  );
  const grid = $derived(
    plan.grids[selected] ?? imageGrid(defaults, size, align),
  );
  const count = $derived(plan.count);

  function resizeLayout(axis: "rows" | "cols", value: number) {
    if (settings[axis] === value) return;
    settings[axis] = value;
    settings.empty = [];
    settings.links = [];
  }

  const clamp = (v: number, max: number) => Math.min(max, Math.max(0, v));
  function crop(
    { source, zoom, cx, cy }: Photo,
    grid: ReturnType<typeof imageGrid>,
  ) {
    const dpi =
      Math.min(source.width / grid.width, source.height / grid.height) / zoom;
    const w = grid.width * dpi,
      h = grid.height * dpi;
    return {
      dpi,
      w,
      h,
      x: clamp(cx - w / 2, source.width - w),
      y: clamp(cy - h / 2, source.height - h),
    };
  }
  const frame = $derived(active ? crop(active, grid) : undefined);
  let mark = $state<HTMLCanvasElement>();
  let inlineCanvas = $state<HTMLCanvasElement>();
  let largeCanvas = $state<HTMLCanvasElement>();
  let showSheets = $state(false);
  let expanded = $state(false);
  let sheetIndex = $state(0);
  let store = $state.raw<Awaited<ReturnType<typeof openDraft>>>();
  let restoring = $state(true);
  let confirmClear = $state(false);
  let clearing = $state(false);
  let storageWarning = $state("");
  let saving = $state(false);
  let showSaving = $state(false);

  // Debounce only the label. Writes still start immediately on every edit.
  $effect(() => {
    const next = saving;
    if (showSaving === next) return;
    const timer = window.setTimeout(() => (showSaving = next), 400);
    return () => window.clearTimeout(timer);
  });

  let hasDraft = $state(false);
  let pending: Draft | undefined;
  let restoreFailed = false;
  let firstSnapshot = true;

  onMount(() => {
    void restoreDraft();
    return () => store?.close();
  });

  async function restoreDraft() {
    try {
      store = await openDraft();
      const draft = await store.restore(async (blob) => {
        const image = await decode(blob);
        const canvas = document.createElement("canvas");
        canvas.width = image.naturalWidth;
        canvas.height = image.naturalHeight;
        canvas.getContext("2d")!.drawImage(image, 0, 0);
        return canvas;
      });
      if (!draft) return;
      const restored = draft.photos.map((photo) => ({
        ...photo,
        thumbnail: thumbnail(photo.source),
      }));
      Object.assign(defaults, draft.defaults);
      photos.push(...restored);
      ({ selected, size, paper, align, lines, editingPockets, showSheets, sheetIndex } = draft);
      hasDraft = true;
    } catch {
      restoreFailed = true;
      storageWarning = store
        ? "Couldn’t restore your draft. Clear it to enable saving again."
        : "Browser storage is unavailable. Changes won’t survive a refresh.";
    } finally {
      restoring = false;
    }
  }

  $effect(() => {
    if (restoring || !store || clearing || restoreFailed) return;
    const draft: Draft = {
      photos: photos.map(({ source, layout, name, zoom, cx, cy }) => ({
        source, layout: $state.snapshot(layout), name, zoom, cx, cy,
      })),
      defaults: $state.snapshot(defaults),
      selected, size, paper, align, lines, editingPockets, showSheets, sheetIndex,
    };
    if (firstSnapshot) {
      firstSnapshot = false;
      return;
    }
    pending = draft;
    untrack(() => void flushDraft());
  });

  async function flushDraft() {
    if (!store || saving) return;
    saving = true;
    while (pending) {
      const draft = pending;
      pending = undefined;
      try {
        await store.save(draft);
        hasDraft = true;
        storageWarning = "";
      } catch {
        storageWarning = "Changes weren’t saved. Check browser storage or whether another tab changed this draft.";
      }
    }
    saving = false;
  }

  async function clearDraft() {
    if (!store || !confirmClear || clearing || saving || loading || busy) return;
    confirmClear = false;
    clearing = true;
    try {
      await store.clear();
      photos.length = 0;
      pointers.clear();
      Object.assign(defaults, { rows: 3, cols: 3, links: [], empty: [] });
      selected = sheetIndex = 0;
      size = "Full pocket";
      paper = "A4";
      align = lines = editingPockets = true;
      showSheets = expanded = false;
      storageWarning = error = "";
      hasDraft = restoreFailed = false;
    } catch {
      storageWarning = "Couldn’t clear this browser’s draft.";
    } finally {
      // Resuming autosave should not write an empty draft.
      firstSnapshot = true;
      clearing = false;
    }
  }

  const currentSheet = $derived(Math.min(sheetIndex, plan.pages.length - 1));
  $effect(() => {
    const sheetCanvas = expanded ? largeCanvas : inlineCanvas;
    const sheet = plan.pages[currentSheet];
    if (!sheetCanvas || !sheet) return;
    const scale = (expanded ? 2200 : 600) / Math.max(plan.pw, plan.ph);
    sheetCanvas.width = Math.round(plan.pw * scale);
    sheetCanvas.height = Math.round(plan.ph * scale);
    const ctx = sheetCanvas.getContext("2d")!;
    ctx.scale(scale, scale);
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, plan.pw, plan.ph);
    // Rasterize each trim edge once so the image and its dash meet on a pixel boundary.
    const { snap, width } = previewGuideStyle(scale, expanded);
    for (const piece of sheet) {
      const left = snap(piece.left);
      const top = snap(piece.top);
      const photo = photos[piece.image];
      const { x, y, dpi } = crop(photo, plan.grids[piece.image]);
      ctx.drawImage(
        photo.source,
        x + piece.x * dpi,
        y + piece.y * dpi,
        piece.cropWidth * dpi,
        piece.cropHeight * dpi,
        left,
        top,
        snap(piece.left + piece.printWidth) - left,
        snap(piece.top + plan.h) - top,
      );
    }
    ctx.strokeStyle = "#64748b";
    ctx.lineWidth = width;
    if (lines) {
      const guides = cutGuides(sheet, plan, ctx.lineWidth, snap);
      ctx.save();
      ctx.translate(0, guides[0].y1);
      ctx.scale(1 / 72, 1 / 72);
      ctx.lineWidth = 1.2;
      ctx.stroke(new Path2D(scissorsPath));
      ctx.restore();
      ctx.setLineDash(cutDash);
      ctx.beginPath();
      for (const { x1, y1, x2, y2 } of guides) {
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
      }
      ctx.stroke();
    }
    if (expanded) {
      ctx.fillStyle = "black";
      ctx.font = `${8 / 72}px Arial, sans-serif`;
      ctx.fillText(
        `Print at 100% (actual size)    /    Sheet ${currentSheet + 1} of ${plan.pages.length}`,
        20 / 72,
        plan.ph - 6 / 72,
      );
    }
    if (mark) {
      ctx.drawImage(
        mark,
        plan.pw - (watermark.right + watermark.width) / 72,
        plan.ph - (watermark.bottom + watermark.height) / 72,
        watermark.width / 72,
        watermark.height / 72,
      );
    }
  });
  function reset() {
    if (!active) return;
    active.zoom = 1;
    active.cx = active.source.width / 2;
    active.cy = active.source.height / 2;
  }
  function duplicate() {
    if (!active) return;
    // Rotation and replacement create new canvases, so copies can share the pixels.
    const copy = { ...active, layout: $state.snapshot(active.layout) };
    photos.splice(selected + 1, 0, copy);
    selected++;
  }
  function remove() {
    photos.splice(selected, 1);
    selected = Math.max(0, Math.min(selected, photos.length - 1));
  }
  function transform(
    image: HTMLCanvasElement | HTMLImageElement,
    rotate = false,
  ) {
    const scale = Math.min(1, Math.sqrt(16e6 / (image.width * image.height)));
    const c = document.createElement("canvas");
    c.width = Math.max(
      1,
      Math.round((rotate ? image.height : image.width) * scale),
    );
    c.height = Math.max(
      1,
      Math.round((rotate ? image.width : image.height) * scale),
    );
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, c.width, c.height);
    if (rotate) {
      ctx.translate(c.width, 0);
      ctx.rotate(Math.PI / 2);
    }
    ctx.scale(scale, scale);
    ctx.drawImage(image, 0, 0);
    return {
      source: c,
      thumbnail: thumbnail(c),
      zoom: 1,
      cx: c.width / 2,
      cy: c.height / 2,
    };
  }
  function thumbnail(c: HTMLCanvasElement) {
    const thumb = document.createElement("canvas");
    const ratio = 72 / Math.max(c.width, c.height);
    thumb.width = Math.max(1, Math.round(c.width * ratio));
    thumb.height = Math.max(1, Math.round(c.height * ratio));
    thumb.getContext("2d")!.drawImage(c, 0, 0, thumb.width, thumb.height);
    return thumb.toDataURL();
  }
  async function decode(blob: Blob) {
    const url = URL.createObjectURL(blob);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      return img;
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  async function openFiles(files?: FileList | null, replace = false) {
    if (!files?.length || restoring || confirmClear || clearing || loading || busy) return;
    const inherited = $state.snapshot(settings);
    const batch = Array.from(files ?? []);
    const start = replace ? selected : photos.length;
    loading = true;
    error = "";
    const failed: string[] = [];
    for (const file of batch) {
      try {
        const img = await decode(file);
        const photo = {
          name: file.name,
          layout: replace ? photos[start].layout : structuredClone(inherited),
          ...transform(img),
        };
        if (replace) photos[start] = photo;
        else photos.push(photo);
      } catch {
        failed.push(file.name);
      }
    }
    if (photos[start]) selected = start;
    if (failed.length) error = "Could not open " + failed.join(", ");
    loading = false;
  }
  $effect(() => {
    if (!canvas) return;
    const k = 1400 / Math.max(grid.width, grid.height);
    canvas.width = Math.round(grid.width * k);
    canvas.height = Math.round(grid.height * k);
    const ctx = canvas.getContext("2d")!;
    // Canvas strokes straddle their path. Keep the full outline inside the bitmap.
    const borderWidth = align ? 3 : 5;
    const inset = borderWidth / 2;
    if (!align) {
      // Draw once so fractional pocket boundaries and linked print crops
      // cannot leave seams in the continuous binder preview.
      const { width, height } = canvas;
      if (source && frame) {
        ctx.drawImage(
          source,
          frame.x,
          frame.y,
          frame.w,
          frame.h,
          0,
          0,
          width,
          height,
        );
      } else {
        ctx.fillStyle = "#e2e8f0";
        ctx.fillRect(0, 0, width, height);
      }
      const { cols, rows, empty, links } = settings;
      ctx.beginPath();
      for (let i = 0; i < cols * rows; i++) {
        if (links.includes(i - 1)) continue;
        const col = i % cols;
        const row = Math.floor(i / cols);
        const span = links.includes(i) ? 2 : 1;
        const left = Math.round((col * width) / cols);
        const top = Math.round((row * height) / rows);
        const w = Math.round(((col + span) * width) / cols) - left;
        const h = Math.round(((row + 1) * height) / rows) - top;
        if (empty.includes(i)) ctx.clearRect(left, top, w, h);
        const x = Math.max(left, inset);
        const y = Math.max(top, inset);
        ctx.rect(
          x,
          y,
          Math.min(left + w, width - inset) - x,
          Math.min(top + h, height - inset) - y,
        );
      }
      // A light outline keeps the dark divider visible over dark artwork.
      ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
      ctx.lineWidth = borderWidth + 4;
      ctx.stroke();
      ctx.strokeStyle = "#334155";
      ctx.lineWidth = borderWidth;
      ctx.stroke();
      return;
    }
    ctx.scale(k, k);
    for (const p of grid.pieces) {
      if (source && frame)
        ctx.drawImage(
          source,
          frame.x + p.x * frame.dpi,
          frame.y + p.y * frame.dpi,
          p.cropWidth * frame.dpi,
          p.cropHeight * frame.dpi,
          p.x,
          p.y,
          p.cropWidth,
          p.cropHeight,
        );
      else {
        ctx.fillStyle = "#e2e8f0";
        ctx.fillRect(p.x, p.y, p.cropWidth, p.cropHeight);
      }
    }
    ctx.resetTransform();
    ctx.strokeStyle = "#64748b88";
    ctx.lineWidth = borderWidth;
    for (const p of grid.pieces) {
      const x = Math.round(p.x * k);
      const y = Math.round(p.y * k);
      ctx.strokeRect(
        x + inset,
        y + inset,
        Math.round((p.x + p.cropWidth) * k) - x - ctx.lineWidth,
        Math.round((p.y + p.cropHeight) * k) - y - ctx.lineWidth,
      );
    }
  });
  function adjust(z: number, x = 0.5, y = 0.5, dx = 0, dy = 0) {
    const f = frame;
    if (!f) return;
    z = Math.max(1, Math.min(8, z));
    const ratio = zoom / z;
    active.cx = f.x + f.w * (x - dx + (0.5 - x) * ratio);
    active.cy = f.y + f.h * (y - dy + (0.5 - y) * ratio);
    active.zoom = z;
  }
  const pointers = new Map<number, [number, number]>();
  function gesture() {
    const [a, b] = pointers.values();
    return b
      ? [
          (a[0] + b[0]) / 2,
          (a[1] + b[1]) / 2,
          Math.hypot(a[0] - b[0], a[1] - b[1]) || 1,
        ]
      : [...a, 1];
  }
  function move(e: PointerEvent) {
    if (!canvas) return;
    if (!pointers.has(e.pointerId)) return;
    const [x, y, d] = gesture();
    pointers.set(e.pointerId, [e.offsetX, e.offsetY]);
    const [u, v, s] = gesture(),
      w = canvas.clientWidth,
      h = canvas.clientHeight;
    adjust((zoom * s) / d, u / w, v / h, (u - x) / w, (v - y) / h);
  }
  const toggle = (list: number[], i: number) =>
    list.includes(i) ? list.filter((n) => n !== i) : [...list, i];
  async function save() {
    if (!source || !frame) return;
    busy = true;
    error = "";
    const args = [
      photos.map((photo, index) => ({
        source: photo.source,
        frame: crop(photo, plan.grids[index]),
      })),
      plan,
      lines,
      mark,
    ] as const;
    try {
      await (await import("./pdf.ts")).download(...args);
    } catch {
      error = "PDF export failed. Try a smaller picture.";
    } finally {
      busy = false;
    }
  }
</script>

<svelte:window
  onkeydown={(event) => {
    if (!expanded) return;
    if (event.key === "ArrowLeft" && currentSheet > 0)
      sheetIndex = currentSheet - 1;
    if (event.key === "ArrowRight" && currentSheet < plan.pages.length - 1)
      sheetIndex = currentSheet + 1;
  }}
  ondragover={(e) => e.preventDefault()}
  ondrop={(e) => {
    e.preventDefault();
    openFiles(e.dataTransfer?.files);
  }}
/>
<div
  class="relative isolate min-h-dvh max-[1180px]:pb-14 bg-linear-to-tr from-white to-[#daffff] bg-fixed text-[15px] leading-normal text-slate-700"
>
  <img
    class="fixed right-0 bottom-0 -z-10 w-[min(42vw,550px)]"
    src="/pokeball.svg"
    alt=""
  />
  {#snippet sourceLink(classes: string)}
    <a
      href="https://github.com/Jessseee/pkmnslicer"
      target="_blank"
      rel="noopener noreferrer"
      title="View source on GitHub"
      class={["items-center gap-1 rounded-xl p-2 transition-colors focus-visible:outline-red-600", classes]}
    >
      <GitFork size={15} aria-hidden="true" />
      Source
      <ArrowUpRight size={12} class="-ml-0.5" aria-hidden="true" />
      <span class="sr-only">on GitHub (opens in a new tab)</span>
    </a>
  {/snippet}
  <header class="bg-white shadow-md">
    <nav
      class="mx-auto flex max-w-[980px] items-center gap-1 px-3 py-2 text-lg font-black tracking-tight text-slate-800 sm:p-4 sm:text-xl"
    >
      <button
        type="button"
        class="group relative shrink-0 cursor-help rounded-md focus-visible:outline-red-600"
        aria-labelledby="hm01-tip"
        onkeydown={(event) => {
          if (event.key === "Escape") event.currentTarget.blur();
        }}
      >
        <img
          width="30"
          height="30"
          src="/hm01.png"
          alt=""
          onload={(event) => {
            if (event.currentTarget instanceof HTMLImageElement)
              mark = createWatermark(event.currentTarget);
          }}
        />
        <span
          id="hm01-tip"
          role="tooltip"
          class="pointer-events-none absolute top-full -left-1 z-10 mt-2 w-max rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium tracking-normal text-slate-600 opacity-0 shadow-sm before:absolute before:-top-[5px] before:left-[14px] before:size-2 before:rotate-45 before:border-t before:border-l before:border-slate-200 before:bg-white transition-opacity group-hover:opacity-100 group-focus:opacity-100 motion-reduce:transition-none"
        >
          HM01 - Cut
        </span>
      </button>
      <h1>PkmnSlicer <span class="sr-only">Pokémon Binder Insert Maker</span></h1>
      <div
        class="ml-auto flex items-center gap-2 tracking-normal sm:gap-3"
      >
        <small
          role="status"
          aria-busy={saving}
          class="flex items-center gap-1 text-[11px] font-medium whitespace-nowrap text-slate-500 sm:gap-1.5 sm:text-xs"
        >
          {#if storageWarning}
            <TriangleAlert size={14} class="shrink-0 text-amber-700" />
          {:else}
            <LockKeyhole size={13} class="shrink-0" />
          {/if}
          <span class="max-[350px]:sr-only">
            {#if restoring}
              Restoring…
            {:else if clearing}
              Clearing…
            {:else if storageWarning}
              <span class="max-sm:sr-only">Progress not saved</span>
              <span aria-hidden="true" class="text-amber-800 sm:hidden">Unsaved</span>
            {:else if showSaving}
              Saving…
            {:else}
              <span class="max-sm:sr-only">Progress is stored on your device</span>
              <span aria-hidden="true" class="sm:hidden">{hasDraft ? "Saved" : "On device"}</span>
            {/if}
          </span>
        </small>
        <button
          type="button"
          title="Clear draft"
          class="flex h-11 shrink-0 cursor-pointer items-center justify-center gap-1 rounded-xl px-2 text-xs font-semibold text-slate-600 enabled:hover:bg-red-50 enabled:hover:text-red-600 focus-visible:outline-red-600 disabled:cursor-default disabled:text-slate-400"
          disabled={restoring || clearing || loading || busy || (!hasDraft && !(storageWarning && store))}
          aria-haspopup="dialog"
          onclick={() => (confirmClear = true)}
        >
          <Trash2 size={15} aria-hidden="true" />
          Clear draft
        </button>
      </div>
      {@render sourceLink("hidden min-[781px]:flex shrink-0 text-sm font-bold tracking-normal text-slate-600 hover:bg-slate-100 hover:text-slate-900")}
    </nav>
  </header>
  <PrintTips bind:this={guide} />
  <Modal
    bind:open={confirmClear}
    label="Clear draft?"
    class="m-auto w-[calc(100%-2rem)] max-w-sm rounded-[20px] bg-white p-5 text-slate-700 shadow-xl sm:p-6"
  >
    <h2 class="flex items-center gap-2 text-xl font-black tracking-tight text-slate-800">
      <span class="rounded-full bg-red-50 p-2 text-red-600">
        <Trash2 size={20} />
      </span>
      Clear draft?
    </h2>
    <p class="mt-3 text-sm leading-relaxed">
      This will remove all images and edits from this browser and reset your print settings.
      You can’t undo this.
    </p>
    <div class="mt-5 flex gap-2 text-sm font-bold">
      <button
        type="button"
        class="flex-1 cursor-pointer rounded-xl border-2 border-slate-300 py-2.5 hover:bg-slate-100 focus-visible:outline-slate-500"
        onclick={() => (confirmClear = false)}
      >Cancel</button>
      <button
        type="button"
        class="flex-1 cursor-pointer rounded-xl border-2 border-red-700 bg-red-600 py-2.5 text-white hover:bg-red-700 focus-visible:outline-red-600 disabled:cursor-wait disabled:opacity-50"
        disabled={saving}
        onclick={clearDraft}
      >Clear draft</button>
    </div>
  </Modal>
  <main
    inert={restoring || clearing}
    class="mx-auto grid max-w-[540px] items-start gap-3.5 p-3 min-[781px]:max-w-[980px] min-[781px]:grid-cols-[1.45fr_1fr] min-[781px]:gap-5 min-[781px]:p-4 min-[781px]:pt-6"
  >
    <div class="min-w-0">
      <Panel
        icon={Picture}
        title="Binder preview"
        detail={`${settings.cols} × ${settings.rows}`}
      >
        <input
          hidden
          multiple
          bind:this={input}
          type="file"
          accept="image/*"
          onchange={() => {
            openFiles(input.files);
            input.value = "";
          }}
        />
        <AutoHeight>
          {#if active}
            <div
              in:fly={{ y: -4, opacity: 0.5, duration: prefersReducedMotion.current ? 0 : 160 }}
              class="grid min-w-0 gap-2"
            >
              <div class="@container flex min-w-0 items-center gap-1.5">
                <strong class={["shrink-0", "@max-[350px]:hidden", photos.length > 1 && "max-[781px]:hidden"]}>
                  {selected + 1} / {photos.length}
                </strong>
                <span role="status" class="min-w-0 flex-1 truncate text-sm" title={active.name}>
                  {loading ? "Loading images…" : active.name}
                </span>
                <div role="group" aria-label="Image actions" class="flex shrink-0 items-center gap-0.5">
                  <button
                    class="flex h-9 min-w-9 cursor-pointer items-center justify-center gap-1 rounded-lg border-2 border-slate-300 text-sm font-bold hover:border-red-400 disabled:opacity-50 @min-[400px]:px-2"
                    aria-label="Add images"
                    title="Add images"
                    disabled={loading || busy}
                    onclick={() => input.click()}
                  >
                    <Plus size={17} /><span class="@max-[400px]:hidden">Add images</span>
                  </button>
                  {#each [
                    { icon: ReplaceImage, label: "Replace selected image", action: () => replacement.click() },
                    { icon: Copy, label: "Duplicate selected image", action: duplicate },
                    { icon: Undo2, label: "Reset crop and zoom", action: reset },
                    { icon: Trash2, label: "Remove selected image", action: remove },
                  ] as { icon: Icon, label, action }}
                    <button
                      class={[
                        "grid size-9 cursor-pointer place-items-center rounded-lg disabled:opacity-50",
                        action === remove ? "hover:bg-red-50 hover:text-red-600" : "hover:bg-slate-100 hover:text-slate-900",
                      ]}
                      aria-label={label}
                      title={label}
                      disabled={loading || busy}
                      onclick={action}
                    >
                      <Icon size={18} />
                    </button>
                  {/each}
                </div>
              </div>
              {#if photos.length > 1}
                <div
                  in:fly={{ y: -4, opacity: 0.5, duration: prefersReducedMotion.current ? 0 : 160 }}
                  bind:this={thumbnailStrip}
                  bind:clientWidth={stripWidth}
                  class="relative flex min-w-0 gap-2 overflow-x-auto overscroll-x-contain motion-safe:scroll-smooth [scrollbar-width:thin]"
                  role="group"
                  aria-label="Imported images"
                >
                  {#each photos as photo, index (photo)}
                    <button
                      aria-pressed={selected === index}
                      aria-label={"Edit image " + (index + 1) + ": " + photo.name}
                      title={photo.name}
                      class="relative size-14 shrink-0 cursor-pointer overflow-hidden rounded-lg border-3 border-slate-200 bg-slate-50 aria-pressed:border-red-500"
                      onclick={() => (selected = index)}
                    >
                      <img
                        class="size-full object-contain"
                        src={photo.thumbnail}
                        alt=""
                      />
                      <span
                        class="absolute inset-x-0 bottom-0 flex justify-between bg-slate-800/85 px-1 text-[11px] text-white"
                      >
                        {index + 1}<span>
                          {photo.layout.cols}×{photo.layout.rows}
                        </span>
                      </span>
                    </button>
                  {/each}
                </div>
                <div
                  role="group"
                  aria-label="Image navigation"
                  class="grid grid-cols-[1fr_auto_1fr] items-center gap-3 min-[781px]:hidden"
                >
                  <ArrowButton
                    direction="left"
                    label="Previous image"
                    disabled={selected === 0 || loading || busy}
                    onclick={() => selected--}
                  />
                  <span role="status" class="text-sm font-bold tabular-nums">
                    Image {selected + 1} of {photos.length}
                  </span>
                  <ArrowButton
                    direction="right"
                    label="Next image"
                    disabled={selected === photos.length - 1 || loading || busy}
                    onclick={() => selected++}
                  />
                </div>
              {/if}
            </div>
          {:else}
            <ActionButton primary disabled={loading} onclick={() => input.click()}>
              <Upload size={19} />
              {#if loading}
                Loading images…
              {:else}
                Choose images <span class="hidden text-sm font-medium sm:inline">or drop them here</span>
              {/if}
            </ActionButton>
          {/if}
        </AutoHeight>
        <input
          hidden
          type="file"
          accept="image/*"
          bind:this={replacement}
          onchange={() => {
            openFiles(replacement.files, true);
            replacement.value = "";
          }}
        />
        <div
          role="group"
          aria-label="Preview tools"
          class="grid grid-cols-2 rounded-xl bg-slate-100 p-0.5 text-sm font-bold"
        >
          <span
            aria-hidden="true"
            class={[
              "pointer-events-none col-start-1 row-start-1 rounded-lg bg-white shadow-sm motion-safe:transition-transform motion-safe:duration-200 motion-safe:ease-out",
              !editingPockets && "translate-x-full",
            ]}
          ></span>
          {#each [true, false] as edit}
            <button
              class={[
                "relative row-start-1 flex min-h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg hover:text-red-600 focus-visible:outline-red-600 aria-pressed:text-red-600 motion-safe:transition-colors",
                edit ? "col-start-1" : "col-start-2",
              ]}
              aria-pressed={editingPockets === edit}
              onclick={() => (editingPockets = edit)}
            >
              {#if edit}
                <Grid2X2 size={17} />Edit pockets
              {:else}
                <Move size={17} />Position image
              {/if}
            </button>
          {/each}
        </div>
        <AutoHeight>
          <div
            class="relative grid min-h-[260px] place-items-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 bg-[radial-gradient(circle,var(--color-slate-300)_1px,transparent_1.5px)] bg-size-[16px_16px] bg-center p-4"
          >
            <div
              class="relative"
              style:width={"min(100%, " +
                (480 * grid.width) / grid.height +
                "px)"}
            >
              <canvas
                bind:this={canvas}
                class={[
                  "block w-full rounded-md",
                  source && !editingPockets && "touch-none cursor-grab active:cursor-grabbing",
                ]}
                aria-label="Binder preview. Use arrow keys to move the picture."
                inert={editingPockets}
                tabindex={source && !editingPockets ? 0 : -1}
                onpointerdown={(e) => {
                  if (source) {
                    e.currentTarget.setPointerCapture(e.pointerId);
                    pointers.set(e.pointerId, [e.offsetX, e.offsetY]);
                  }
                }}
                onpointermove={move}
                onlostpointercapture={(e) => pointers.delete(e.pointerId)}
                onwheel={(e) => {
                  if (source) {
                    e.preventDefault();
                    adjust(
                      zoom * Math.exp(-e.deltaY * 0.0015),
                      e.offsetX / e.currentTarget.clientWidth,
                      e.offsetY / e.currentTarget.clientHeight,
                    );
                  }
                }}
                onkeydown={(e) => {
                  const arrows: Record<string, number[]> = {
                    ArrowLeft: [-1, 0],
                    ArrowRight: [1, 0],
                    ArrowDown: [0, 1],
                    ArrowUp: [0, -1],
                  };
                  const delta = arrows[e.key];
                  if (delta && source) {
                    e.preventDefault();
                    adjust(zoom, 0.5, 0.5, delta[0] * 0.03, delta[1] * 0.03);
                  }
                }}
              ></canvas>
              {#if editingPockets}
                <PocketOverlay
                  layout={settings}
                  {grid}
                  onPocket={(i) => {
                    settings.empty = toggle(settings.empty, i);
                    settings.links = settings.links.filter((n) => n !== i && n !== i - 1);
                  }}
                  onLink={(i) => (settings.links = toggle(settings.links, i))}
                />
              {/if}
            </div>
          </div>
        </AutoHeight>
        <AutoHeight>
          <!-- Both toolsets size the same grid cell, keeping the card stable across modes. -->
          <div class="grid min-w-0">
            <div
              inert={!editingPockets}
              class="col-start-1 row-start-1 grid min-w-0 content-start gap-2 inert:opacity-0 motion-safe:transition-[opacity,translate] motion-safe:duration-200 motion-safe:ease-out motion-safe:inert:-translate-x-1.5 inert:duration-0"
            >
              <div class="@container grid grid-cols-2 gap-2 text-sm">
                {#each ["Columns", "Rows"] as field, j}
                  <div role="group" aria-label={field} class="grid items-center gap-0.5 @min-[416px]:grid-cols-[auto_1fr] @min-[416px]:gap-2">
                    <strong class="text-[13px]">{field}</strong>
                    <div class="grid grid-cols-4 rounded-xl bg-slate-100 p-0.5">
                      {#each [1, 2, 3, 4] as n}
                        <button
                          class="h-8 cursor-pointer rounded-[10px] border-2 border-transparent font-bold motion-safe:transition-colors hover:bg-slate-200 focus-visible:outline-red-600 aria-pressed:border-red-400 aria-pressed:bg-white aria-pressed:text-red-600"
                          aria-pressed={(j ? settings.rows : settings.cols) === n}
                          onclick={() => resizeLayout(j ? "rows" : "cols", n)}
                        >
                          {n}
                        </button>
                      {/each}
                    </div>
                  </div>
                {/each}
              </div>
              <p class="text-[13px] leading-snug text-slate-600">
                <span class="min-[781px]:hidden">Tap</span><span class="max-[781px]:hidden">Click</span>
                a pocket to empty or restore it, or a chain to merge or split.
              </p>
            </div>
            <div
              inert={editingPockets}
              class="col-start-1 row-start-1 grid min-w-0 content-start gap-2 inert:opacity-0 motion-safe:transition-[opacity,translate] motion-safe:duration-200 motion-safe:ease-out motion-safe:inert:translate-x-1.5 inert:duration-0"
            >
              {#if source && frame}
                <div class="flex min-w-0 items-center gap-3 text-sm font-semibold">
                  <button
                    class="flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border-2 border-slate-300 px-2 hover:border-red-400 disabled:opacity-50"
                    disabled={loading || busy}
                    onclick={() => source && Object.assign(active, transform(source, true))}
                  >
                    <RotateCw size={16} />Rotate
                  </button>
                  <label class="flex min-w-0 flex-1 items-center gap-2 tabular-nums">
                    Zoom <input
                      class="min-w-0 flex-1 accent-red-600"
                      type="range"
                      min="1"
                      max="8"
                      step=".01"
                      value={zoom}
                      oninput={(e) => adjust(+e.currentTarget.value)}
                    />{zoom.toFixed(1)}×
                  </label>
                </div>
                <p class="text-[13px] leading-snug text-slate-600">
                  Drag to position · <span class="min-[781px]:hidden">Pinch</span><span class="max-[781px]:hidden">Scroll</span> to zoom · {Math.round(frame.dpi)} DPI
                  {frame.dpi < 170 ? "(may print soft)" : ""}
                </p>
              {:else}
                <p class="text-[13px] leading-snug text-slate-600">Choose or drop images to position them in the preview.</p>
              {/if}
            </div>
          </div>
          {#if storageWarning}
            <p role="alert" class="text-sm text-amber-800">{storageWarning}</p>
          {/if}
          {#if error}<p class="text-sm text-red-700" role="alert">{error}</p>{/if}
        </AutoHeight>
      </Panel>
    </div>
    <aside class="grid min-w-0 gap-3.5">
      <Panel icon={Printer} title="Print settings">
        {#snippet action()}
          <button
            type="button"
            class="flex shrink-0 cursor-pointer items-center gap-1 rounded-full bg-slate-100 px-3 py-1 -mb-1 text-sm font-bold hover:bg-red-50 hover:text-red-600 focus-visible:outline-red-600"
            aria-haspopup="dialog"
            onclick={() => guide.open()}
          >
            <Info size={16} /> Print tips
          </button>
        {/snippet}
        <SelectField label="Size" bind:value={size}>
          {#each Object.entries(sizes) as [name, [w, h]]}
            <option value={name}>{name} · {w} × {h} in</option>
          {/each}
        </SelectField>
        <Checkbox label="Align across ⅛″ pocket seams" bind:checked={align} />
        <SelectField label="Paper" bind:value={paper}>
          {#each Object.keys(papers) as name}
            <option>{name}</option>
          {/each}
        </SelectField>
        <Checkbox label="Include cut lines" bind:checked={lines} />
        <p class="text-sm text-slate-600" aria-live="polite">
          {count} piece{count === 1 ? "" : "s"} on {plan.pages.length} sheet{plan
            .pages.length === 1
            ? ""
            : "s"} · {plan.pw > plan.ph ? "Landscape" : "Portrait"} · Print at 100%
          actual size
        </p>
        {#if plan.pages.length}
          {#snippet sheetNavigation()}
            <div
              role="group"
              aria-label="Print sheet navigation"
              class="grid grid-cols-[1fr_auto_1fr] items-center gap-3"
            >
              <ArrowButton
                direction="left"
                label="Previous sheet"
                disabled={currentSheet === 0}
                onclick={() => (sheetIndex = currentSheet - 1)}
              />
              <span role="status" class="font-bold tabular-nums">
                {currentSheet + 1} / {plan.pages.length}
              </span>
              <ArrowButton
                direction="right"
                label="Next sheet"
                disabled={currentSheet === plan.pages.length - 1}
                onclick={() => (sheetIndex = currentSheet + 1)}
              />
            </div>
          {/snippet}
          <div class="-my-2 flex items-center text-sm">
            <button
              type="button"
              class="group flex min-h-11 cursor-pointer items-center gap-1 font-bold hover:text-red-600"
              aria-expanded={showSheets}
              onclick={() => (showSheets = !showSheets)}
            >
              <ChevronRight size={16} class="group-aria-expanded:rotate-90" />
              Preview print sheets
            </button>
            <button
              type="button"
              class="group grid size-11 cursor-pointer place-items-center text-slate-500 hover:text-red-600"
              aria-label="Full screen preview"
              title="Full screen preview"
              aria-haspopup="dialog"
              onclick={() => (expanded = true)}
            >
              <span class="rounded-md p-1.5 group-hover:bg-red-50">
                <Maximize2 size={15} />
              </span>
            </button>
          </div>
          {#if showSheets}
            <div class="grid gap-2 rounded-xl bg-slate-100 p-3 text-sm">
              <canvas
                bind:this={inlineCanvas}
                aria-label="Print sheet preview"
                class="w-full bg-white shadow-sm"
              ></canvas>
              {@render sheetNavigation()}
            </div>
          {/if}
          <Modal
            bind:open={expanded}
            label="Full screen print preview"
            class="m-0 h-dvh max-h-none w-full max-w-none overscroll-contain bg-slate-100 text-slate-700 open:grid open:grid-rows-[auto_minmax(0,1fr)_auto]"
          >
            <div class="flex items-center justify-between bg-white px-4 py-1 shadow-sm">
              <h2 class="font-black text-slate-800">Print preview · {paper}</h2>
              <form method="dialog">
                <button
                  aria-label="Close preview"
                  class="grid size-11 cursor-pointer place-items-center rounded-full hover:bg-red-50 hover:text-red-600"
                >
                  <X size={22} />
                </button>
              </form>
            </div>
            <div class="min-h-0 min-w-0 p-2 sm:p-4">
              <canvas
                bind:this={largeCanvas}
                aria-label="Full size print sheet"
                class="block h-full w-full object-contain drop-shadow-md"
              ></canvas>
            </div>
            <div class="bg-white p-3.5">
              <div class="mx-auto max-w-sm">
                {@render sheetNavigation()}
              </div>
            </div>
          </Modal>
        {/if}
        <ActionButton primary
          disabled={!source || !plan.pages.length || loading || busy}
          onclick={save}
        >
          <Download />{busy ? "Building PDF…" : "Download PDF"}
        </ActionButton>
      </Panel>
      <div class="grid gap-1.5 min-[781px]:gap-2">
        <Callout
          title="Play PkmnGuessr"
          tagline="Can you guess today’s Pokémon?"
          href="https://pkmnguessr.jessseee.com/"
          icon="/pkmnguessr.png"
        />
        <Callout
          title="TCG Collector"
          tagline="Track your Pokémon cards"
          href="https://www.tcgcollector.com/"
          icon="/tcgcollector.svg"
        />
      </div>
    </aside>
  </main>
  <footer
    class="absolute bottom-2 left-2 flex items-center gap-2 text-xs font-medium text-slate-500 max-[781px]:right-2 max-[781px]:justify-center min-[1180px]:fixed"
  >
    <Privacy />
    <span aria-hidden="true" class="size-1 rounded-full bg-slate-300 min-[781px]:hidden"></span>
    {@render sourceLink("flex h-11 hover:text-slate-800 min-[781px]:hidden")}
  </footer>
</div>
