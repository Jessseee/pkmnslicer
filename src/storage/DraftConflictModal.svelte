<script lang="ts">
  import {
    AlertTriangle,
    ChevronRight,
    RefreshCw,
    Save,
    X,
  } from "@lucide/svelte";
  import Modal from "../components/ui/Modal.svelte";

  let {
    open = $bindable(),
    cleared = false,
    message,
    disabled,
    onoverwrite,
  }: {
    open: boolean;
    cleared?: boolean;
    message: string;
    disabled: boolean;
    onoverwrite: () => void;
  } = $props();
  const title = $derived(
    cleared
      ? "Another tab cleared your draft"
      : "Another tab changed your draft",
  );
  const options = $derived([
    {
      icon: RefreshCw,
      label: cleared ? "Start fresh" : "Reload latest draft",
      detail: cleared
        ? "Discard this tab’s images and edits and open an empty editor."
        : "Discard this tab’s edits and load the latest version.",
      action: () => window.location.reload(),
    },
    {
      icon: Save,
      label: cleared ? "Restore this tab’s draft" : "Overwrite saved draft",
      detail: cleared
        ? "Save this tab’s images, edits and print settings again."
        : "Replace the saved version with this tab’s images and edits.",
      action: onoverwrite,
    },
  ]);
</script>

<Modal
  bind:open
  label={title}
  class="m-auto w-[calc(100%-2rem)] max-w-md rounded-[20px] bg-white p-5 text-slate-700 shadow-xl sm:p-6"
>
  <div class="flex items-center gap-2">
    <span class="rounded-full bg-amber-100 p-2 text-amber-800">
      <AlertTriangle size={20} />
    </span>
    <h2 class="flex-1 text-xl font-black tracking-tight text-slate-800">
      {title}
    </h2>
    <form method="dialog">
      <button
        aria-label="Close draft options"
        class="grid size-9 cursor-pointer place-items-center rounded-full bg-slate-100 hover:bg-red-50 hover:text-red-600"
      >
        <X size={18} />
      </button>
    </form>
  </div>
  <p class="my-4 text-sm leading-relaxed">
    {message}
  </p>
  <div class="grid gap-2.5">
    {#each options as { icon: Icon, label, detail, action }}
      <button
        type="button"
        aria-label={label}
        {disabled}
        onclick={action}
        class="group flex cursor-pointer items-center gap-3 rounded-2xl border-2 border-slate-200 p-3 text-left transition-colors hover:border-red-400 hover:bg-red-50 focus-visible:outline-red-600 disabled:opacity-50"
      >
        <span
          class="rounded-xl bg-slate-100 p-2 group-hover:bg-white group-hover:text-red-600"
        >
          <Icon size={18} />
        </span>
        <span class="grid flex-1 gap-1">
          <strong class="text-sm font-bold text-slate-800">{label}</strong>
          <span class="text-xs leading-relaxed text-slate-600">{detail}</span>
        </span>
        <ChevronRight
          size={16}
          class="text-slate-400 group-hover:text-red-600"
        />
      </button>
    {/each}
  </div>
  <button
    type="button"
    class="mt-3 min-h-10 w-full cursor-pointer rounded-xl text-sm font-bold text-slate-600 hover:bg-slate-100 focus-visible:outline-red-600"
    onclick={() => (open = false)}
  >
    Continue without saving
  </button>
</Modal>
