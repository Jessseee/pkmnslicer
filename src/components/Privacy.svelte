<script lang="ts">
  import { ShieldCheck } from "@lucide/svelte";
  import InfoModal from "./ui/InfoModal.svelte";
  import ExternalLink from "./ui/ExternalLink.svelte";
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

<InfoModal
  compact
  bind:open
  title="Privacy"
  closeLabel="Close privacy"
  icon={ShieldCheck}
>
  <section>
    <h3 class="mb-1 text-base font-bold text-slate-800">
      Your images and drafts
    </h3>
    <p>
      PkmnSlicer edits your images and creates PDFs in your browser. It doesn’t
      upload your artwork or PDFs.
    </p>
    <p class="mt-2">
      Your browser saves a copy of your images, edits and print settings so you
      can pick up where you left off. Anyone using the same browser profile can
      open your draft.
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
    <ExternalLink
      standalone
      href="https://www.cloudflare.com/privacypolicy/"
      label="Cloudflare’s privacy policy"
    />
  </section>
</InfoModal>
