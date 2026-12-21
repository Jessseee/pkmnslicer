<script lang="ts">
  import AutoHeight from "../components/ui/AutoHeight.svelte";
  import ActionButton from "../components/ui/ActionButton.svelte";
  import { Plus, Copy, Undo2, Trash2, Upload } from "@lucide/svelte";
  import Pagination from "../components/ui/Pagination.svelte";

  import ReplaceImage from "./ReplaceImage.svelte";
  import { fly } from "svelte/transition";
  import { prefersReducedMotion } from "svelte/motion";
  import type { Editor } from "./editor.svelte.ts";
  let { editor }: { editor: Editor } = $props();

  let input: HTMLInputElement, replacement: HTMLInputElement;
  const { selected, photos } = $derived(editor.data);
  const { active, loading, busy } = $derived(editor);
  const actions = [
    {
      icon: ReplaceImage,
      label: "Replace selected image",
      action: () => replacement.click(),
    },
    {
      icon: Copy,
      label: "Duplicate selected image",
      action: () => editor.duplicate(),
    },
    { icon: Undo2, label: "Reset crop and zoom", action: () => editor.reset() },
    {
      icon: Trash2,
      label: "Remove selected image",
      action: () => editor.remove(),
      destructive: true,
    },
  ];
  let thumbnailStrip = $state<HTMLDivElement>();
  let stripWidth = $state(0);

  $effect(() => {
    const strip = thumbnailStrip;
    if (!strip || !stripWidth || !active) return;
    const item = strip.children[selected] as HTMLElement | undefined;
    if (!item) return;
    // Scroll only the strip so the page stays put while editing.
    const left = item.offsetLeft;
    const right = left + item.offsetWidth;
    if (left < strip.scrollLeft) strip.scrollLeft = left;
    else if (right > strip.scrollLeft + stripWidth)
      strip.scrollLeft = right - stripWidth;
  });
</script>

<input
  hidden
  multiple
  bind:this={input}
  type="file"
  accept="image/*"
  onchange={() => {
    editor.openFiles(input.files);
    input.value = "";
  }}
/>
<AutoHeight>
  {#if active}
    <div
      in:fly={{
        y: -4,
        opacity: 0.5,
        duration: prefersReducedMotion.current ? 0 : 160,
      }}
      class="grid min-w-0 gap-2"
    >
      <div class="@container flex min-w-0 items-center gap-1.5">
        <strong
          class={[
            "shrink-0",
            "@max-[350px]:hidden",
            photos.length > 1 && "max-[781px]:hidden",
          ]}
        >
          {selected + 1} / {photos.length}
        </strong>
        <span
          role="status"
          class="min-w-0 flex-1 truncate text-sm"
          title={active.name}
        >
          {loading ? "Loading images…" : active.name}
        </span>
        <div
          role="group"
          aria-label="Image actions"
          class="flex shrink-0 items-center gap-0.5"
        >
          <button
            class="flex h-9 min-w-9 cursor-pointer items-center justify-center gap-1 rounded-lg border-2 border-slate-300 text-sm font-bold hover:border-red-400 disabled:opacity-50 @min-[400px]:px-2"
            aria-label="Add images"
            title="Add images"
            disabled={loading || busy}
            onclick={() => input.click()}
          >
            <Plus size={17} /><span class="@max-[400px]:hidden">
              Add images
            </span>
          </button>
          {#each actions as { icon: Icon, label, action, destructive }}
            <button
              class={[
                "grid size-9 cursor-pointer place-items-center rounded-lg disabled:opacity-50",
                destructive
                  ? "hover:bg-red-50 hover:text-red-600"
                  : "hover:bg-slate-100 hover:text-slate-900",
              ]}
              aria-label={label}
              title={label}
              disabled={loading || busy}
              onclick={action}
            >
              <Icon size={18} />
            </button>
          {/each}
        </div>
      </div>
      {#if photos.length > 1}
        <div
          in:fly={{
            y: -4,
            opacity: 0.5,
            duration: prefersReducedMotion.current ? 0 : 160,
          }}
          bind:this={thumbnailStrip}
          bind:clientWidth={stripWidth}
          class="relative flex min-w-0 gap-2 overflow-x-auto overscroll-x-contain motion-safe:scroll-smooth [scrollbar-width:thin]"
          role="group"
          aria-label="Imported images"
        >
          {#each photos as photo, index (photo)}
            <button
              aria-pressed={selected === index}
              aria-label={"Edit image " + (index + 1) + ": " + photo.name}
              title={photo.name}
              class="relative size-14 shrink-0 cursor-pointer overflow-hidden rounded-lg border-3 border-slate-200 bg-slate-50 aria-pressed:border-red-500"
              onclick={() => (editor.data.selected = index)}
            >
              <img
                class="size-full object-contain"
                src={photo.thumbnail}
                alt=""
              />
              <span
                class="absolute inset-x-0 bottom-0 flex justify-between bg-slate-800/85 px-1 text-[11px] text-white"
              >
                {index + 1}<span>
                  {photo.layout.cols}×{photo.layout.rows}
                </span>
              </span>
            </button>
          {/each}
        </div>
        <Pagination
          kind="image"
          index={selected}
          count={photos.length}
          disabled={loading || busy}
          onchange={(index) => (editor.data.selected = index)}
        />
      {/if}
    </div>
  {:else}
    <ActionButton primary disabled={loading} onclick={() => input.click()}>
      <Upload size={19} />
      {#if loading}
        Loading images…
      {:else}
        Choose images <span class="hidden text-sm font-medium sm:inline">
          or drop them here
        </span>
      {/if}
    </ActionButton>
  {/if}
</AutoHeight>
<input
  hidden
  type="file"
  accept="image/*"
  bind:this={replacement}
  onchange={() => {
    editor.openFiles(replacement.files, true);
    replacement.value = "";
  }}
/>
