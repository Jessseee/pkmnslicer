<script lang="ts">
  import { Image as Picture } from "@lucide/svelte";
  import Panel from "./components/ui/Panel.svelte";
  import AutoHeight from "./components/ui/AutoHeight.svelte";
  import Callout from "./components/ui/Callout.svelte";

  import AppHeader from "./components/AppHeader.svelte";
  import AppFooter from "./components/AppFooter.svelte";
  import { Editor } from "./editor/editor.svelte.ts";
  import ImageSelector from "./editor/ImageSelector.svelte";
  import EditorModeSelector from "./editor/EditorModeSelector.svelte";
  import BinderPreview from "./editor/BinderPreview.svelte";
  import EditorControls from "./editor/EditorControls.svelte";
  import PrintSettings from "./print/PrintSettings.svelte";
  import { createWatermark } from "./print/watermark.ts";
  import { autosave } from "./storage/autosave.svelte.ts";
  import DraftConflictModal from "./storage/DraftConflictModal.svelte";
  import DraftConfirmation from "./storage/DraftConfirmation.svelte";

  const editor = new Editor();
  const { status, clear, overwrite } = autosave(editor);
  let showConflict = $state(false);
  $effect(() => {
    showConflict = !!status.conflict;
    if (status.conflict) confirmClear = false;
  });
  let confirmOverwrite = $state(false);
  let confirmClear = $state(false);
  let mark = $state<HTMLCanvasElement>();
  const locked = $derived(
    status.restoring || status.clearing || status.overwriting,
  );
</script>

<svelte:window
  ondragover={(e) => e.preventDefault()}
  ondrop={(e) => {
    e.preventDefault();
    if (!locked && !showConflict && !confirmClear && !confirmOverwrite)
      void editor.openFiles(e.dataTransfer?.files);
  }}
/>
<div
  class="relative isolate min-h-dvh max-[1180px]:pb-14 bg-linear-to-tr from-white to-[#daffff] bg-fixed text-[15px] leading-normal text-slate-700"
>
  <img
    class="fixed right-0 bottom-0 -z-10 w-[min(42vw,550px)]"
    src="/pokeball.svg"
    alt=""
  />

  <AppHeader
    {status}
    disabled={editor.loading || editor.busy}
    onreview={() => (showConflict = true)}
    onclear={() => (confirmClear = true)}
    onlogo={(image) => (mark = createWatermark(image))}
  />
  <DraftConflictModal
    bind:open={showConflict}
    cleared={status.conflict?.cleared}
    message={status.warning}
    disabled={status.overwriting || editor.busy || editor.loading}
    onoverwrite={() => (confirmOverwrite = true)}
  />
  <DraftConfirmation
    bind:open={confirmClear}
    saving={status.saving || !!status.conflict}
    onconfirm={clear}
  />
  <DraftConfirmation
    overwrite
    cleared={status.conflict?.cleared}
    bind:open={confirmOverwrite}
    saving={status.saving}
    onconfirm={overwrite}
  />
  <main
    inert={locked}
    class="mx-auto grid max-w-[540px] items-start gap-3.5 p-3 min-[781px]:max-w-[980px] min-[781px]:grid-cols-[1.45fr_1fr] min-[781px]:gap-5 min-[781px]:p-4 min-[781px]:pt-6"
  >
    <div class="min-w-0">
      <Panel
        icon={Picture}
        title="Binder preview"
        detail={`${editor.settings.cols} × ${editor.settings.rows}`}
      >
        <ImageSelector {editor} />
        <EditorModeSelector bind:editingPockets={editor.data.editingPockets} />
        <BinderPreview {editor} />
        <AutoHeight>
          <EditorControls {editor} />
          {#if status.warning && !status.conflict}
            <p role="alert" class="text-sm text-amber-800">{status.warning}</p>
          {/if}
          {#if editor.error}
            <p class="text-sm text-red-700" role="alert">
              {editor.error}
            </p>
          {/if}
        </AutoHeight>
      </Panel>
    </div>
    <aside class="grid min-w-0 gap-3.5">
      <PrintSettings {editor} {mark} />
      <div class="grid gap-1.5 min-[781px]:gap-2">
        <Callout
          title="Play PkmnGuessr"
          tagline="Can you guess today’s Pokémon?"
          href="https://pkmnguessr.jessseee.com/"
          icon="/pkmnguessr.png"
        />
        <Callout
          title="TCG Collector"
          tagline="Track your Pokémon cards"
          href="https://www.tcgcollector.com/"
          icon="/tcgcollector.svg"
        />
      </div>
    </aside>
  </main>

  <AppFooter />
</div>
