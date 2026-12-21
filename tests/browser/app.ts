import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { chromium, type Browser, type Page } from "playwright";
import { preview, type PreviewServer } from "vite";

let browser: Browser;
let server: PreviewServer;

before(async () => {
  server = await preview({ preview: { host: "127.0.0.1", port: 0 } });
  browser = await chromium.launch({ executablePath: process.env.CHROME });
});

after(async () => {
  await browser?.close();
  await server?.close();
});

export async function ready(page: Page) {
  await page.locator("main:not([inert])").waitFor();
  await page.locator("[role=status][aria-busy=false]").waitFor();
}

export function scenario(name: string, run: (page: Page) => Promise<void>) {
  test(name, async (t) => {
    const context = await browser.newContext({ reducedMotion: "reduce" });
    t.after(() => context.close());
    context.setDefaultTimeout(5000);
    const errors: Error[] = [];
    context.on("page", (page) => page.on("pageerror", (e) => errors.push(e)));
    const page = await context.newPage();
    await page.goto(server.resolvedUrls!.local[0]);
    await ready(page);
    await run(page);
    assert.deepEqual(errors, []);
  });
}

export async function importImages(page: Page, count = 1) {
  await page
    .locator("input[multiple]")
    .setInputFiles(Array(count).fill("public/hm01.png"));
  await page
    .getByRole("button", { name: "Duplicate selected image" })
    .click({ trial: true });
}

export function dimension(page: Page, axis: "Columns" | "Rows", n: number) {
  return page
    .getByRole("group", { name: axis })
    .getByRole("button", { name: String(n), exact: true })
    .click();
}

export const paper = (page: Page) =>
  page.getByRole("combobox", { name: "Paper" });
