<script lang="ts">
  import SourceLink from "./SourceLink.svelte";
  import Privacy from "./Privacy.svelte";
</script>

<footer
  class="absolute bottom-2 left-2 flex items-center gap-2 text-xs font-medium text-slate-500 max-[781px]:right-2 max-[781px]:justify-center min-[1180px]:fixed"
>
  <Privacy />
  <span
    aria-hidden="true"
    class="size-1 rounded-full bg-slate-300 min-[781px]:hidden"
  ></span>
  <SourceLink class="flex h-11 hover:text-slate-800 min-[781px]:hidden" />
</footer>
