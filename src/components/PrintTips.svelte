<script lang="ts">
  import {
    ArrowUpRight,
    Image as Picture,
    Layers,
    Printer,
    Scissors,
    X,
  } from "@lucide/svelte";

  import Callout from "./Callout.svelte";
  import Modal from "./Modal.svelte";

  let visible = $state(false);

  export function open() {
    visible = true;
  }
</script>

<Modal
  bind:open={visible}
  label="Artwork & printing tips"
  class="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto overscroll-contain rounded-[20px] bg-white text-slate-700 shadow-xl"
>
  <div
    class="sticky top-0 flex items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-3 sm:px-6"
  >
    <h2 class="text-xl font-black tracking-tight text-slate-800">
      Artwork &amp; printing tips
    </h2>
    <form method="dialog">
      <button
        class="shrink-0 cursor-pointer rounded-full bg-slate-100 p-2 hover:bg-red-50 hover:text-red-600"
        aria-label="Close tips"
      >
        <X size={18} />
      </button>
    </form>
  </div>
  <div class="grid gap-5 p-4 text-sm leading-relaxed sm:p-6">
    <section>
      <h3
        class="mb-1 flex items-center gap-2 text-base font-bold text-slate-800"
      >
        <Picture size={18} class="text-red-500" /> Find artwork
      </h3>
      {#snippet resource(label: string, href: string)}
        <a
          {href}
          target="_blank"
          rel="noopener noreferrer"
          class="font-bold text-red-700 underline underline-offset-2"
        >
          {label}<ArrowUpRight
            size={14}
            class="inline"
            aria-hidden="true"
          /><span class="sr-only"> (opens in a new tab)</span>
        </a>
      {/snippet}
      <p>
        Browse
        {@render resource(
          "The Art of Pokémon",
          "https://www.artofpkm.com/artwork/all",
        )}
        by Pokémon or illustrator, or use your own photos and drawings.
      </p>
      <p class="mt-2">
        For anime screenshots, look up a Pokémon in
        {@render resource(
          "Serebii’s Animédex",
          "https://www.serebii.net/anime/dex/393.shtml",
        )}
        or browse episodes on
        {@render resource("Serebii", "https://www.serebii.net/anime/pictures/")}
        and {@render resource("Fancaps", "https://fancaps.net/anime/")}.
        Bulbagarden Archives has galleries for the
        {@render resource(
          "anime",
          "https://archives.bulbagarden.net/wiki/Category:Anime_screenshots",
        )}
        and the
        {@render resource(
          "Scarlet & Violet games",
          "https://archives.bulbagarden.net/wiki/Category:Pokémon_Scarlet_and_Violet_screenshots",
        )}.
      </p>
      <p class="mt-2">
        Aim for <strong>300 DPI</strong> in the binder preview. If the number drops
        too low, zoom out or try a higher-resolution image. Otherwise, your images
        might turn out soft or pixelated.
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
      <h3
        class="mb-1 flex items-center gap-2 text-base font-bold text-slate-800"
      >
        <Layers size={18} class="text-red-500" /> Choose thicker paper
      </h3>
      <p>
        Try <strong>160–200 g/m² matte photo paper</strong> for sturdy inserts. Check
        that your printer can feed that weight and select the matching paper type
        in its print settings.
      </p>
    </section>
    <section>
      <h3
        class="mb-1 flex items-center gap-2 text-base font-bold text-slate-800"
      >
        <Printer size={18} class="text-red-500" /> Keep dark details sharp
      </h3>
      <p>
        For crisp outlines on matte paper, look for a photo inkjet that uses
        <strong>pigment black</strong> for that paper type. Some printers only use
        it for plain paper. Choose high quality and print one test sheet.
      </p>
      <a
        href="https://www.reddit.com/r/printers/wiki/index/"
        target="_blank"
        rel="noopener noreferrer"
        class="mt-2 inline-flex items-center gap-1 font-bold text-red-700 underline underline-offset-2"
      >
        Browse the r/printers wiki
        <ArrowUpRight size={14} aria-hidden="true" />
        <span class="sr-only">(opens in a new tab)</span>
      </a>
    </section>
    <section>
      <h3
        class="mb-1 flex items-center gap-2 text-base font-bold text-slate-800"
      >
        <Scissors size={18} class="text-red-500" /> Trim clean edges
      </h3>
      <p>
        Turn on <strong>Include cut lines</strong> and line up a paper trimmer with
        the marks for straight, even edges. If you own a Cricut or similar cutting
        machine, you can print and cut inserts to exact card size automatically, which
        is a big time saver if you’re making a lot.
      </p>
    </section>
    <p class="rounded-xl bg-slate-100 p-3">
      <strong>Print at actual size (100%).</strong> Match the PDF paper size to your
      loaded paper and turn off “Fit to page”. Check one insert in your binder before
      printing the rest.
    </p>
  </div>
</Modal>
