<script lang="ts">
  import {
    ArrowUpRight,
    ChevronLeft,
    ChevronRight,
    Info,
    X,
    Layers,
    Scissors,
    Upload,
    Plus,
    Copy,
    Trash2,
    RotateCw,
    Undo2,
    Link,
    Download,
    Grid2X2,
    Printer,
    Image as Picture,
    Check,
    LockKeyhole,
  } from "@lucide/svelte";
  import {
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
  let guide: HTMLDialogElement;
  let replacement: HTMLInputElement,
    input: HTMLInputElement,
    canvas = $state<HTMLCanvasElement>();
  type Photo = {
    layout: PocketLayout;
    name: string;
    source: HTMLCanvasElement;
    thumbnail: string;
    zoom: number;
    cx: number;
    cy: number;
  };
  const photos = $state<Photo[]>([]);
  const active = $derived(photos[selected]);
  const source = $derived(active?.source);
  const zoom = $derived(active?.zoom ?? 1);
  const defaults = $state<PocketLayout>({
    rows: 3,
    cols: 3,
    links: [],
    empty: [],
  });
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
  function applyToAll() {
    for (const photo of photos) {
      if (photo !== active) photo.layout = $state.snapshot(settings);
    }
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
  let sheetCanvas = $state<HTMLCanvasElement>();
  let sheetIndex = $state(0);
  const currentSheet = $derived(Math.min(sheetIndex, plan.pages.length - 1));
  $effect(() => {
    const sheet = plan.pages[currentSheet];
    if (!sheetCanvas || !sheet) return;
    const scale = 600 / Math.max(plan.pw, plan.ph);
    sheetCanvas.width = Math.round(plan.pw * scale);
    sheetCanvas.height = Math.round(plan.ph * scale);
    const ctx = sheetCanvas.getContext("2d")!;
    ctx.scale(scale, scale);
    ctx.strokeStyle = "#64748b";
    ctx.lineWidth = 1 / scale;
    for (const piece of sheet) {
      const photo = photos[piece.image];
      const { x, y, dpi } = crop(photo, plan.grids[piece.image]);
      ctx.drawImage(
        photo.source,
        x + piece.x * dpi,
        y + piece.y * dpi,
        piece.cropWidth * dpi,
        piece.cropHeight * dpi,
        piece.left,
        piece.top,
        piece.printWidth,
        plan.h,
      );
      if (lines)
        ctx.strokeRect(piece.left, piece.top, piece.printWidth, plan.h);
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
    const thumb = document.createElement("canvas");
    const ratio = 72 / Math.max(c.width, c.height);
    thumb.width = Math.max(1, Math.round(c.width * ratio));
    thumb.height = Math.max(1, Math.round(c.height * ratio));
    thumb.getContext("2d")!.drawImage(c, 0, 0, thumb.width, thumb.height);
    return {
      source: c,
      thumbnail: thumb.toDataURL(),
      zoom: 1,
      cx: c.width / 2,
      cy: c.height / 2,
    };
  }
  async function openFiles(files?: FileList | null, replace = false) {
    if (!files?.length || loading || busy) return;
    const inherited = $state.snapshot(settings);
    const batch = Array.from(files ?? []);
    const start = replace ? selected : photos.length;
    loading = true;
    error = "";
    const failed: string[] = [];
    for (const file of batch) {
      const url = URL.createObjectURL(file);
      try {
        const img = new Image();
        img.src = url;
        await img.decode();
        const photo = {
          name: file.name,
          layout: replace ? photos[start].layout : structuredClone(inherited),
          ...transform(img),
        };
        if (replace) photos[start] = photo;
        else photos.push(photo);
      } catch {
        failed.push(file.name);
      } finally {
        URL.revokeObjectURL(url);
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
    ctx.strokeStyle = "#64748b88";
    ctx.lineWidth = 3;
    const inset = ctx.lineWidth / 2;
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
      // Stroke all edges together so shared borders are only painted once.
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
  ondragover={(e) => e.preventDefault()}
  ondrop={(e) => {
    e.preventDefault();
    openFiles(e.dataTransfer?.files);
  }}
/>
<div
  class="isolate min-h-dvh bg-linear-to-tr from-white to-[#daffff] bg-fixed text-[15px] leading-normal text-slate-700"
>
  <img
    class="fixed right-0 bottom-0 -z-10 w-[min(42vw,550px)]"
    src="/pokeball.svg"
    alt=""
  />
  <header class="bg-white shadow-md">
    <nav
      class="mx-auto flex max-w-[980px] items-center gap-1 p-4 text-xl font-black tracking-tight text-slate-800"
    >
      <img width="30" height="30" src="/hm01.png" alt="" />PkmnSlicer
      <small
        class="ml-auto flex items-center gap-2 text-[13px] font-semibold tracking-normal text-slate-500 max-[781px]:text-[11px] max-[539px]:hidden"
      >
        <LockKeyhole size={14} /> Images stay on your device
      </small>
      <button
        class="ml-3 flex cursor-pointer items-center gap-1.5 rounded-full bg-slate-100 px-3 py-2 text-sm font-bold tracking-normal hover:bg-red-50 hover:text-red-600 max-[539px]:ml-auto"
        aria-haspopup="dialog"
        onclick={() => guide.showModal()}
      >
        <Info size={17} /> Print tips
      </button>
    </nav>
  </header>
  <dialog
    bind:this={guide}
    aria-labelledby="guide-title"
    class="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto overscroll-contain rounded-[20px] bg-white text-slate-700 shadow-xl backdrop:bg-slate-950/45"
  >
    <div class="sticky top-0 flex items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
      <h2 id="guide-title" class="text-xl font-black tracking-tight text-slate-800">
        Artwork &amp; printing tips
      </h2>
      <button
        class="shrink-0 cursor-pointer rounded-full bg-slate-100 p-2 hover:bg-red-50 hover:text-red-600"
        aria-label="Close tips"
        onclick={() => guide.close()}
      >
        <X size={18} />
      </button>
    </div>
    <div class="grid gap-5 p-4 text-sm leading-relaxed sm:p-6">
      <section>
        <h3 class="mb-1 flex items-center gap-2 text-base font-bold text-slate-800">
          <Picture size={18} class="text-red-500" /> Find artwork
        </h3>
        {#snippet resource(label: string, href: string)}
          <a
            {href}
            target="_blank"
            rel="noopener noreferrer"
            class="font-bold text-red-700 underline underline-offset-2"
          >{label}<ArrowUpRight size={14} class="inline" aria-hidden="true" /><span class="sr-only"> (opens in a new tab)</span></a>
        {/snippet}
        <p>
          Browse
          {@render resource("The Art of Pokémon", "https://www.artofpkm.com/artwork/all")}
          by Pokémon or illustrator, or use your own photos and drawings.
        </p>
        <p class="mt-2">
          For anime screenshots, look up a Pokémon in
          {@render resource("Serebii’s Animédex", "https://www.serebii.net/anime/dex/393.shtml")}
          or browse episodes on
          {@render resource("Serebii", "https://www.serebii.net/anime/pictures/")}
          and {@render resource("Fancaps", "https://fancaps.net/anime/")}.
          Bulbagarden Archives has galleries for the
          {@render resource("anime", "https://archives.bulbagarden.net/wiki/Category:Anime_screenshots")}
          and the
          {@render resource("Scarlet & Violet games", "https://archives.bulbagarden.net/wiki/Category:Pokémon_Scarlet_and_Violet_screenshots")}.
        </p>
        <p class="mt-2">
          Aim for <strong>300 DPI</strong> in the binder preview. If the number
          drops too low, zoom out or try a higher-resolution image. Otherwise,
          your images might turn out soft or pixelated.
        </p>
      </section>
      <section>
        <h3 class="mb-1 flex items-center gap-2 text-base font-bold text-slate-800">
          <Layers size={18} class="text-red-500" /> Choose thicker paper
        </h3>
        <p>
          Try <strong>160–200 g/m² matte photo paper</strong> for sturdy inserts.
          Check that your printer can feed that weight and select the matching
          paper type in its print settings.
        </p>
      </section>
      <section>
        <h3 class="mb-1 flex items-center gap-2 text-base font-bold text-slate-800">
          <Printer size={18} class="text-red-500" /> Keep dark details sharp
        </h3>
        <p>
          For crisp outlines on matte paper, look for a photo inkjet that uses
          <strong>pigment black</strong> for that paper type. Some printers only
          use it for plain paper. Choose high quality and print one test sheet.
        </p>
        <a
          href="https://www.reddit.com/r/printers/wiki/index/"
          target="_blank"
          rel="noopener noreferrer"
          class="mt-2 inline-flex items-center gap-1 font-bold text-red-700 underline underline-offset-2"
        >
          Browse the r/printers wiki
          <ArrowUpRight size={14} aria-hidden="true" />
          <span class="sr-only">(opens in a new tab)</span>
        </a>
      </section>
      <section>
        <h3 class="mb-1 flex items-center gap-2 text-base font-bold text-slate-800">
          <Scissors size={18} class="text-red-500" /> Trim clean edges
        </h3>
        <p>
          Turn on <strong>Include cut lines</strong> and line up a paper trimmer
          with the marks for straight, even edges. If you own a Cricut or similar
          cutting machine, you can print and cut inserts to exact card size
          automatically, which is a big time saver if you’re making a lot.
        </p>
      </section>
      <p class="rounded-xl bg-slate-100 p-3">
        <strong>Print at actual size (100%).</strong> Match the PDF paper size
        to your loaded paper and turn off “Fit to page”. Check one insert in
        your binder before printing the rest.
      </p>
    </div>
  </dialog>
  <main
    class="mx-auto grid max-w-[540px] items-start gap-3.5 p-3 min-[781px]:max-w-[980px] min-[781px]:grid-cols-[1.45fr_1fr] min-[781px]:gap-5 min-[781px]:p-4 min-[781px]:pt-6"
  >
    <div class="contents min-[781px]:grid min-w-0 gap-2">
      <section
        class="grid min-w-0 rounded-[20px] border-2 border-slate-200 bg-white p-3.5 shadow-md min-[781px]:p-5 gap-3.5"
      >
        <h2
          class="flex items-center gap-2 text-xl font-black tracking-tight text-slate-800"
        >
          <Picture /> Binder preview
          <small
            class="ml-auto flex items-center gap-2 text-[13px] font-semibold tracking-normal text-slate-500"
          >
            {settings.cols} × {settings.rows}
          </small>
        </h2>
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
        {#if loading}<p role="status" class="text-sm text-slate-600">
            Loading images…
          </p>{/if}
        {#if active}
          <div class="grid min-w-0 gap-2">
            <div class="flex min-w-0 items-center gap-2">
              <strong class={["shrink-0", photos.length > 1 && "max-[781px]:hidden"]}>
                {selected + 1} / {photos.length}
              </strong>
              <span class="min-w-0 flex-1 truncate text-sm" title={active.name}>
                {active.name}
              </span>
              <button
                class="ml-auto flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border-2 border-slate-300 px-2 py-1 text-sm font-bold hover:border-red-400"
                disabled={loading || busy}
                onclick={() => input.click()}
              >
                <Plus size={16} />Add images
              </button>
              <button
                class="shrink-0 cursor-pointer rounded-lg p-1.5 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50"
                aria-label="Duplicate selected image"
                title="Duplicate image with settings"
                disabled={loading || busy}
                onclick={duplicate}
              >
                <Copy size={18} />
              </button>
              <button
                class="shrink-0 cursor-pointer rounded-lg p-1.5 hover:bg-red-50 hover:text-red-600"
                aria-label="Remove selected image"
                disabled={loading || busy}
                onclick={remove}
              >
                <Trash2 size={18} />
              </button>
            </div>
            {#if photos.length > 1}
              <div
                class="flex max-h-36 flex-wrap gap-2 overflow-auto"
                role="group"
                aria-label="Imported images"
              >
                {#each photos as photo, index (photo)}
                  <button
                    aria-pressed={selected === index}
                    aria-label={"Edit image " + (index + 1) + ": " + photo.name}
                    title={photo.name}
                    class="relative size-14 cursor-pointer overflow-hidden rounded-lg border-3 border-slate-200 bg-slate-50 aria-pressed:border-red-500"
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
                class="grid grid-cols-[1fr_auto_1fr] items-center gap-3 min-[781px]:hidden [&_button]:grid [&_button]:h-8 [&_button]:cursor-pointer [&_button]:place-items-center [&_button]:rounded-xl [&_button]:border-2 [&_button]:border-slate-300 [&_button]:enabled:active:bg-slate-100 [&_button]:disabled:cursor-default [&_button]:disabled:opacity-40"
              >
                <button
                  aria-label="Previous image"
                  disabled={selected === 0 || loading || busy}
                  onclick={() => selected--}
                >
                  <ChevronLeft size={26} />
                </button>
                <span role="status" class="text-sm font-bold tabular-nums">
                  Image {selected + 1} of {photos.length}
                </span>
                <button
                  aria-label="Next image"
                  disabled={selected === photos.length - 1 || loading || busy}
                  onclick={() => selected++}
                >
                  <ChevronRight size={26} />
                </button>
              </div>
            {/if}
          </div>
        {/if}
        <div
          class="relative grid min-h-[260px] place-items-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 bg-[radial-gradient(circle,var(--color-slate-300)_1px,transparent_1.5px)] bg-size-[16px_16px] bg-center p-4"
        >
          <canvas
            bind:this={canvas}
            class={[
              "rounded-md",
              source && "touch-none cursor-grab active:cursor-grabbing",
            ]}
            aria-label="Binder preview. Use arrow keys to move the picture."
            tabindex={source ? 0 : -1}
            style:width={"min(100%, " +
              (480 * grid.width) / grid.height +
              "px)"}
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
          {#if !source}<div
              class="grid min-w-0 rounded-[20px] border-2 border-slate-200 bg-white p-3.5 shadow-md min-[781px]:p-5 absolute gap-2 text-center text-sm font-semibold text-slate-600"
            >
              <button
                class="flex min-w-0 flex-1 cursor-pointer items-center justify-center gap-2 font-bold disabled:cursor-default disabled:opacity-50 rounded-xl border-4 border-red-600 bg-red-500 px-4 py-2 text-base text-white enabled:hover:bg-red-600"
                onclick={() => input.click()}
              >
                <Upload size={19} />Choose images
              </button>or drop images here
            </div>{/if}
        </div>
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
        {#if source && frame}
          <p class="text-sm text-slate-600">
            Drag to position · Scroll or pinch to zoom · {Math.round(frame.dpi)} DPI
            {frame.dpi < 170 ? "(may print soft)" : ""}
          </p>
          <div
            class="flex items-center gap-2 max-[781px]:text-sm [&_svg]:max-w-[17px] max-[391px]:[&_svg]:hidden"
          >
            <button
              class="flex min-w-0 flex-1 cursor-pointer items-center justify-center gap-2 font-bold disabled:cursor-default disabled:opacity-50 rounded-xl border-3 border-slate-300 bg-white p-1.5 enabled:hover:border-slate-400 enabled:hover:bg-slate-100"
              disabled={loading || busy}
              onclick={() => replacement.click()}
            >
              <Upload />Replace
            </button><button
              class="flex min-w-0 flex-1 cursor-pointer items-center justify-center gap-2 font-bold disabled:cursor-default disabled:opacity-50 rounded-xl border-3 border-slate-300 bg-white p-1.5 enabled:hover:border-slate-400 enabled:hover:bg-slate-100"
              onclick={() =>
                source && Object.assign(active, transform(source, true))}
            >
              <RotateCw />Rotate
            </button><button
              class="flex min-w-0 flex-1 cursor-pointer items-center justify-center gap-2 font-bold disabled:cursor-default disabled:opacity-50 rounded-xl border-3 border-slate-300 bg-white p-1.5 enabled:hover:border-slate-400 enabled:hover:bg-slate-100"
              onclick={reset}
            >
              <Undo2 />Reset
            </button>
          </div>
          <label class="flex items-center gap-2 font-semibold">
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
        {/if}
        {#if error}<p class="text-sm text-red-700" role="alert">{error}</p>{/if}
      </section>
      <div class="@container max-[781px]:order-last">
        <div class="grid gap-1.5 min-[781px]:gap-2 min-[781px]:@min-[440px]:grid-cols-2">
          {#each [
            {
              title: "Play PkmnGuessr",
              tagline: "Can you guess today’s Pokémon?",
              href: "https://pkmnguessr.jessseee.com/",
              icon: "/pkmnguessr.png",
            },
            {
              title: "Try the Michi Method",
              tagline: "Binder ideas by @peeplop",
              href: "https://www.instagram.com/peeplop/",
              icon: "/piplup.png",
            },
          ] as callout}
            <a
              href={callout.href}
              target="_blank"
              rel="noopener noreferrer"
              class="@container/link flex min-h-11 items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 text-sm font-bold shadow-sm transition-colors min-[781px]:py-2 min-[781px]:text-[15px] hover:border-red-400 hover:text-red-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
            >
              <span class="size-6 shrink-0 overflow-hidden rounded-full">
                <img
                  src={callout.icon}
                  alt=""
                  class={[
                    "size-full origin-top object-cover object-top",
                    callout.icon === "/piplup.png" && "scale-125",
                  ]}
                />
              </span>
              <span class="flex flex-1 flex-col items-center leading-tight min-[781px]:items-start @min-[380px]/link:flex-row-reverse @min-[380px]/link:items-center @min-[380px]/link:justify-between">
                <span class="block text-xs font-medium text-slate-600">
                  {callout.tagline}
                </span>
                {callout.title}
              </span>
              <ArrowUpRight size={17} class="shrink-0" aria-hidden="true" />
              <span class="sr-only">(opens in a new tab)</span>
            </a>
          {/each}
        </div>
      </div>
    </div>
    <aside class="grid min-w-0 gap-3.5">
      <section
        class="grid min-w-0 rounded-[20px] border-2 border-slate-200 bg-white p-3.5 shadow-md min-[781px]:p-5 gap-3.5"
      >
        <h2
          class="flex items-center gap-2 text-xl font-black tracking-tight text-slate-800"
        >
          <Grid2X2 />Pocket layout {#if active}<span
              class="ml-auto text-sm font-semibold text-slate-500"
            >
              Image {selected + 1}
            </span>{/if}
        </h2>
        <div class="grid grid-cols-2 gap-3 text-sm">
          {#each ["Columns", "Rows"] as field, j}
            <div role="group" aria-label={field}>
              <strong class="mb-1 block">{field}</strong>
              <div class="grid grid-cols-4 rounded-xl bg-slate-100 p-0.5">
                {#each [1, 2, 3, 4] as n}
                  <button
                    class="h-8 cursor-pointer rounded-[10px] border-2 border-transparent font-bold hover:bg-slate-200 focus-visible:outline-red-600 aria-pressed:border-red-400 aria-pressed:bg-white aria-pressed:text-red-600"
                    aria-pressed={(j ? settings.rows : settings.cols) === n}
                    onclick={() => {
                      if ((j ? settings.rows : settings.cols) === n) return;
                      if (j) settings.rows = n;
                      else settings.cols = n;
                      settings.empty = [];
                      settings.links = [];
                    }}
                  >
                    {n}
                  </button>
                {/each}
              </div>
            </div>
          {/each}
        </div>

        <div
          class="grid justify-center gap-3"
          style:grid-template-columns={"repeat(" + settings.cols + ",48px)"}
        >
          {#each Array(settings.rows * settings.cols) as _, i}
            <div class="relative">
              <button
                class={[
                  "flex h-17 cursor-pointer items-center justify-center border-3 focus-visible:relative focus-visible:z-20",
                  settings.links.includes(i)
                    ? "w-[calc(100%+0.75rem)] rounded-l-lg border-r-0 border-red-400 bg-red-50"
                    : settings.links.includes(i - 1)
                      ? "w-full rounded-r-lg border-l-0 border-red-400 bg-red-50"
                      : "w-full rounded-lg border-slate-300 bg-white text-slate-600 hover:border-slate-500 aria-pressed:border-slate-400 aria-pressed:bg-slate-100",
                ]}
                aria-label={"Pocket " + (i + 1)}
                aria-pressed={!settings.empty.includes(i)}
                onclick={() => {
                  settings.empty = toggle(settings.empty, i);
                  settings.links = settings.links.filter(
                    (n) => n !== i && n !== i - 1,
                  );
                }}
              >
                {#if !settings.empty.includes(i) && !settings.links.includes(i - 1) && !settings.links.includes(i)}<Check
                    size={17}
                  />{/if}
              </button>
              {#if i % settings.cols !== settings.cols - 1 && !settings.empty.includes(i) && !settings.empty.includes(i + 1) && !settings.links.includes(i - 1) && !settings.links.includes(i + 1)}
                <button
                  class="absolute top-1/2 left-[calc(100%+0.375rem)] z-10 flex size-6 -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border-2 border-slate-300 bg-white text-slate-600 hover:border-red-400 aria-pressed:border-red-600 aria-pressed:bg-red-500 aria-pressed:text-white"
                  aria-label={"Link pockets " + (i + 1) + " and " + (i + 2)}
                  aria-pressed={settings.links.includes(i)}
                  onclick={() => (settings.links = toggle(settings.links, i))}
                >
                  <Link size={14} />
                </button>
              {/if}
            </div>
          {/each}
        </div>
        <p class="text-sm text-slate-600">
          Tap a pocket to leave it empty. Link neighbors to print one
          double-width piece.
        </p>
        {#if photos.length > 1}
          <button
            class="cursor-pointer rounded-xl border-3 border-slate-300 px-3 py-2 font-bold hover:border-red-400 hover:bg-red-50 disabled:opacity-50"
            disabled={loading}
            onclick={applyToAll}
          >
            Apply layout to all
          </button>
        {/if}
      </section>
      <section
        class="grid min-w-0 rounded-[20px] border-2 border-slate-200 bg-white p-3.5 shadow-md min-[781px]:p-5 gap-3.5"
      >
        <h2
          class="flex items-center gap-2 text-xl font-black tracking-tight text-slate-800"
        >
          <Printer />Print settings
          <span class="ml-auto text-sm font-semibold text-slate-500">
            All images
          </span>
        </h2>
        <label class="flex items-center gap-2 font-semibold">
          Size<select
            class="ml-auto min-w-0 max-w-[78%] flex-1 cursor-pointer rounded-xl border-3 border-slate-300 bg-white p-1.5 text-sm font-bold hover:border-slate-400 hover:bg-slate-100"
            bind:value={size}
          >
            {#each Object.entries(sizes) as [name, [w, h]]}<option value={name}>
                {name} · {w} × {h} in
              </option>{/each}
          </select>
        </label>
        <label class="flex items-center gap-2 font-semibold">
          <input
            class="size-4.5 min-w-0 shrink-0 accent-red-600"
            type="checkbox"
            bind:checked={align}
          />Align across ⅛″ pocket seams
        </label>
        <label class="flex items-center gap-2 font-semibold">
          Paper<select
            class="ml-auto min-w-0 max-w-[78%] flex-1 cursor-pointer rounded-xl border-3 border-slate-300 bg-white p-1.5 text-sm font-bold hover:border-slate-400 hover:bg-slate-100"
            bind:value={paper}
          >
            {#each Object.keys(papers) as name}<option>{name}</option>{/each}
          </select>
        </label>
        <label class="flex items-center gap-2 font-semibold">
          <input
            class="size-4.5 min-w-0 shrink-0 accent-red-600"
            type="checkbox"
            bind:checked={lines}
          />Include cut lines
        </label>
        <p class="text-sm text-slate-600" aria-live="polite">
          {count} piece{count === 1 ? "" : "s"} on {plan.pages.length} sheet{plan
            .pages.length === 1
            ? ""
            : "s"} · {plan.pw > plan.ph ? "Landscape" : "Portrait"} · Print at 100%
          actual size
        </p>
        {#if plan.pages.length}
          <details class="text-sm">
            <summary class="cursor-pointer font-bold">
              Preview print sheets
            </summary>
            <div class="mt-2 grid gap-2 rounded-xl bg-slate-100 p-3">
              <canvas
                bind:this={sheetCanvas}
                aria-label="Print sheet preview"
                class="w-full bg-white shadow-sm"
              ></canvas>
              <div class="flex items-center justify-between">
                <button
                  class="cursor-pointer rounded-lg border-2 border-slate-300 bg-white px-2 py-1 disabled:opacity-40"
                  disabled={currentSheet === 0}
                  onclick={() => (sheetIndex = currentSheet - 1)}
                >
                  Previous
                </button>
                {currentSheet + 1} / {plan.pages.length}
                <button
                  class="cursor-pointer rounded-lg border-2 border-slate-300 bg-white px-2 py-1 disabled:opacity-40"
                  disabled={currentSheet === plan.pages.length - 1}
                  onclick={() => (sheetIndex = currentSheet + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          </details>
        {/if}
        <button
          class="flex min-w-0 flex-1 cursor-pointer items-center justify-center gap-2 font-bold disabled:cursor-default disabled:opacity-50 rounded-xl border-4 border-red-600 bg-red-500 px-4 py-2 text-base text-white enabled:hover:bg-red-600"
          disabled={!source || !plan.pages.length || loading || busy}
          onclick={save}
        >
          <Download />{busy ? "Building PDF…" : "Download PDF"}
        </button>
      </section>
    </aside>
  </main>
</div>
