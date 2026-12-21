<script lang="ts">
  import { ArrowUpRight, ShieldCheck, X } from "@lucide/svelte";
  import Modal from "./Modal.svelte";

  let open = $state(false);
</script>

<button
  type="button"
  aria-label="Privacy"
  title="Privacy"
  aria-haspopup="dialog"
  onclick={() => (open = true)}
  class="flex h-11 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-2 transition-colors hover:text-slate-800 focus-visible:outline-red-600 min-[781px]:rounded-full min-[781px]:hover:bg-white/80"
>
  <ShieldCheck size={17} class="max-[781px]:size-[15px]" aria-hidden="true" />
  Privacy
</button>

<Modal
  bind:open
  label="Privacy"
  class="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-md overflow-y-auto overscroll-contain rounded-[20px] bg-white text-slate-700 shadow-xl"
>
  <div
    class="sticky top-0 flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 sm:px-6"
  >
    <h2
      class="flex items-center gap-2 text-xl font-black tracking-tight text-slate-800"
    >
      <ShieldCheck size={20} class="text-red-500" aria-hidden="true" />
      Privacy
    </h2>
    <form method="dialog">
      <button
        aria-label="Close privacy"
        class="grid size-11 cursor-pointer place-items-center rounded-full bg-slate-100 hover:bg-red-50 hover:text-red-600 focus-visible:outline-red-600"
      >
        <X size={18} />
      </button>
    </form>
  </div>
  <div class="grid gap-4 p-4 text-sm leading-relaxed sm:p-6">
    <section>
      <h3 class="mb-1 text-base font-bold text-slate-800">
        Your images and drafts
      </h3>
      <p>
        PkmnSlicer edits your images and creates PDFs in your browser. It
        doesn’t upload your artwork or PDFs.
      </p>
      <p class="mt-2">
        Your browser saves a copy of your images, edits and print settings so
        you can pick up where you left off. Anyone using the same browser
        profile can open your draft.
      </p>
      <p class="mt-2">
        Use <strong>Clear draft</strong> at the top of the page to delete the saved
        copy. Your original images and downloaded PDFs stay on your device.
      </p>
    </section>
    <section>
      <h3 class="mb-1 text-base font-bold text-slate-800">
        Hosting and analytics
      </h3>
      <p>
        Cloudflare processes web requests, including your IP address, to deliver
        and protect this site. It provides traffic and performance statistics.
        PkmnSlicer doesn’t use advertising cookies.
      </p>
      <a
        href="https://www.cloudflare.com/privacypolicy/"
        target="_blank"
        rel="noopener noreferrer"
        class="mt-2 inline-flex items-center gap-1 font-bold text-red-700 underline underline-offset-2"
      >
        Cloudflare’s privacy policy
        <ArrowUpRight size={14} aria-hidden="true" />
        <span class="sr-only">(opens in a new tab)</span>
      </a>
    </section>
  </div>
</Modal>
