import assert from "node:assert/strict";
import { scenario, importImages, dimension } from "./app.ts";

scenario(
  "mobile navigation keeps each image's grid and crop independent",
  async (page) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await importImages(page, 2);
    await dimension(page, "Rows", 1);
    await page.getByText("Position image").click();
    const zoom = page.getByRole("slider");
    await zoom.fill("2");
    await page.getByRole("button", { name: "Next image" }).click();
    assert.equal(await zoom.inputValue(), "1");
    await page.getByText("Edit pockets").click();
    assert.equal(
      await page.getByRole("button", { name: /^Pocket \d+$/ }).count(),
      9,
    );
    await page.getByRole("button", { name: "Previous image" }).click();
    assert.equal(
      await page.getByRole("button", { name: /^Pocket \d+$/ }).count(),
      3,
    );
    await page.getByText("Position image").click();
    assert.equal(await zoom.inputValue(), "2");
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  },
);

scenario(
  "duplicates inherit edits and can be changed or removed independently",
  async (page) => {
    await importImages(page);
    await dimension(page, "Rows", 1);
    await dimension(page, "Columns", 2);
    const link = page.getByRole("button", { name: "Link pockets 1 and 2" });
    await link.click();
    await page.getByText("Position image").click();
    const zoom = page.getByRole("slider");
    await zoom.fill("2");
    await page
      .getByRole("button", { name: "Duplicate selected image" })
      .click();
    assert.equal(await zoom.inputValue(), "2");
    await page.getByRole("button", { name: /Reset crop/ }).click();
    assert.equal(await zoom.inputValue(), "1");
    await page.getByText("Edit pockets").click();
    assert.equal(await link.getAttribute("aria-pressed"), "true");
    await page.getByRole("button", { name: "Pocket 2", exact: true }).click();
    assert.equal(await link.count(), 0);
    await page.getByRole("button", { name: "Remove selected image" }).click();
    assert.equal(await link.getAttribute("aria-pressed"), "true");
    await page.getByText("Position image").click();
    assert.equal(await zoom.inputValue(), "2");
  },
);

scenario(
  "empty pockets disappear from the preview and cannot produce a blank PDF",
  async (page) => {
    await importImages(page);
    await dimension(page, "Rows", 1);
    await dimension(page, "Columns", 1);
    const pocket = page.getByRole("button", { name: "Pocket 1", exact: true });
    const download = page.getByText("Download PDF");
    for (const aligned of [true, false]) {
      await page
        .getByRole("checkbox", { name: /Align across/ })
        .setChecked(aligned);
      await pocket.click();
      assert.ok(await download.isDisabled());
      assert.equal(
        await page
          .locator("canvas")
          .first()
          .evaluate(
            (c: HTMLCanvasElement) =>
              c.getContext("2d")!.getImageData(c.width / 2, c.height / 2, 1, 1)
                .data[3],
          ),
        0,
      );
      await pocket.click();
      assert.ok(await download.isEnabled());
    }
  },
);

scenario(
  "previews repaint when a tab regains focus or its canvas is restored",
  async (page) => {
    await importImages(page);
    await page.getByText("Preview print sheets").click();
    const previews = page.locator("canvas");
    assert.equal(await previews.count(), 2);

    for (const event of ["focus", "contextrestored"]) {
      const restored = await previews.evaluateAll(async (nodes, event) => {
        const canvases = nodes as HTMLCanvasElement[];
        const before = canvases.map((canvas) => canvas.toDataURL());
        // Simulate the browser discarding the bitmaps during a window move.
        for (const canvas of canvases) canvas.width = canvas.width;
        if (event === "focus") window.dispatchEvent(new Event(event));
        else
          for (const canvas of canvases) canvas.dispatchEvent(new Event(event));
        await new Promise(requestAnimationFrame);
        return canvases.every((canvas, i) => canvas.toDataURL() === before[i]);
      }, event);
      assert.ok(restored, event);
    }
  },
);
