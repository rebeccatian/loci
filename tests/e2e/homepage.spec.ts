import { expect, test } from "@playwright/test";

for (const name of ["", "road trip", "road_trip", "Road.trip"]) {
  const description = name ? `the name "${name}"` : "an empty name";

  test(`creating a scrapbook rejects ${description}`, async ({ page }) => {
    await page.goto("/");
    const nameField = page.getByLabel("Create a name for your scrapbook");
    await nameField.fill(name);
    await page.getByRole("button", { name: "Create scrapbook" }).click();

    await expect(nameField).toBeFocused();
    await expect(nameField).toHaveAttribute("aria-invalid", "true");
  });
}

for (const pin of ["", "123"]) {
  const description = pin ? "an incomplete PIN" : "an empty PIN";

  test(`creating a scrapbook rejects ${description}`, async ({ page }) => {
    await page.goto("/");
    await page.getByLabel("Create a name for your scrapbook").fill("road-trip");
    if (pin) {
      await page
        .getByRole("textbox", { name: "Editor PIN" })
        .pressSequentially(pin);
    }
    await page.getByRole("button", { name: "Create scrapbook" }).click();

    await expect(page.getByText("Please enter four digits!")).toBeVisible();
  });
}

test("editing an existing scrapbook requires a PIN", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Already have a scrapbook?" }).click();
  await page.getByLabel("Enter your scrapbook name").fill("road-trip");
  await page.getByRole("switch", { name: "Edit mode" }).click();
  await page.getByRole("button", { name: "Edit scrapbook" }).click();

  await expect(page.getByText("Please enter four digits!")).toBeVisible();
});

test("turning on edit mode asks for the editor PIN", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Already have a scrapbook?" }).click();
  await page.getByRole("switch", { name: "Edit mode" }).click();

  await expect(page.getByRole("textbox", { name: "Editor PIN" })).toBeVisible();
});

test("a missing scrapbook link pre-fills the name for creation", async ({
  page,
}) => {
  await page.goto("/?missing=road-trip");

  await expect(page.getByLabel("Create a name for your scrapbook")).toHaveValue(
    "road-trip",
  );
});

test("scrapbook names are limited to 100 characters in both modes", async ({
  page,
}) => {
  const name = "a".repeat(100);
  await page.goto("/?missing=" + name + "b");
  const field = page.getByRole("textbox", {
    name: /scrapbook name|name for your scrapbook/,
  });
  await page.getByRole("button", { name: "Create scrapbook" }).click();
  await expect(field).toBeFocused();
  await expect(field).toHaveAttribute("aria-invalid", "true");
  await field.fill(name);
  await expect(field).toHaveAttribute("aria-invalid", "false");
  await field.press("End");
  await field.press("b");
  await expect(field).toHaveValue(name);
  await page.getByRole("button", { name: "Already have a scrapbook?" }).click();
  await field.fill(name + "b");
  await expect(field).toHaveValue(name);
});
