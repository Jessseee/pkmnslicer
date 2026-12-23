<script lang="ts">
  import { LockKeyhole, TriangleAlert, Trash2 } from "@lucide/svelte";

  import SourceLink from "./SourceLink.svelte";
  import type { DraftStatus } from "../storage/autosave.svelte.ts";
  let {
    status,
    disabled,
    onclear,
    onreview,
    onlogo,
  }: {
    status: DraftStatus;
    disabled: boolean;
    onreview: () => void;
    onclear: () => void;
    onlogo: (image: HTMLImageElement) => void;
  } = $props();
  const {
    restoring,
    clearing,
    saving,
    showSaving,
    warning: storageWarning,
    canClear,
  } = $derived(status);
</script>

<header class="bg-white shadow-md">
  <nav
    class="mx-auto flex min-h-14 max-w-[980px] items-center gap-1 px-3 py-1.5 text-lg font-black tracking-tight text-slate-800 sm:px-4 sm:text-xl"
  >
    <button
      type="button"
      class="group relative shrink-0 cursor-help rounded-md focus-visible:outline-red-600"
      aria-labelledby="hm01-tip"
      onkeydown={(event) => {
        if (event.key === "Escape") event.currentTarget.blur();
      }}
    >
      <img
        width="30"
        height="30"
        src="/hm01.png"
        alt=""
        onload={(event) => {
          if (event.currentTarget instanceof HTMLImageElement)
            onlogo(event.currentTarget);
        }}
      />
      <span
        id="hm01-tip"
        role="tooltip"
        class="pointer-events-none absolute top-full -left-1 z-10 mt-2 w-max rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium tracking-normal text-slate-600 opacity-0 shadow-sm before:absolute before:-top-[5px] before:left-[14px] before:size-2 before:rotate-45 before:border-t before:border-l before:border-slate-200 before:bg-white transition-opacity group-hover:opacity-100 group-focus:opacity-100 motion-reduce:transition-none"
      >
        HM01 - Cut
      </span>
    </button>
    <h1>PkmnSlicer <span class="sr-only">Pokémon Binder Insert Maker</span></h1>
    <div class="ml-auto flex items-center gap-2 tracking-normal sm:gap-3">
      <small
        role="status"
        aria-busy={saving}
        class="flex items-center gap-1 text-[11px] font-medium whitespace-nowrap text-slate-500 sm:gap-1.5 sm:text-xs"
      >
        {#if storageWarning}
          <TriangleAlert size={14} class="shrink-0 text-amber-700" />
        {:else}
          <LockKeyhole size={13} class="shrink-0" />
        {/if}
        <span class="max-[350px]:sr-only">
          {#if restoring}
            Restoring…
          {:else if clearing}
            Clearing…
          {:else if storageWarning}
            <span class="max-sm:sr-only">Progress not saved</span>
            <span aria-hidden="true" class="text-amber-800 sm:hidden">
              Unsaved
            </span>
          {:else if showSaving}
            Saving…
          {:else}
            <span class="max-sm:sr-only">
              Progress is stored on your device
            </span>
            <span aria-hidden="true" class="sm:hidden">
              {canClear ? "Saved" : "On device"}
            </span>
          {/if}
        </span>
      </small>
      {#if status.conflict}
        <button
          type="button"
          aria-haspopup="dialog"
          class="h-9 shrink-0 cursor-pointer rounded-xl bg-amber-50 px-2 text-xs font-bold text-amber-900 hover:bg-amber-100 focus-visible:outline-amber-700"
          onclick={onreview}
        >
          Draft options
        </button>
      {:else}
        <button
          type="button"
          title="Clear draft"
          class="flex h-11 shrink-0 cursor-pointer items-center justify-center gap-1 rounded-xl px-2 text-xs font-semibold text-slate-600 enabled:hover:bg-red-50 enabled:hover:text-red-600 focus-visible:outline-red-600 disabled:cursor-default disabled:text-slate-400"
          disabled={disabled || restoring || clearing || !canClear}
          aria-haspopup="dialog"
          onclick={onclear}
        >
          <Trash2 size={15} aria-hidden="true" />
          Clear draft
        </button>
      {/if}
    </div>
    <SourceLink
      class="hidden min-[781px]:flex shrink-0 text-sm font-bold tracking-normal text-slate-600 hover:bg-slate-100 hover:text-slate-900"
    />
  </nav>
</header>
