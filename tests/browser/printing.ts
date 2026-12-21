import assert from "node:assert/strict";
import { PDFDocument } from "pdf-lib";
import { readFile } from "node:fs/promises";
import type { Page } from "playwright";
import { scenario, importImages, dimension, paper } from "./app.ts";

async function downloadPdf(page: Page) {
  const result = page.waitForEvent("download");
  await page.getByText("Download PDF").click();
  const file = await result;
  const pdf = await PDFDocument.load(await readFile(await file.path()));
  return { pdf, name: file.suggestedFilename() };
}

scenario(
  "mixed grids share sheets and the exported PDF matches the preview",
  async (page) => {
    await importImages(page, 2);
    await dimension(page, "Rows", 1);
    await dimension(page, "Columns", 2);
    await page.getByRole("button", { name: "Link pockets 1 and 2" }).click();
    await page.getByText("Preview print sheets").click();
    const nav = page.getByRole("group", { name: "Print sheet navigation" });
    await nav.getByRole("button", { name: "Next sheet" }).click();
    await page.getByRole("button", { name: "Full screen preview" }).click();
    const dialog = page.getByRole("dialog");
    assert.equal(await dialog.getByRole("status").innerText(), "2 / 2");
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });
    assert.equal(await nav.getByRole("status").innerText(), "1 / 2");
    const { pdf } = await downloadPdf(page);
    assert.equal(pdf.getPageCount(), 2);
    for (const sheet of pdf.getPages()) {
      assert.equal(Math.round((sheet.getWidth() * 25.4) / 72), 297);
      assert.equal(Math.round((sheet.getHeight() * 25.4) / 72), 210);
    }
  },
);

scenario(
  "changing paper updates the downloaded filename and physical page size",
  async (page) => {
    await importImages(page);
    await paper(page).selectOption("US Legal");
    const { pdf, name } = await downloadPdf(page);
    assert.match(
      name,
      /^PkmnSlicer-Print-Sheets_US-Legal_\d{4}-\d{2}-\d{2}_\d{2}-\d{2}-\d{2}\.pdf$/,
    );
    const sheet = pdf.getPage(0);
    assert.deepEqual(
      [sheet.getWidth(), sheet.getHeight()].sort((a, b) => a - b),
      [8.5 * 72, 14 * 72],
    );
  },
);
