<script lang="ts">
  import { ChevronRight, Maximize2, X } from "@lucide/svelte";
  import Pagination from "../components/ui/Pagination.svelte";
  import Modal from "../components/ui/Modal.svelte";

  import { drawSheet } from "./sheetCanvas.ts";
  import type { Editor } from "../editor/editor.svelte.ts";
  let { editor, mark }: { editor: Editor; mark?: HTMLCanvasElement } = $props();
  const plan = $derived(editor.plan);
  let inlineCanvas = $state<HTMLCanvasElement>();
  let largeCanvas = $state<HTMLCanvasElement>();

  let expanded = $state(false);
  const currentSheet = $derived(
    Math.min(editor.data.sheetIndex, plan.pages.length - 1),
  );
  $effect(() => {
    const canvas = expanded ? largeCanvas : inlineCanvas;
    if (canvas)
      drawSheet(
        canvas,
        editor.data.photos,
        plan,
        currentSheet,
        expanded,
        editor.data.lines,
        mark,
      );
  });
</script>

<svelte:window
  onkeydown={(event) => {
    if (!expanded) return;
    if (event.key === "ArrowLeft" && currentSheet > 0)
      editor.data.sheetIndex = currentSheet - 1;
    if (event.key === "ArrowRight" && currentSheet < plan.pages.length - 1)
      editor.data.sheetIndex = currentSheet + 1;
  }}
/>
<div class="-my-2 flex items-center text-sm">
  <button
    type="button"
    class="group flex min-h-11 cursor-pointer items-center gap-1 font-bold hover:text-red-600"
    aria-expanded={editor.data.showSheets}
    onclick={() => (editor.data.showSheets = !editor.data.showSheets)}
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
{#if editor.data.showSheets}
  <div class="grid gap-2 rounded-xl bg-slate-100 p-3 text-sm">
    <canvas
      bind:this={inlineCanvas}
      aria-label="Print sheet preview"
      class="w-full bg-white shadow-sm"
    ></canvas>
    <Pagination
      kind="sheet"
      index={currentSheet}
      count={plan.pages.length}
      onchange={(index) => (editor.data.sheetIndex = index)}
    />
  </div>
{/if}
<Modal
  bind:open={expanded}
  label="Full screen print preview"
  class="m-0 h-dvh max-h-none w-full max-w-none overscroll-contain bg-slate-100 text-slate-700 open:grid open:grid-rows-[auto_minmax(0,1fr)_auto]"
>
  <div class="flex items-center justify-between bg-white px-4 py-1 shadow-sm">
    <h2 class="font-black text-slate-800">Print preview · {plan.paper}</h2>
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
      <Pagination
        kind="sheet"
        index={currentSheet}
        count={plan.pages.length}
        onchange={(index) => (editor.data.sheetIndex = index)}
      />
    </div>
  </div>
</Modal>
