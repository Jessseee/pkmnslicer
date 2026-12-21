<script lang="ts">
  import { Grid2X2, Move } from "@lucide/svelte";

  let { editingPockets = $bindable() }: { editingPockets: boolean } = $props();
</script>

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
