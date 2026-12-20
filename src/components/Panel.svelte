<script lang="ts">
  import type { LucideIcon } from "@lucide/svelte";
  import type { Snippet } from "svelte";

  let {
    icon: Icon,
    title,
    detail,
    children,
  }: {
    icon: LucideIcon;
    title: string;
    detail?: string;
    children: Snippet;
  } = $props();
</script>

<section
  class="grid min-w-0 gap-3.5 rounded-[20px] border-2 border-slate-200 bg-white p-3.5 shadow-md min-[781px]:p-5"
>
  <h2
    class="flex items-center gap-2 text-xl font-black tracking-tight text-slate-800"
  >
    <Icon />{title}
    {#if detail}
      <span class="ml-auto text-sm font-semibold text-slate-500">{detail}</span>
    {/if}
  </h2>
  {@render children()}
</section>
