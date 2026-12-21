# PkmnSlicer

A browser-only Svelte, Tailwind CSS and Vite binder slicer. Images and PDF generation stay on the device. Print the PDF at actual size (100%). The optional seam correction skips ⅛ inch between pockets.
Choose or drop multiple images, then select a thumbnail to adjust its position, zoom and rotation. Each image has its own grid, linked pairs and empty pockets. New images inherit the selected layout. Pocket size, seam correction, paper and cut lines are shared.

The editor automatically saves one draft per site in this browser’s IndexedDB. Wait for **Progress stored on your device** before refreshing. It stores rendered PNGs, filenames, edits and print settings locally. Anyone using the same browser profile can reopen the draft. Use **Clear draft** on shared devices. Clearing site data, private browsing cleanup or browser storage eviction can remove it.

Open **Preview print sheets** to inspect the combined PDF layout. The planner packs linked pairs first, fills remaining space with single pieces across images and chooses landscape when it saves sheets. It keeps a quarter-inch margin and never shrinks the print dimensions. Large batches of high-resolution pictures may need to be split to fit browser memory.

Use Node 24 and pnpm 12. Run `pnpm install`, then `pnpm dev`.

- `pnpm check` checks TypeScript. `pnpm test` checks print geometry.
- `pnpm build` generates static files in `dist`.
- `pnpm preview` builds and serves the app with local Cloudflare Pages.
- With preview running on port 8788, run `pnpm exec playwright install chromium` then `pnpm test:smoke` to test PDF download.

## Cloudflare Pages

For direct upload, authenticate with `pnpm exec wrangler login`. If needed, create the project once with `pnpm exec wrangler pages project create pkmnslicer --production-branch main`. Run `pnpm run deploy --branch main` to publish production. Use the explicit run command because pnpm has its own deploy command.

For Git integration instead, configure Pages with build command `pnpm build` and output directory `dist`. No server bindings or application secrets are needed.
