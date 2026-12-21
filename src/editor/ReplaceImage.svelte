<script lang="ts">
  let { size = 20 }: { size?: number } = $props();
</script>

<svg
  aria-hidden="true"
  width={size}
  height={size}
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M10 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-5" />
  <circle cx="8" cy="8" r="1.5" />
  <path d="m5 21 8-8a2 2 0 0 1 3 0l5 5" />
  <path d="M22 6a4.5 4.5 0 1 0-1 4M22 2.5V6h-3.5" />
</svg>
