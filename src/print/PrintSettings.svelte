<script lang="ts">
  import { Info, Printer, Download } from "@lucide/svelte";
  import Panel from "../components/ui/Panel.svelte";
  import ActionButton from "../components/ui/ActionButton.svelte";
  import SelectField from "../components/ui/SelectField.svelte";
  import Checkbox from "../components/ui/Checkbox.svelte";

  import { sizes, papers } from "../settings.ts";
  import { crop } from "../editor/crop.ts";
  import PrintTips from "./PrintTips.svelte";
  import PrintPreview from "./PrintPreview.svelte";
  import type { Editor } from "../editor/editor.svelte.ts";
  let { editor, mark }: { editor: Editor; mark?: HTMLCanvasElement } = $props();
  const plan = $derived(editor.plan);

  const count = $derived(plan.count);
  let tips = $state(false);
  async function save() {
    if (editor.busy || !plan.pages.length) return;
    editor.busy = true;
    editor.error = "";
    try {
      const images = editor.data.photos.map((photo, index) => ({
        source: photo.source,
        frame: crop(photo, plan.grids[index]),
      }));
      const snapshot = plan;
      const lines = editor.data.lines;
      const { download } = await import("./pdf.ts");
      await download(images, snapshot, lines, mark);
    } catch {
      editor.error = "PDF export failed. Try a smaller picture.";
    } finally {
      editor.busy = false;
    }
  }
</script>

<PrintTips bind:open={tips} />
<Panel icon={Printer} title="Print settings">
  {#snippet action()}
    <button
      type="button"
      class="flex shrink-0 cursor-pointer items-center gap-1 rounded-full bg-slate-100 px-3 py-1 -mb-1 text-sm font-bold hover:bg-red-50 hover:text-red-600 focus-visible:outline-red-600"
      aria-haspopup="dialog"
      onclick={() => (tips = true)}
    >
      <Info size={16} /> Print tips
    </button>
  {/snippet}
  <SelectField label="Size" bind:value={editor.data.size}>
    {#each Object.entries(sizes) as [name, [w, h]]}
      <option value={name}>{name} · {w} × {h} in</option>
    {/each}
  </SelectField>
  <Checkbox
    label="Align across ⅛″ pocket seams"
    bind:checked={editor.data.align}
  />
  <SelectField label="Paper" bind:value={editor.data.paper}>
    {#each Object.keys(papers) as name}
      <option>{name}</option>
    {/each}
  </SelectField>
  <Checkbox label="Include cut lines" bind:checked={editor.data.lines} />
  <p class="text-sm text-slate-600" aria-live="polite">
    {count} piece{count === 1 ? "" : "s"} on {plan.pages.length} sheet{plan
      .pages.length === 1
      ? ""
      : "s"} · {plan.pw > plan.ph ? "Landscape" : "Portrait"} · Print at 100% actual
    size
  </p>
  {#if plan.pages.length}
    <PrintPreview {editor} {mark} />
  {/if}
  <ActionButton
    primary
    disabled={!plan.pages.length || editor.loading || editor.busy}
    onclick={save}
  >
    <Download />{editor.busy ? "Building PDF…" : "Download PDF"}
  </ActionButton>
</Panel>
