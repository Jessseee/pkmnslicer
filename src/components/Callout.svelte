<script lang="ts">
  import { ArrowUpRight } from "@lucide/svelte";

  let {
    title,
    tagline,
    href,
    icon,
    zoomIcon = false,
  }: {
    title: string;
    tagline: string;
    href: string;
    icon: string;
    zoomIcon?: boolean;
  } = $props();
</script>

<a
  {href}
  target="_blank"
  rel="noopener noreferrer"
  class="@container/link flex min-h-11 items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 text-sm font-bold shadow-sm transition-colors min-[781px]:py-2 min-[781px]:text-[15px] hover:border-red-400 hover:text-red-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
>
  <span class="size-6 shrink-0 overflow-hidden rounded-full">
    <img
      src={icon}
      alt=""
      class={[
        "size-full origin-top object-cover object-top",
        zoomIcon && "scale-125",
      ]}
    />
  </span>
  <span
    class="flex flex-1 flex-col items-center leading-tight min-[781px]:items-start @min-[380px]/link:flex-row-reverse @min-[380px]/link:items-center @min-[380px]/link:justify-between"
  >
    <span class="block text-xs font-medium text-slate-600">
      {tagline}
    </span>
    {title}
  </span>
  <ArrowUpRight size={17} class="shrink-0" aria-hidden="true" />
  <span class="sr-only">(opens in a new tab)</span>
</a>
