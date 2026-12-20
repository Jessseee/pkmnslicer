import { PDFDocument } from "pdf-lib";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { chromium } from "playwright";
const browser = await chromium.launch({ executablePath: process.env.CHROME });
try {
  const p = await browser.newPage();
  p.setDefaultTimeout(5000);
  const errors: Error[] = [];
  p.on("pageerror", (e) => errors.push(e));
  await p.goto("http://127.0.0.1:8788");
  await p.locator("canvas").waitFor();
  const tips = p.getByRole("button", { name: "Print tips" });
  const guide = p.getByRole("dialog", { name: "Artwork & printing tips" });
  for (const width of [1280, 375, 320]) {
    await p.setViewportSize({ width, height: 850 });
    assert.equal(
      width,
      await p.evaluate(() => document.documentElement.scrollWidth),
    );
    await tips.click();
    await guide.waitFor();
    assert.ok(await guide.evaluate((el) => el.scrollWidth <= el.clientWidth));
    assert.equal(
      await guide.getByRole("link", { name: /The Art of Pokémon/ }).getAttribute("href"),
      "https://www.artofpkm.com/artwork/all",
    );
    const artwork = guide.locator("section").filter({
      has: p.getByRole("heading", { name: "Find artwork" }),
    });
    const links = artwork.getByRole("link");
    assert.equal(await links.count(), 6);
    assert.ok(
      await links.evaluateAll((items) =>
        items.every((link) => link.getAttribute("target") === "_blank"),
      ),
    );
    const wiki = guide.getByRole("link", { name: /r\/printers wiki/ });
    assert.equal(
      await wiki.getAttribute("href"),
      "https://www.reddit.com/r/printers/wiki/index/",
    );
    assert.equal(await wiki.getAttribute("target"), "_blank");
    if (width === 375) await p.keyboard.press("Escape");
    else await guide.getByRole("button", { name: "Close tips" }).click();
    await guide.waitFor({ state: "hidden" });
    assert.ok(await tips.evaluate((el) => document.activeElement === el));
  }
  const edit = p.getByRole("button", { name: "Edit pockets" });
  const position = p.getByRole("button", { name: "Position image" });
  const overlay = p.getByRole("group", { name: "Pocket layout" });
  assert.equal(await edit.getAttribute("aria-pressed"), "true");
  const dimension = (name: string, n: number) =>
    p
      .getByRole("group", { name, exact: true })
      .getByRole("button", { name: String(n), exact: true });
  const alignment = p.getByRole("checkbox", { name: /Align across/ });
  const preview = p.locator("canvas").first();
  const size = p.locator("select").first();
  await size.selectOption("Card");
  await dimension("Columns", 2).click();
  for (const aligned of [true, false]) {
    await alignment.setChecked(aligned);
    const borders = await preview.evaluate((canvas: HTMLCanvasElement) => {
      const { width, height } = canvas;
      const ctx = canvas.getContext("2d")!;
      const red = (x: number, y: number) =>
        ctx.getImageData(x, y, 1, 1).data[0];
      const x = Math.floor(width / 4);
      const y = Math.floor(height / 6);
      return [0, 1, 2].every((d) =>
        [
          red(d, y),
          red(width - 1 - d, y),
          red(x, d),
          red(x, height - 1 - d),
        ].every((value) => value < red(x, y)),
      );
    });
    assert.ok(borders, `Clipped outer card border with alignment ${aligned}`);
  }
  await alignment.check();
  await dimension("Columns", 3).click();
  await size.selectOption("Full pocket");
  await p.locator("input[multiple]").setInputFiles([
    {
      name: "1234567890".repeat(12) + ".png",
      mimeType: "image/png",
      buffer: await readFile("public/hm01.png"),
    },
    {
      name: "pokeball.svg",
      mimeType: "image/svg+xml",
      buffer: await readFile("public/pokeball.svg"),
    },
  ]);
  const image1 = p.getByRole("button", { name: /Edit image 1/ });
  const image2 = p.getByRole("button", { name: /Edit image 2/ });
  await image2.waitFor();
  const navigation = p.getByRole("group", { name: "Image navigation" });
  const previous = navigation.getByRole("button", { name: "Previous image" });
  const next = navigation.getByRole("button", { name: "Next image" });
  for (const width of [1280, 781, 375, 320]) {
    await p.setViewportSize({ width, height: 850 });
    assert.equal(await navigation.isVisible(), width < 781);
    if (width < 781) {
      for (const arrow of [previous, next]) {
        const box = await arrow.boundingBox();
        assert.ok(box && box.width >= 44 && box.height >= 44);
      }
    }
    const inside = await p
      .getByRole("button", { name: "Remove selected image" })
      .evaluate((button) => {
        const card = button.closest("section")!;
        const edge =
          card.getBoundingClientRect().right -
          parseFloat(getComputedStyle(card).paddingRight);
        return button.getBoundingClientRect().right <= edge;
      });
    assert.ok(inside, "Delete button outside card at " + width + "px");
  }
  assert.deepEqual(await overlay.boundingBox(), await preview.boundingBox());
  await position.click();
  assert.equal(await overlay.count(), 0);
  const zoom = p.getByRole("slider");
  await zoom.fill("2");
  assert.ok(await previous.isDisabled());
  await next.click();
  assert.ok(await next.isDisabled());
  assert.equal(await image2.getAttribute("aria-pressed"), "true");
  assert.equal(await zoom.inputValue(), "1");
  await previous.click();
  assert.equal(await image1.getAttribute("aria-pressed"), "true");
  assert.equal(await zoom.inputValue(), "2");
  assert.equal(
    await p.evaluate(() => document.documentElement.scrollWidth),
    320,
  );
  await p.getByText("Rotate").click();
  await edit.click();
  const link = p.getByRole("button", {
    name: "Link pockets 1 and 2",
    exact: true,
  });
  const first = p.getByRole("button", { name: "Pocket 1", exact: true });
  const second = p.getByRole("button", { name: "Pocket 2", exact: true });
  await link.click();
  const left = await first.boundingBox();
  const right = await second.boundingBox();
  assert.ok(left && right && Math.abs(left.x + left.width - right.x) < 0.1);
  const pixelAlpha = (x: number, y: number) =>
    preview.evaluate(
      (canvas: HTMLCanvasElement, [x, y]) =>
        canvas
          .getContext("2d")!
          .getImageData(
            Math.floor(canvas.width * x),
            Math.floor(canvas.height * y),
            1,
            1,
          ).data[3],
      [x, y],
    );
  await alignment.uncheck();
  const divider = () =>
    preview.evaluate((canvas: HTMLCanvasElement) =>
      Array.from(
        canvas
          .getContext("2d")!
          .getImageData(
            Math.round(canvas.width / 3),
            Math.floor(canvas.height / 6),
            1,
            1,
          ).data,
      ),
    );
  const mergedPixel = await divider();
  await link.click();
  const edgePixel = await divider();
  assert.notDeepEqual(edgePixel, mergedPixel);
  assert.equal(edgePixel[3], 255);
  await link.click();
  assert.deepEqual(await divider(), mergedPixel);
  assert.equal(await pixelAlpha(1 / 6, 1 / 3), 255);
  assert.equal(await pixelAlpha(2 / 3, 1 / 6), 255);
  const third = p.getByRole("button", { name: "Pocket 3", exact: true });
  await third.click();
  assert.equal(await pixelAlpha(5 / 6, 1 / 6), 0);
  await third.click();
  await alignment.check();
  assert.equal(await pixelAlpha(1 / 6, 1 / 3), 0);
  await link.click();
  assert.equal(await link.getAttribute("aria-pressed"), "false");
  await link.click();
  await second.click();
  assert.equal(await link.count(), 0);
  await second.click();
  await link.click();
  await p.locator("select").last().selectOption("A4");
  await p.getByText("Preview print sheets").click();
  const sheets = p.getByRole("group", { name: "Print sheet navigation" });
  const back = sheets.getByRole("button", { name: "Previous sheet" });
  const forward = sheets.getByRole("button", { name: "Next sheet" });
  assert.ok(await back.isDisabled());
  await forward.click();
  assert.equal(await sheets.getByRole("status").innerText(), "2 / 3");
  await back.click();
  assert.equal(await sheets.getByRole("status").innerText(), "1 / 3");
  const wait = p.waitForEvent("download");
  await p.getByText("Download PDF").click();
  await (await wait).saveAs("/tmp/slicer-test.pdf");
  const pdf = await PDFDocument.load(await readFile("/tmp/slicer-test.pdf"));
  assert.equal(pdf.getPageCount(), 3);
  assert.ok(pdf.getPage(0).getWidth() > pdf.getPage(0).getHeight());
  await image2.click();
  assert.equal(await link.getAttribute("aria-pressed"), "false");
  await dimension("Columns", 2).click();
  await dimension("Rows", 1).click();
  await second.click();
  await p.locator("input[multiple]").setInputFiles("public/hm01.png");
  const image3 = p.getByRole("button", { name: /Edit image 3/ });
  await image3.waitFor();
  assert.equal(await image3.getAttribute("aria-pressed"), "true");
  assert.equal(await second.getAttribute("aria-pressed"), "false");
  await dimension("Columns", 1).click();
  await p
    .locator("input[type=file]:not([multiple])")
    .setInputFiles("public/pokeball.svg");
  await p.getByRole("button", { name: /Edit image 3: pokeball/ }).waitFor();
  assert.equal(
    await dimension("Columns", 1).getAttribute("aria-pressed"),
    "true",
  );
  await image2.click();
  assert.equal(await second.getAttribute("aria-pressed"), "false");
  await second.click();
  await link.click();
  await image1.click();
  assert.equal(await dimension("Rows", 3).getAttribute("aria-pressed"), "true");
  assert.equal(await link.getAttribute("aria-pressed"), "true");
  await p.locator("select").first().selectOption("Card");
  await position.click();
  await zoom.fill("2");
  assert.match(
    await p.locator('[aria-live="polite"]').innerText(),
    /10 pieces on 2 sheets/,
  );
  const mixed = p.waitForEvent("download");
  await p.getByText("Download PDF").click();
  await (await mixed).saveAs("/tmp/slicer-mixed.pdf");
  const mixedPdf = await PDFDocument.load(
    await readFile("/tmp/slicer-mixed.pdf"),
  );
  assert.equal(mixedPdf.getPageCount(), 2);
  await image2.click();
  assert.equal(await p.locator("select").first().inputValue(), "Card");
  await edit.click();
  await p.getByText("Apply layout to all").click();
  await image1.click();
  await position.click();
  assert.equal(await zoom.inputValue(), "2");
  await edit.click();
  assert.equal(
    await dimension("Columns", 2).getAttribute("aria-pressed"),
    "true",
  );
  assert.equal(await link.getAttribute("aria-pressed"), "true");
  await link.click();
  await image3.click();
  assert.equal(await link.getAttribute("aria-pressed"), "true");
  await p.getByRole("button", { name: "Remove selected image" }).click();
  await position.click();
  assert.equal(await zoom.inputValue(), "1");
  await p.getByRole("button", { name: "Remove selected image" }).click();
  await edit.click();
  await link.click();
  await position.click();
  const pixels = () =>
    preview.evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL());
  const original = await pixels();
  await p.getByRole("button", { name: "Duplicate selected image" }).click();
  assert.equal(await image2.getAttribute("aria-pressed"), "true");
  assert.equal(await zoom.inputValue(), "2");
  assert.equal(await pixels(), original);
  assert.match(
    await p.locator('[aria-live="polite"]').innerText(),
    /2 pieces on 1 sheet/,
  );
  const doubled = p.waitForEvent("download");
  await p.getByText("Download PDF").click();
  await (await doubled).saveAs("/tmp/slicer-duplicate.pdf");
  await zoom.fill("1");
  await edit.click();
  await link.click();
  await image1.click();
  await position.click();
  assert.equal(await zoom.inputValue(), "2");
  await edit.click();
  assert.equal(await link.getAttribute("aria-pressed"), "true");
  assert.equal(await pixels(), original);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
