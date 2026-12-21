<script lang="ts">
  import { RotateCw } from "@lucide/svelte";
  import SegmentedControl from "../components/ui/SegmentedControl.svelte";
  import type { Editor } from "./editor.svelte.ts";
  let { editor }: { editor: Editor } = $props();

  const { settings, frame, active, loading, busy } = $derived(editor);
  const editingPockets = $derived(editor.data.editingPockets);
  const zoom = $derived(active?.zoom ?? 1);
</script>

<!-- Both toolsets size the same grid cell, keeping the card stable across modes. -->
<div class="grid min-w-0">
  <div
    inert={!editingPockets}
    class="col-start-1 row-start-1 grid min-w-0 content-start gap-2 inert:opacity-0 motion-safe:transition-[opacity,translate] motion-safe:duration-200 motion-safe:ease-out motion-safe:inert:-translate-x-1.5 inert:duration-0"
  >
    <div class="@container grid grid-cols-2 gap-2 text-sm">
      <SegmentedControl
        label="Columns"
        options={[1, 2, 3, 4]}
        value={settings.cols}
        onchange={(n) => editor.resize("cols", n)}
      />
      <SegmentedControl
        label="Rows"
        options={[1, 2, 3, 4]}
        value={settings.rows}
        onchange={(n) => editor.resize("rows", n)}
      />
    </div>
    <p class="text-[13px] leading-snug text-slate-600">
      <span class="min-[781px]:hidden">Tap</span><span
        class="max-[781px]:hidden"
      >
        Click
      </span>
      a pocket to empty or restore it, or a chain to merge or split.
    </p>
  </div>
  <div
    inert={editingPockets}
    class="col-start-1 row-start-1 grid min-w-0 content-start gap-2 inert:opacity-0 motion-safe:transition-[opacity,translate] motion-safe:duration-200 motion-safe:ease-out motion-safe:inert:translate-x-1.5 inert:duration-0"
  >
    {#if active && frame}
      <div class="flex min-w-0 items-center gap-3 text-sm font-semibold">
        <button
          class="flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border-2 border-slate-300 px-2 hover:border-red-400 disabled:opacity-50"
          disabled={loading || busy}
          onclick={() => editor.rotate()}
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
            oninput={(e) => editor.adjust(+e.currentTarget.value)}
          />{zoom.toFixed(1)}×
        </label>
      </div>
      <p class="text-[13px] leading-snug text-slate-600">
        Drag to position · <span class="min-[781px]:hidden">Pinch</span><span
          class="max-[781px]:hidden"
        >
          Scroll
        </span>
        to zoom · {Math.round(frame.dpi)} DPI
        {frame.dpi < 170 ? "(may print soft)" : ""}
      </p>
    {:else}
      <p class="text-[13px] leading-snug text-slate-600">
        Choose or drop images to position them in the preview.
      </p>
    {/if}
  </div>
</div>
