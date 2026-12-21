<script lang="ts">
  import type { Snippet } from "svelte";
  import { prefersReducedMotion } from "svelte/motion";
  import { scale } from "svelte/transition";

  let {
    open = $bindable(false),
    label,
    class: classes,
    children,
  }: {
    open: boolean;
    label: string;
    class: string;
    children: Snippet;
  } = $props();

  function dismiss(event: Event) {
    event.preventDefault();
    open = false;
  }

  function show(dialog: HTMLDialogElement) {
    dialog.showModal();
  }
</script>

{#if open}
  <dialog
    {@attach show}
    aria-label={label}
    class={[classes, "backdrop:bg-slate-950/45 backdrop:opacity-[inherit]"]}
    in:scale={{
      start: 0.985,
      duration: prefersReducedMotion.current ? 0 : 160,
    }}
    out:scale={{
      start: 0.985,
      duration: prefersReducedMotion.current ? 0 : 120,
    }}
    oncancel={dismiss}
    onsubmit={dismiss}
    onoutroend={(event) => event.currentTarget.close()}
  >
    {@render children()}
  </dialog>
{/if}
