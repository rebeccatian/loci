import { randomUUID } from "node:crypto";
import { expect, test as base, type Page } from "@playwright/test";

export { expect };

export const editorPin = "6237";
export const viewerPin = "4391";

export function button(page: Page, name: string | RegExp) {
  return page.getByRole("button", { name, exact: true });
}

export async function enterPin(page: Page, pin: string, label = "Editor PIN") {
  const first = page.getByRole("textbox", { name: label });
  await first.click();
  await first.pressSequentially(pin);
}

export async function ready(page: Page) {
  await expect(button(page, "Share")).toBeVisible({ timeout: 15000 });
  await expect(page.getByText("Loading Loci…")).toBeHidden();
}

export async function login(page: Page, name: string) {
  await page.goto("/");
  await button(page, "Already have a scrapbook?").click();
  await page.getByLabel("Enter your scrapbook name").fill(name);
}

export const test = base.extend<{ scrapbook: string }>({
  scrapbook: async ({ page, context }, provide) => {
    await context.route("https://maps.googleapis.com/maps/api/js?*", (route) =>
      route.fulfill({
        path: "tests/e2e/maps.js",
        contentType: "application/javascript",
      }),
    );
    const name = "Road-Trip-" + randomUUID();
    const slug = name.toLowerCase();
    await page.goto("/");
    await page.getByLabel("Create a name for your scrapbook").fill(name);
    await enterPin(page, editorPin);
    await button(page, "Create scrapbook").click();
    await expect(page).toHaveURL("/" + slug + "/edit", { timeout: 15000 });
    await ready(page);
    await provide(slug);
  },
});
