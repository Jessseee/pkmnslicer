<script lang="ts">
  import type { Snippet } from "svelte";
  import { prefersReducedMotion } from "svelte/motion";

  let { children }: { children: Snippet } = $props();

  function watchHeight(wrapper: HTMLDivElement) {
    // Measure the natural content height independently of the animated wrapper.
    let previous: number | undefined;
    let animation: Animation | undefined;
    const observer = new ResizeObserver(([entry]) => {
      const height = entry.contentRect.height;
      if (height === previous) return;
      const from =
        animation?.playState === "running"
          ? wrapper.getBoundingClientRect().height
          : previous;
      previous = height;
      animation?.cancel();
      if (from === undefined || from === height || prefersReducedMotion.current)
        return;
      animation = wrapper.animate(
        [
          { height: from + "px", overflow: "clip" },
          { height: height + "px", overflow: "clip" },
        ],
        { duration: 260, easing: "cubic-bezier(0.25, 0.1, 0.25, 1)" },
      );
    });
    observer.observe(wrapper.firstElementChild!);
    return () => {
      observer.disconnect();
      animation?.cancel();
    };
  }
</script>

<div {@attach watchHeight} class="min-w-0">
  <div class="grid min-w-0 gap-3.5">
    {@render children()}
  </div>
</div>
