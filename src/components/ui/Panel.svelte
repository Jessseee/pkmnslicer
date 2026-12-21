<script lang="ts">
  import type { LucideIcon } from "@lucide/svelte";
  import type { Snippet } from "svelte";

  let {
    icon: Icon,
    title,
    detail,
    action,
    children,
  }: {
    icon: LucideIcon;
    title: string;
    detail?: string;
    action?: Snippet;
    children: Snippet;
  } = $props();
</script>

<section
  class="grid min-w-0 gap-3.5 rounded-[20px] border-2 border-slate-200 bg-white p-3.5 shadow-md min-[781px]:p-5"
>
  <div class="flex items-center justify-between gap-1">
    <div class={action ? "grid" : "contents"}>
      <h2 class="flex items-center gap-2 text-xl font-black tracking-tight text-slate-800">
        <Icon />{title}
      </h2>
      {#if detail}
        <span class={["text-sm font-semibold text-slate-500", action && "pl-8 text-xs"]}>
          {detail}
        </span>
      {/if}
    </div>
    {@render action?.()}
  </div>
  {@render children()}
</section>
