<script lang="ts">
  import { X, type LucideIcon } from "@lucide/svelte";

  import type { Snippet } from "svelte";
  import Modal from "./Modal.svelte";
  let {
    open = $bindable(),
    title,
    closeLabel,
    icon: Icon,
    compact = false,
    children,
  }: {
    open: boolean;
    title: string;
    closeLabel: string;
    icon?: LucideIcon;
    compact?: boolean;
    children: Snippet;
  } = $props();
</script>

<Modal
  bind:open
  label={title}
  class={[
    "m-auto max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto overscroll-contain rounded-[20px] bg-white text-slate-700 shadow-xl",
    compact ? "max-w-md" : "max-w-lg",
  ].join(" ")}
>
  <div
    class="sticky top-0 flex items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-3 sm:px-6"
  >
    <h2
      class="flex items-center gap-2 text-xl font-black tracking-tight text-slate-800"
    >
      {#if Icon}<Icon size={20} class="text-red-500" aria-hidden="true" />{/if}
      {title}
    </h2>
    <form method="dialog">
      <button
        aria-label={closeLabel}
        class="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full bg-slate-100 hover:bg-red-50 hover:text-red-600 focus-visible:outline-red-600"
      >
        <X size={18} />
      </button>
    </form>
  </div>
  <div
    class={[
      "grid p-4 text-sm leading-relaxed sm:p-6",
      compact ? "gap-4" : "gap-5",
    ]}
  >
    {@render children()}
  </div>
</Modal>
