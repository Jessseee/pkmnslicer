<script lang="ts">
  import ArrowButton from "./ArrowButton.svelte";

  let {
    index,
    count,
    kind,
    disabled = false,
    onchange,
  }: {
    index: number;
    count: number;
    kind: "image" | "sheet";
    disabled?: boolean;
    onchange: (index: number) => void;
  } = $props();
</script>

<div
  role="group"
  aria-label={kind === "image" ? "Image navigation" : "Print sheet navigation"}
  class={[
    "grid grid-cols-[1fr_auto_1fr] items-center gap-3",
    kind === "image" && "text-sm min-[781px]:hidden",
  ]}
>
  <ArrowButton
    direction="left"
    label={"Previous " + kind}
    disabled={disabled || index === 0}
    onclick={() => onchange(index - 1)}
  />
  <span role="status" class="font-bold tabular-nums">
    {kind === "image"
      ? `Image ${index + 1} of ${count}`
      : `${index + 1} / ${count}`}
  </span>
  <ArrowButton
    direction="right"
    label={"Next " + kind}
    disabled={disabled || index >= count - 1}
    onclick={() => onchange(index + 1)}
  />
</div>
