import type { Page } from "@playwright/test";
import { button, expect, ready, test } from "./fixtures";

const place = "Millennium Park";
const entry = "Saturday in Chicago";
const description = (page: Page) =>
  page.getByRole("dialog").getByLabel(/Short description/);
const timeline = (page: Page) => page.getByRole("list", { name: "Entries" });

async function draft(page: Page) {
  await button(page, "Create your first entry").click();
  const location = page.getByRole("combobox");
  await expect(button(page, "Save")).toBeDisabled();
  await location.fill(place);
  await page.getByRole("option", { name: place }).click();
  await description(page).fill(entry);
  await expect(button(page, "Save")).toBeEnabled();
}

async function saveEntry(page: Page) {
  await button(page, "Save").click();
  await expect(timeline(page)).toContainText(entry);
}

async function edit(page: Page, text: string) {
  await timeline(page).getByText(entry).click();
  await button(page, "Edit Memory").click();
  await description(page).fill(text);
}

test("photos survive a reload, support keyboard browsing and can be removed independently", async ({
  page,
  scrapbook,
}) => {
  await draft(page);
  const files = page.locator('input[type="file"]');
  await files.setInputFiles(["public/bow.png", "public/star.png"]);
  await expect(page.getByText("Photos (2/6)")).toBeVisible();
  await files.setInputFiles("public/bow.png");
  await expect(page.getByText(/already selected/)).toBeVisible();
  await button(page, "Remove bow.png").click();
  await expect(button(page, "Remove star.png")).toBeVisible();
  await files.setInputFiles("public/bow.png");
  await saveEntry(page);
  await page.reload();
  await ready(page);
  await button(page, place).click();
  await button(page, "View photo 1 of 2").click();
  await expect
    .poll(() =>
      page
        .getByRole("img", { name: "star.png" })
        .evaluate((image) => (image as HTMLImageElement).naturalWidth),
    )
    .toBeGreaterThan(0);
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("img", { name: "bow.png" })).toBeVisible();
  await page.keyboard.press("Escape");
  await button(page, "Edit Memory").click();
  await button(page, "Remove bow.png").click();
  await description(page).fill("Chicago revised");
  await button(page, "Save edits").click();
  await expect(button(page, "View photo 1 of 1")).toBeVisible();
  await page.goto("/" + scrapbook);
  await ready(page);
  await timeline(page).getByText("Chicago revised").click();
  await expect(button(page, "Edit Memory")).toHaveCount(0);
  await expect(button(page, "Delete")).toHaveCount(0);
  await button(page, "View photo 1 of 1").click();
  await expect(page.getByRole("img", { name: "star.png" })).toBeVisible();
});

test("conflicting edits keep the stale draft and preserve the saved version", async ({
  page,
  context,
  scrapbook,
}) => {
  await draft(page);
  await saveEntry(page);
  const other = await context.newPage();
  await other.goto("/" + scrapbook + "/edit");
  await ready(other);
  await edit(page, "First edit");
  await edit(other, "Other draft");
  await button(page, "Save edits").click();
  await expect(page.getByRole("dialog")).toContainText("First edit");
  await button(other, "Save edits").click();
  await expect(other.getByText(/changed elsewhere/)).toBeVisible();
  await expect(description(other)).toHaveValue("Other draft");
  await button(other, "Cancel").click();
  await expect(other.getByRole("dialog")).toContainText("First edit");
  await other.reload();
  await expect(timeline(other)).toContainText("First edit");
});

test("an in-flight save blocks dismissal and resets the next draft", async ({
  page,
  scrapbook,
}) => {
  await draft(page);
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(
    "**/api/scrapbooks/" + scrapbook + "/memories",
    async (route) => {
      if (route.request().method() === "POST") await gate;
      await route.continue();
    },
  );
  await button(page, "Save").click();
  try {
    await expect(button(page, "Saving")).toBeDisabled();
    await button(page, "Close").click();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toBeVisible();
    await expect(button(page, "Cancel")).toBeDisabled();
    await description(page).focus();
    await expect(description(page)).not.toBeFocused();
  } finally {
    release();
  }
  await expect(timeline(page)).toContainText(entry);
  await button(page, "Add memory").click();
  await expect(description(page)).toHaveValue("");
  await expect(page.getByRole("combobox")).toHaveValue("");
  await expect(button(page, "Save")).toBeDisabled();
});

test("mobile map and entries switch views and deletion requires confirmation", async ({
  page,
  scrapbook,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(button(page, "Map")).toHaveAttribute("aria-pressed", "true");
  await draft(page);
  await button(page, "Save").click();
  await button(page, "Entries").click();
  await expect(timeline(page)).toContainText(entry);
  await timeline(page).getByText(entry).click();
  await button(page, "Delete").click();
  await page
    .getByRole("alertdialog")
    .getByRole("button", { name: "Cancel" })
    .click();
  await expect(page.getByRole("dialog")).toContainText(entry);
  await button(page, "Delete").click();
  await button(page, "Delete memory").click();
  await expect(page.getByText("Nothing saved yet!")).toBeVisible();
  await button(page, "Map").click();
  await expect(button(page, "Create your first entry")).toBeVisible();
  await page.goto("/" + scrapbook);
  await ready(page);
  await expect(page.getByText(/read-only mode/)).toBeVisible();
});

test("text edits keep the pin and a place change replaces it", async ({
  page,
  scrapbook,
}) => {
  await draft(page);
  await saveEntry(page);
  const original = await button(page, place).evaluateHandle((node) => node);
  await edit(page, "New description");
  await button(page, "Save edits").click();
  await expect(page.getByRole("dialog")).toContainText("New description");
  await button(page, "Close").click();
  expect(await original.evaluate((node) => node.isConnected)).toBe(true);

  await button(page, place).click();
  await button(page, "Edit Memory").click();
  const nextPlace = "Grant Park";
  await page.getByRole("combobox").fill(nextPlace);
  await page.getByRole("option", { name: nextPlace }).click();
  await button(page, "Save edits").click();
  await expect(page.getByRole("dialog", { name: nextPlace })).toBeVisible();
  await button(page, "Close").click();
  await expect(button(page, place)).toHaveCount(0);
  await expect(button(page, nextPlace)).toHaveCount(1);
  await page.goto("/" + scrapbook);
  await ready(page);
  await button(page, nextPlace).click();
  await expect(page.getByRole("dialog", { name: nextPlace })).toBeVisible();
  await expect(page.getByRole("dialog")).toContainText("New description");
});

const pins = (page: Page) => page.getByLabel("Memory map").getByRole("button");
const coordinateRequests = (page: Page) =>
  page.evaluate(() => Reflect.get(window, "coordinateRequests"));

test("a new viewer reuses cached pin coordinates", async ({
  page,
  scrapbook,
}) => {
  await draft(page);
  await saveEntry(page);
  await page.context().clearCookies();
  await page.goto("/" + scrapbook);
  await ready(page);
  await expect(pins(page)).toHaveCount(1);
  expect(await coordinateRequests(page)).toBe(0);
});

test("an editor backfills an older place once for all matching entries", async ({
  page,
  scrapbook,
}) => {
  const url = "/api/scrapbooks/" + scrapbook + "/memories";
  const token = await (await page.request.get("/api/csrf")).json();
  for (const date of ["2026-12-01", "2026-12-02"]) {
    const result = await page.request.post(url, {
      headers: { "X-CSRFToken": token.csrfToken },
      data: { place_id: place, memory_date: date },
    });
    expect(result.status()).toBe(201);
  }
  const stored = page.waitForResponse(
    (response) =>
      response.url().endsWith("/coordinates") &&
      response.request().method() === "PUT",
  );
  await page.reload();
  await ready(page);
  await expect(pins(page)).toHaveCount(2);
  expect((await stored).status()).toBe(204);
  expect(await coordinateRequests(page)).toBe(1);
  await page.reload();
  await ready(page);
  await expect(pins(page)).toHaveCount(2);
  expect(await coordinateRequests(page)).toBe(0);
});
