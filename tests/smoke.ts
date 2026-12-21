import { PDFDocument } from "pdf-lib";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { chromium } from "playwright";
const browser = await chromium.launch({ executablePath: process.env.CHROME });
try {
  const context = await browser.newContext();
  const p = await context.newPage();
  p.setDefaultTimeout(5000);
  const errors: Error[] = [];
  p.on("pageerror", (e) => errors.push(e));
  await p.goto("http://127.0.0.1:8788");
  await p.locator("canvas").waitFor();
  const privacy = p.getByRole("button", { name: "Privacy", exact: true });
  const notice = p.getByRole("dialog", { name: "Privacy" });
  const tips = p.getByRole("button", { name: "Print tips" });
  const guide = p.getByRole("dialog", { name: "Artwork & printing tips" });
  for (const width of [1280, 1180, 1179, 375, 320]) {
    await p.setViewportSize({ width, height: 850 });
    assert.equal(
      width,
      await p.evaluate(() => document.documentElement.scrollWidth),
    );
    const header = p.locator("header");
    const centers = await header.locator("h1, [role=status], button, a:visible").evaluateAll(
      (items) => items.map((item) => {
        const { top, height } = item.getBoundingClientRect();
        return top + height / 2;
      }),
    );
    assert.ok(Math.max(...centers) - Math.min(...centers) < 1, "Single-row header");
    const github = p.locator('a[href="https://github.com/Jessseee/pkmnslicer"]:visible');
    assert.equal(await github.count(), 1);
    assert.equal(await github.getAttribute("target"), "_blank");
    assert.ok((await github.innerText()).startsWith("Source"));
    assert.ok(await github.evaluate((link, mobile) =>
      !!link.closest(mobile ? "footer" : "header"), width < 781,
    ));
    assert.equal(await privacy.innerText(), "Privacy");
    const collector = p.getByRole("link", { name: /TCG Collector/ });
    assert.equal(await collector.getAttribute("href"), "https://www.tcgcollector.com/");
    assert.equal(await p.getByRole("link", { name: /Michi Method/ }).count(), 0);
    const trigger = await privacy.boundingBox();
    const editor = await p.locator("main").boundingBox();
    assert.ok(trigger && editor);
    assert.ok(trigger.x + trigger.width <= editor.x || trigger.y >= editor.y + editor.height);
    await privacy.click();
    await notice.waitFor();
    assert.ok(await notice.evaluate((el) => el.scrollWidth <= el.clientWidth));
    if (width === 375) await p.keyboard.press("Escape");
    else if (width === 320) await p.mouse.click(4, 4);
    else await notice.getByRole("button", { name: "Close privacy" }).click();
    await notice.waitFor({ state: "hidden" });
    assert.ok(await privacy.evaluate((el) => document.activeElement === el));
    await tips.click();
    await guide.waitFor();
    assert.equal(
      await guide.getByRole("link", { name: /Michi Method/ }).getAttribute("href"),
      "https://www.instagram.com/peeplop/",
    );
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
    else if (width === 1280) await p.mouse.click(4, 4);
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
    // Let the image selector finish resizing before comparing editing modes.
    await p.evaluate(async () => {
      await new Promise(requestAnimationFrame);
      await new Promise(requestAnimationFrame);
      await Promise.allSettled(document.getAnimations().map((a) => a.finished));
    });
    const previewTop = () =>
      preview.evaluate((el) => el.getBoundingClientRect().top + window.scrollY);
    const cardHeight = () =>
      preview.evaluate((el) => el.closest("section")!.getBoundingClientRect().height);
    const top = await previewTop();
    const height = await cardHeight();
    for (const mode of [position, edit]) {
      await mode.click();
      await p.evaluate(async () => {
        await new Promise(requestAnimationFrame);
        await Promise.allSettled(document.getAnimations().map((a) => a.finished));
      });
      const tools = p.getByRole("group", { name: "Preview tools" });
      const highlight = await tools.locator(":scope > span").boundingBox();
      const button = await mode.boundingBox();
      const canvas = await preview.boundingBox();
      assert.ok(highlight && button && canvas);
      assert.ok(button.y + button.height <= canvas.y);
      const controls = mode === edit ? dimension("Rows", 1) : p.getByRole("slider");
      const control = await controls.boundingBox();
      assert.ok(control && control.y >= canvas.y + canvas.height);
      assert.ok(Math.abs(highlight.x - button.x) < 1);
      assert.ok(Math.abs(highlight.width - button.width) < 1);
      assert.equal(await previewTop(), top, "Preview shifted at " + width + "px");
      assert.equal(await cardHeight(), height, "Card resized at " + width + "px");
    }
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
  const actions = p.getByRole("group", { name: "Image actions" });
  await zoom.fill("3");
  await actions.getByRole("button", { name: /Reset crop/ }).click();
  assert.equal(await zoom.inputValue(), "1");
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
  const expand = p.getByRole("button", { name: "Full screen preview" });
  const dialog = p.getByRole("dialog", { name: "Full screen print preview" });
  for (const width of [375, 1280]) {
    await p.setViewportSize({ width, height: 800 });
    await expand.click();
    await dialog.waitFor();
    assert.equal(await dialog.getByRole("status").innerText(), "2 / 3");
    assert.ok(await dialog.evaluate((el) =>
      el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight,
    ));
    const fullSheet = dialog.locator("canvas");
    assert.equal(await fullSheet.getAttribute("width"), "2200");
    await dialog.getByRole("button", { name: "Next sheet" }).click();
    assert.equal(await dialog.getByRole("status").innerText(), "3 / 3");
    await p.keyboard.press("ArrowLeft");
    if (width === 375) await dialog.getByRole("button", { name: "Close preview" }).click();
    else await p.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });
    assert.equal(await sheets.getByRole("status").innerText(), "2 / 3");
  }
  await back.click();
  assert.equal(await sheets.getByRole("status").innerText(), "1 / 3");
  const wait = p.waitForEvent("download");
  await p.getByText("Download PDF").click();
  const download = await wait;
  assert.match(
    download.suggestedFilename(),
    /^PkmnSlicer-Print-Sheets_A4_\d{4}-\d{2}-\d{2}_\d{2}-\d{2}-\d{2}\.pdf$/,
  );
  await download.saveAs("/tmp/slicer-test.pdf");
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
  const replacement = p.waitForEvent("filechooser");
  await actions.getByRole("button", { name: /Replace selected/ }).click();
  await (await replacement).setFiles("public/pokeball.svg");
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
  assert.equal(await link.getAttribute("aria-pressed"), "true");
  await image1.click();
  await position.click();
  assert.equal(await zoom.inputValue(), "2");
  await edit.click();
  await dimension("Columns", 2).click();
  await dimension("Rows", 1).click();
  assert.equal(await link.getAttribute("aria-pressed"), "false");
  await image3.click();
  assert.equal(await dimension("Columns", 1).getAttribute("aria-pressed"), "true");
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
  const saved = p.locator('header [role="status"][aria-busy="false"]', {
    hasText: "Progress is stored on your device",
  });
  await image2.click();
  await position.click();
  await p.getByRole("button", { name: "Rotate" }).click();
  await zoom.fill("3");
  await alignment.uncheck();
  await p.locator("select").last().selectOption("US Letter");
  const rotated = await pixels();
  await saved.waitFor();
  await p.reload();
  await saved.waitFor();
  assert.equal(await image2.getAttribute("aria-pressed"), "true");
  assert.equal(await zoom.inputValue(), "3");
  assert.equal(await pixels(), rotated);
  assert.equal(await alignment.isChecked(), false);
  assert.equal(await p.locator("select").last().inputValue(), "US Letter");
  await image1.click();
  await alignment.check();
  await edit.click();
  assert.equal(await link.getAttribute("aria-pressed"), "true");
  assert.equal(await pixels(), original);
  await p.getByRole("button", { name: "Remove selected image" }).click();
  await saved.waitFor();
  await p.reload();
  await saved.waitFor();
  assert.equal(await image2.count(), 0);
  await p.getByRole("button", { name: "Remove selected image" }).waitFor();
  const stale = await context.newPage();
  stale.setDefaultTimeout(5000);
  await stale.goto(p.url());
  await stale.getByText("Progress is stored on your device").waitFor();
  const clear = p.locator("header").getByRole("button", { name: "Clear draft" });
  const confirmation = p.getByRole("dialog", { name: "Clear draft?" });
  const cancel = confirmation.getByRole("button", { name: "Cancel" });
  for (const width of [320, 1280]) {
    await p.setViewportSize({ width, height: 800 });
    await clear.click();
    await confirmation.waitFor();
    assert.ok(await confirmation.evaluate((el) => el.scrollWidth <= el.clientWidth));
    assert.ok(await cancel.evaluate((el) => document.activeElement === el));
    if (width === 320) await cancel.click();
    else {
      await confirmation.click({ position: { x: 10, y: 30 } });
      const bounds = await confirmation.boundingBox();
      assert.ok(bounds);
      await p.mouse.move(bounds.x + 5, bounds.y + 30);
      await p.mouse.down();
      await p.mouse.move(4, 4);
      await p.mouse.up();
      await cancel.click({ trial: true });
      await p.mouse.click(4, 4);
    }
    await confirmation.waitFor({ state: "hidden" });
    assert.ok(await clear.evaluate((el) => document.activeElement === el));
    await p.getByRole("button", { name: "Remove selected image" }).waitFor();
  }
  await clear.click();
  const timeOrigin = await p.evaluate(() => performance.timeOrigin);
  await confirmation.getByRole("button", { name: "Clear draft" }).click();
  await confirmation.waitFor({ state: "hidden" });
  assert.equal(await p.evaluate(() => performance.timeOrigin), timeOrigin);
  await p.locator("main:not([inert])").waitFor();
  assert.equal(await p.getByRole("button", { name: "Remove selected image" }).count(), 0);
  assert.equal(await size.inputValue(), "Full pocket");
  assert.ok(await p.getByRole("button", { name: "Clear draft" }).isDisabled());
  await stale.getByRole("checkbox", { name: /Align across/ }).uncheck();
  await stale.getByText(/Changes weren’t saved/).waitFor();
  await stale.close();
  await size.selectOption("Card");
  await saved.waitFor();
  assert.ok(await clear.isEnabled());
  await p.reload();
  await saved.waitFor();
  assert.equal(await size.inputValue(), "Card");
  await p.locator("main:not([inert])").waitFor();
  assert.equal(await p.getByRole("button", { name: "Remove selected image" }).count(), 0);

  await p.addInitScript(() => {
    Object.defineProperty(window, "indexedDB", { value: undefined });
  });
  await p.reload();
  await p.getByText(/Browser storage is unavailable/).waitFor();
  await p.locator("input[multiple]").setInputFiles("public/hm01.png");
  await p.getByText("hm01.png", { exact: true }).waitFor();
  await p.locator("input[multiple]").setInputFiles(Array(8).fill("public/hm01.png"));
  const strip = p.getByRole("group", { name: "Imported images" });
  await strip.getByRole("button", { name: /Edit image 9:/ }).waitFor();
  await p.getByRole("button", { name: /Edit image 8:/ }).click();
  await p.getByRole("button", { name: "Duplicate selected image" }).click();
  for (const width of [1280, 320]) {
    await p.setViewportSize({ width, height: 850 });
    await p.waitForFunction(() => {
      const row = document.querySelector('[aria-label="Imported images"]')!;
      const item = row.querySelector('[aria-pressed="true"]')!.getBoundingClientRect();
      const bounds = row.getBoundingClientRect();
      return item.left >= bounds.left && item.right <= bounds.right;
    });
    assert.ok(await strip.evaluate((row) =>
      row.scrollWidth > row.clientWidth &&
      row.scrollHeight === row.clientHeight &&
      new Set(Array.from(row.children, (item) => item.getBoundingClientRect().top)).size === 1,
    ));
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), width);
  }
  // Hold decoding open so the loading state is visible for a full layout pass.
  const stripTop = () => strip.evaluate((el) => el.getBoundingClientRect().top + scrollY);
  const beforeImport = await stripTop();
  await p.evaluate(() => {
    const decode = HTMLImageElement.prototype.decode;
    HTMLImageElement.prototype.decode = async function () {
      HTMLImageElement.prototype.decode = decode;
      await new Promise<void>((resolve) =>
        window.addEventListener("resume-decode", () => resolve(), { once: true }),
      );
      return decode.call(this);
    };
  });
  await p.locator("input[multiple]").setInputFiles("public/hm01.png");
  await p.getByText("Loading images…").waitFor();
  assert.equal(await stripTop(), beforeImport);
  await p.evaluate(() => window.dispatchEvent(new Event("resume-decode")));
  await strip.getByRole("button", { name: /Edit image 11:/ }).waitFor();
  assert.equal(await stripTop(), beforeImport);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
