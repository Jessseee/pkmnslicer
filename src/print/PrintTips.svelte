<script lang="ts">
  import { Image as Picture, Layers, Printer, Scissors } from "@lucide/svelte";
  import InfoModal from "../components/ui/InfoModal.svelte";
  import ExternalLink from "../components/ui/ExternalLink.svelte";
  import Callout from "../components/ui/Callout.svelte";
  let { open = $bindable() }: { open: boolean } = $props();
</script>

<InfoModal
  bind:open
  title="Artwork &amp; printing tips"
  closeLabel="Close tips"
>
  <section>
    <h3 class="mb-1 flex items-center gap-2 text-base font-bold text-slate-800">
      <Picture size={18} class="text-red-500" /> Find artwork
    </h3>

    <p>
      Browse
      <ExternalLink
        label="The Art of Pokémon"
        href="https://www.artofpkm.com/artwork/all"
      />
      by Pokémon or illustrator, or use your own photos and drawings.
    </p>
    <p class="mt-2">
      For anime screenshots, look up a Pokémon in
      <ExternalLink
        label="Serebii’s Animédex"
        href="https://www.serebii.net/anime/dex/393.shtml"
      />
      or browse episodes on
      <ExternalLink
        label="Serebii"
        href="https://www.serebii.net/anime/pictures/"
      />
      and <ExternalLink label="Fancaps" href="https://fancaps.net/anime/" />.
      Bulbagarden Archives has galleries for the
      <ExternalLink
        label="anime"
        href="https://archives.bulbagarden.net/wiki/Category:Anime_screenshots"
      />
      and the
      <ExternalLink
        label="Scarlet & Violet games"
        href="https://archives.bulbagarden.net/wiki/Category:Pokémon_Scarlet_and_Violet_screenshots"
      />.
    </p>
    <p class="mt-2">
      Aim for <strong>300 DPI</strong> in the binder preview. If the number drops
      too low, zoom out or try a higher-resolution image. Otherwise, your images might
      turn out soft or pixelated.
    </p>
  </section>
  <Callout
    title="Try the Michi Method"
    tagline="Binder ideas by @peeplop"
    href="https://www.instagram.com/peeplop/"
    icon="/piplup.png"
    zoomIcon
  />
  <section>
    <h3 class="mb-1 flex items-center gap-2 text-base font-bold text-slate-800">
      <Layers size={18} class="text-red-500" /> Choose thicker paper
    </h3>
    <p>
      Try <strong>160–200 g/m² matte photo paper</strong> for sturdy inserts. Check
      that your printer can feed that weight and select the matching paper type in
      its print settings.
    </p>
  </section>
  <section>
    <h3 class="mb-1 flex items-center gap-2 text-base font-bold text-slate-800">
      <Printer size={18} class="text-red-500" /> Keep dark details sharp
    </h3>
    <p>
      For crisp outlines on matte paper, look for a photo inkjet that uses
      <strong>pigment black</strong> for that paper type. Some printers only use it
      for plain paper. Choose high quality and print one test sheet.
    </p>
    <ExternalLink
      standalone
      href="https://www.reddit.com/r/printers/wiki/index/"
      label="Browse the r/printers wiki"
    />
  </section>
  <section>
    <h3 class="mb-1 flex items-center gap-2 text-base font-bold text-slate-800">
      <Scissors size={18} class="text-red-500" /> Trim clean edges
    </h3>
    <p>
      Turn on <strong>Include cut lines</strong> and line up a paper trimmer with
      the marks for straight, even edges. If you own a Cricut or similar cutting machine,
      you can print and cut inserts to exact card size automatically, which is a big
      time saver if you’re making a lot.
    </p>
  </section>
  <p class="rounded-xl bg-slate-100 p-3">
    <strong>Print at actual size (100%).</strong> Match the PDF paper size to your
    loaded paper and turn off “Fit to page”. Check one insert in your binder before
    printing the rest.
  </p>
</InfoModal>
