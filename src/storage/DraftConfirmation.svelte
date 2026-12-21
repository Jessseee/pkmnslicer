<script lang="ts">
  import { Trash2, TriangleAlert } from "@lucide/svelte";
  import Modal from "../components/ui/Modal.svelte";

  let {
    open = $bindable(),
    saving,
    onconfirm,
    overwrite = false,
    cleared = false,
  }: {
    open: boolean;
    saving: boolean;
    onconfirm: () => void;
    overwrite?: boolean;
    cleared?: boolean;
  } = $props();
  const title = $derived(
    cleared
      ? "Restore this tab’s draft?"
      : overwrite
        ? "Overwrite saved draft?"
        : "Clear draft?",
  );
</script>

<Modal
  bind:open
  label={title}
  class="m-auto w-[calc(100%-2rem)] max-w-sm rounded-[20px] bg-white p-5 text-slate-700 shadow-xl sm:p-6"
>
  <h2
    class="flex items-center gap-2 text-xl font-black tracking-tight text-slate-800"
  >
    <span class="rounded-full bg-red-50 p-2 text-red-600">
      {#if overwrite}<TriangleAlert size={20} />{:else}<Trash2 size={20} />{/if}
    </span>
    {title}
  </h2>
  <p class="mt-3 text-sm leading-relaxed">
    {#if cleared}
      Another tab cleared the saved draft. Restoring will save this tab’s
      images, edits and print settings and turn autosave back on.
    {:else if overwrite}
      This tab’s images, edits and print settings will replace the saved draft.
      You can’t undo this.
    {:else}
      This will remove all images and edits from this browser and reset your
      print settings. You can’t undo this.
    {/if}
  </p>
  <div class="mt-5 flex gap-2 text-sm font-bold">
    <button
      type="button"
      class="flex-1 cursor-pointer rounded-xl border-2 border-slate-300 py-2.5 hover:bg-slate-100 focus-visible:outline-slate-500"
      onclick={() => (open = false)}
    >
      Cancel
    </button>
    <button
      type="button"
      class="flex-1 cursor-pointer rounded-xl border-2 border-red-700 bg-red-600 py-2.5 text-white hover:bg-red-700 focus-visible:outline-red-600 disabled:cursor-wait disabled:opacity-50"
      disabled={saving}
      onclick={() => {
        open = false;
        onconfirm();
      }}
    >
      {cleared ? "Restore" : overwrite ? "Overwrite" : "Clear draft"}
    </button>
  </div>
</Modal>
