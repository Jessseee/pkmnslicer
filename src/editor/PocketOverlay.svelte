<script lang="ts">
  import { Link, Plus } from "@lucide/svelte";
  import type { ImageGrid } from "../print/layout.ts";
  import type { PocketLayout } from "../types.ts";

  let {
    layout,
    grid,
    onPocket,
    onLink,
  }: {
    layout: PocketLayout;
    grid: ImageGrid;
    onPocket: (index: number) => void;
    onLink: (index: number) => void;
  } = $props();

  // The canvas and overlay share the same physical seam, including a zero gap.
  const seamWidth = $derived((100 * grid.gap) / grid.w);
  const cells = $derived(
    Array.from({ length: layout.rows * layout.cols }, (_, i) => {
      const empty = layout.empty.includes(i);
      const left = layout.links.includes(i - 1);
      const right = layout.links.includes(i);
      const canLink =
        i % layout.cols < layout.cols - 1 &&
        !empty &&
        !left &&
        !layout.empty.includes(i + 1) &&
        !layout.links.includes(i + 1);
      return { empty, left, right, canLink };
    }),
  );
</script>

<div
  role="group"
  aria-label="Pocket layout"
  class="absolute inset-0 grid"
  style:grid-template-columns={`repeat(${layout.cols}, 1fr)`}
  style:grid-template-rows={`repeat(${layout.rows}, 1fr)`}
  style:column-gap={`${(100 * grid.gap) / grid.width}%`}
  style:row-gap={`${(100 * grid.gap) / grid.height}%`}
>
  {#each cells as { empty, left, right, canLink }, i}
    <div class="relative">
      <button
        type="button"
        aria-label={`Pocket ${i + 1}`}
        aria-pressed={!empty}
        title={empty ? "Restore pocket" : "Leave pocket empty"}
        class={[
          "absolute inset-y-0 left-0 grid cursor-pointer place-items-center border-2 motion-safe:transition-colors motion-safe:duration-150 focus-visible:z-20 focus-visible:outline-2 focus-visible:outline-red-600",
          empty
            ? "border-dashed border-slate-400 bg-white/50 text-slate-600 hover:bg-white"
            : "border-transparent hover:bg-white/20",
          left && "border-y-red-500 border-r-red-500",
          right && "border-y-red-500 border-l-red-500",
        ]}
        style:width={right ? `${100 + seamWidth}%` : "100%"}
        onclick={() => onPocket(i)}
      >
        {#if empty}<Plus size={20} />{/if}
      </button>
      {#if canLink}
        <button
          type="button"
          class="group absolute top-1/2 z-10 grid size-11 -translate-x-1/2 -translate-y-1/2 cursor-pointer place-items-center rounded-full focus-visible:outline-red-600"
          style:left={`${100 + seamWidth / 2}%`}
          aria-label={`Link pockets ${i + 1} and ${i + 2}`}
          aria-pressed={right}
          title={right ? "Split pockets" : "Merge pockets"}
          onclick={() => onLink(i)}
        >
          <span
            class="grid size-7 place-items-center rounded-full border-2 border-white bg-slate-800 text-white shadow-md motion-safe:transition-[background-color,scale,rotate] motion-safe:duration-150 motion-safe:ease-out group-hover:bg-red-600 group-aria-pressed:scale-110 group-aria-pressed:rotate-12 group-aria-pressed:bg-red-500 motion-safe:group-active:scale-90"
          >
            <Link size={15} />
          </span>
        </button>
      {/if}
    </div>
  {/each}
</div>
