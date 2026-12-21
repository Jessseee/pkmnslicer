<script lang="ts">
  import { preview } from "../preview.svelte.ts";
  import AutoHeight from "../components/ui/AutoHeight.svelte";

  import PocketOverlay from "./PocketOverlay.svelte";
  import { drawBinder } from "./binderCanvas.ts";
  import { gestures } from "./gestures.ts";
  import type { Editor } from "./editor.svelte.ts";
  let { editor }: { editor: Editor } = $props();

  const { grid, settings } = $derived(editor);
  const editingPockets = $derived(editor.data.editingPockets);
  const source = $derived(editor.active?.source);
  const gesture = $derived(gestures(editor));
  const renderBinder = preview((canvas) =>
    drawBinder(canvas, grid, settings, source, editor.frame),
  );
</script>

<AutoHeight>
  <div
    class="relative grid min-h-[260px] place-items-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 bg-[radial-gradient(circle,var(--color-slate-300)_1px,transparent_1.5px)] bg-size-[16px_16px] bg-center p-4"
  >
    <div
      class="relative"
      style:width={"min(100%, " + (480 * grid.width) / grid.height + "px)"}
    >
      <canvas
        {@attach renderBinder}
        class={[
          "block w-full rounded-md",
          source &&
            !editingPockets &&
            "touch-none cursor-grab active:cursor-grabbing",
        ]}
        aria-label="Binder preview. Use arrow keys to move the picture."
        inert={editingPockets}
        tabindex={source && !editingPockets ? 0 : -1}
        onpointerdown={gesture.start}
        onpointermove={gesture.move}
        onlostpointercapture={gesture.end}
        onwheel={gesture.wheel}
        onkeydown={gesture.key}
      ></canvas>
      {#if editingPockets}
        <PocketOverlay
          layout={settings}
          {grid}
          onPocket={(i) => editor.togglePocket(i)}
          onLink={(i) => editor.toggleLink(i)}
        />
      {/if}
    </div>
  </div>
</AutoHeight>
