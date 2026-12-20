<script lang="ts">
  import { ChevronLeft, ChevronRight } from "@lucide/svelte";

  let {
    direction,
    label,
    disabled,
    onclick,
  }: {
    direction: "left" | "right";
    label: string;
    disabled: boolean;
    onclick: () => void;
  } = $props();
</script>

<!-- Extend the tap target into the surrounding gap without moving the row. -->
<button
  type="button"
  aria-label={label}
  class="group -my-1.5 h-11 cursor-pointer py-1.5 disabled:cursor-default disabled:opacity-40"
  {disabled}
  {onclick}
>
  <span
    class="grid h-full place-items-center rounded-xl border-2 border-slate-300 group-enabled:group-active:bg-slate-100"
  >
    {#if direction === "left"}
      <ChevronLeft size={26} />
    {:else}
      <ChevronRight size={26} />
    {/if}
  </span>
</button>
