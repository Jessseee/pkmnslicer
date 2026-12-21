<script lang="ts">
  let {
    label,
    value,
    options,
    onchange,
  }: {
    label: string;
    value: number;
    options: number[];
    onchange: (value: number) => void;
  } = $props();
</script>

<div
  role="group"
  aria-label={label}
  class="grid items-center gap-0.5 @min-[416px]:grid-cols-[auto_1fr] @min-[416px]:gap-2"
>
  <strong class="text-[13px]">{label}</strong>
  <div class="grid grid-flow-col auto-cols-fr rounded-xl bg-slate-100 p-0.5">
    {#each options as n}
      <button
        class="h-8 cursor-pointer rounded-[10px] border-2 border-transparent font-bold motion-safe:transition-colors hover:bg-slate-200 focus-visible:outline-red-600 aria-pressed:border-red-400 aria-pressed:bg-white aria-pressed:text-red-600"
        aria-pressed={value === n}
        onclick={() => onchange(n)}
      >
        {n}
      </button>
    {/each}
  </div>
</div>
