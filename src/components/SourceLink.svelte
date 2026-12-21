<script lang="ts">
  import { ArrowUpRight, GitFork } from "@lucide/svelte";
  let { class: classes }: { class: string } = $props();
</script>

<a
  href="https://github.com/Jessseee/pkmnslicer"
  target="_blank"
  rel="noopener noreferrer"
  title="View source on GitHub"
  class={[
    "items-center gap-1 rounded-xl p-2 transition-colors focus-visible:outline-red-600",
    classes,
  ]}
>
  <GitFork size={15} aria-hidden="true" />
  Source
  <ArrowUpRight size={12} class="-ml-0.5" aria-hidden="true" />
  <span class="sr-only">on GitHub (opens in a new tab)</span>
</a>
