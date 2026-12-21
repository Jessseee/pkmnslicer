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

    // Backdrop clicks target the dialog itself, just like clicks on its padding.
    function onBackdrop(event: MouseEvent) {
      if (event.target !== dialog) return false;
      const { left, right, top, bottom } = dialog.getBoundingClientRect();
      return (
        event.clientX < left || event.clientX >= right ||
        event.clientY < top || event.clientY >= bottom
      );
    }

    let startedOutside = false;
    function start(event: PointerEvent) {
      startedOutside = event.isPrimary && event.button === 0 && onBackdrop(event);
    }
    function finish(event: MouseEvent) {
      if (startedOutside && onBackdrop(event)) dismiss(event);
      startedOutside = false;
    }

    dialog.addEventListener("pointerdown", start);
    dialog.addEventListener("click", finish);
    return () => {
      dialog.removeEventListener("pointerdown", start);
      dialog.removeEventListener("click", finish);
    };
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
