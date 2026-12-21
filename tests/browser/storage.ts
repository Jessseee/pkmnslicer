import assert from "node:assert/strict";
import type { Page } from "playwright";
import { scenario, ready, importImages, paper } from "./app.ts";

async function clear(page: Page) {
  await page.getByRole("button", { name: "Clear draft" }).click();
  const dialog = page.getByRole("dialog", { name: "Clear draft?" });
  await dialog.getByRole("button", { name: "Clear draft" }).click();
  await dialog.waitFor({ state: "hidden" });
  await ready(page);
}

scenario(
  "refresh restores artwork, merged pockets, crop and paper until cleared",
  async (page) => {
    await importImages(page);
    const link = page.getByRole("button", { name: "Link pockets 1 and 2" });
    await link.click();
    await page.getByText("Position image").click();
    await page.getByText("Rotate").click();
    await page.getByRole("slider").fill("3");
    await paper(page).selectOption("US Letter");
    await ready(page);
    const pixels = () =>
      page
        .locator("canvas")
        .first()
        .evaluate((c: HTMLCanvasElement) => c.toDataURL());
    const before = await pixels();
    await page.reload();
    await ready(page);
    assert.equal(await pixels(), before);
    assert.equal(await page.getByRole("slider").inputValue(), "3");
    assert.equal(await paper(page).inputValue(), "US Letter");
    await page.getByText("Edit pockets").click();
    assert.equal(await link.getAttribute("aria-pressed"), "true");
    await clear(page);
    await page.reload();
    await ready(page);
    assert.ok(await page.getByText("Choose images").isVisible());
    assert.equal(await paper(page).inputValue(), "A4");
    await paper(page).selectOption("A3");
    await ready(page);
    await page.reload();
    await ready(page);
    assert.equal(await paper(page).inputValue(), "A3");
  },
);

scenario(
  "a stale tab cannot overwrite or delete a newer draft",
  async (page) => {
    await importImages(page);
    await ready(page);
    const stale = await page.context().newPage();
    await stale.goto(page.url());
    await ready(stale);
    await paper(page).selectOption("A3");
    await ready(page);
    await paper(stale).selectOption("A5");
    await stale.setViewportSize({ width: 320, height: 680 });
    const warning = stale.getByRole("dialog", {
      name: "Another tab changed your draft",
    });
    await warning.waitFor();
    assert.match(await warning.innerText(), /Saving is paused/);
    await warning.getByText("Continue without saving").click();
    await warning.waitFor({ state: "hidden" });
    assert.equal(await paper(stale).inputValue(), "A5");
    assert.ok(await stale.getByText("Download PDF").isEnabled());
    await stale.getByRole("button", { name: "Draft options" }).click();
    await Promise.all([
      stale.waitForEvent("load"),
      warning.getByText("Reload latest draft").click(),
    ]);
    await ready(stale);
    assert.equal(await paper(stale).inputValue(), "A3");
    assert.equal(await warning.count(), 0);
    await paper(page).selectOption("US Legal");
    await ready(page);
    await clear(stale);
    await warning.waitFor();
    await page.reload();
    await ready(page);
    assert.equal(await paper(page).inputValue(), "US Legal");
    assert.ok(await page.getByText("hm01.png", { exact: true }).isVisible());
    await stale.reload();
    await ready(stale);
    await clear(page);
    await stale.evaluate(() => window.dispatchEvent(new Event("focus")));
    const cleared = stale.getByRole("dialog", {
      name: "Another tab cleared your draft",
    });
    await cleared.waitFor();
    assert.ok(await cleared.getByText("Start fresh").isVisible());
    await stale.keyboard.press("Escape");
    await paper(stale).selectOption("US Letter");
    await ready(stale);
    await page.reload();
    await ready(page);
    assert.ok(await page.getByText("Choose images").isVisible());
    await stale.getByText("Draft options").click();
    await cleared.getByText("Restore this tab’s draft").click();
    await stale.getByRole("button", { name: "Restore", exact: true }).click();
    await cleared.waitFor({ state: "hidden" });
    await page.reload();
    await ready(page);
    assert.equal(await paper(page).inputValue(), "US Letter");
    assert.ok(await page.getByText("hm01.png", { exact: true }).isVisible());
  },
);

scenario(
  "unavailable browser storage warns without blocking editing",
  async (page) => {
    await page.addInitScript(() =>
      Object.defineProperty(window, "indexedDB", { value: undefined }),
    );
    await page.reload();
    await page.getByRole("alert").waitFor();
    await importImages(page);
    assert.ok(await page.getByText("Download PDF").isEnabled());
  },
);

scenario(
  "overwrite requires confirmation for the latest revision and restores missing artwork",
  async (page) => {
    await importImages(page);
    await ready(page);
    const old = await page.context().newPage();
    await old.goto(page.url());
    await ready(old);
    await page.getByRole("button", { name: "Remove selected image" }).click();
    await ready(page);
    await paper(old).selectOption("A5");
    const overwrite = old.getByRole("button", {
      name: "Overwrite saved draft",
    });
    const dialog = old.getByRole("dialog", { name: "Overwrite saved draft?" });
    const confirm = dialog.getByRole("button", {
      name: "Overwrite",
      exact: true,
    });
    await overwrite.click();
    await dialog.getByText("Cancel").click();
    await overwrite.click();
    await paper(page).selectOption("A3");
    await ready(page);
    await confirm.click();
    await old.getByText(/draft changed again/).waitFor();
    await page.reload();
    await ready(page);
    assert.equal(await paper(page).inputValue(), "A3");
    await overwrite.click();
    await confirm.click();
    await old.getByRole("dialog").waitFor({ state: "hidden" });
    await page.reload();
    await ready(page);
    assert.equal(await paper(page).inputValue(), "A5");
    assert.ok(await page.getByText("hm01.png", { exact: true }).isVisible());
    await paper(old).selectOption("US Letter");
    await ready(old);
    await old.reload();
    await ready(old);
    assert.equal(await paper(old).inputValue(), "US Letter");
  },
);
