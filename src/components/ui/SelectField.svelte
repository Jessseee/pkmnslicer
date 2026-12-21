<script lang="ts" generics="T extends string">
  import type { Snippet } from "svelte";

  let {
    label,
    value = $bindable(),
    children,
  }: {
    label: string;
    value: T;
    children: Snippet;
  } = $props();
</script>

<label class="flex items-center gap-2 font-semibold">
  {label}
  <select
    class="ml-auto min-w-0 max-w-[78%] flex-1 cursor-pointer rounded-xl border-3 border-slate-300 bg-white p-1.5 text-sm font-bold hover:border-slate-400 hover:bg-slate-100"
    bind:value
  >
    {@render children()}
  </select>
</label>
