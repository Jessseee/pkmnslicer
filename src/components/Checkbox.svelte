<script lang="ts">
  let {
    label,
    checked = $bindable(),
  }: {
    label: string;
    checked: boolean;
  } = $props();
</script>

<label class="flex items-center gap-2 font-semibold">
  <input
    class="size-4.5 min-w-0 shrink-0 accent-red-600"
    type="checkbox"
    bind:checked
  />
  {label}
</label>
