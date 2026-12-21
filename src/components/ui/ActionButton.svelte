<script lang="ts">
  import type { Snippet } from "svelte";

  let {
    primary = false,
    disabled = false,
    onclick,
    children,
  }: {
    primary?: boolean;
    disabled?: boolean;
    onclick: () => void;
    children: Snippet;
  } = $props();
</script>

<button
  type="button"
  class={[
    "flex min-w-0 flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl font-bold disabled:cursor-default disabled:opacity-50",
    primary
      ? "border-4 border-red-600 bg-red-500 px-4 py-2 text-base text-white enabled:hover:bg-red-600"
      : "border-3 border-slate-300 bg-white p-1.5 enabled:hover:border-slate-400 enabled:hover:bg-slate-100",
  ]}
  {disabled}
  {onclick}
>
  {@render children()}
</button>
