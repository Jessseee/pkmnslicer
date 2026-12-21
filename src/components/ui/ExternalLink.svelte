<script lang="ts">
  import { ArrowUpRight } from "@lucide/svelte";

  let {
    label,
    href,
    standalone = false,
  }: { label: string; href: string; standalone?: boolean } = $props();
</script>

<a
  {href}
  target="_blank"
  rel="noopener noreferrer"
  class={[
    "font-bold text-red-700 underline underline-offset-2",
    standalone && "mt-2 inline-flex items-center gap-1",
  ]}
>
  {label}<ArrowUpRight size={14} class="inline" aria-hidden="true" /><span
    class="sr-only"
  >
    (opens in a new tab)
  </span>
</a>
