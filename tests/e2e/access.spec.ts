import {
  button,
  editorPin,
  enterPin,
  expect,
  login,
  ready,
  test,
  viewerPin,
} from "./fixtures";

test("a public scrapbook opens on Enter with no edit controls", async ({
  page,
  scrapbook,
}) => {
  await page.context().clearCookies();
  await login(page, scrapbook.toUpperCase());
  await page.getByLabel("Enter your scrapbook name").press("Enter");
  await expect(page).toHaveURL("/" + scrapbook);
  await ready(page);
  await expect(page.getByText(/read-only mode/)).toBeVisible();
  await expect(
    page.getByRole("switch", { name: "Private scrapbook" }),
  ).toHaveCount(0);
  await button(page, "Share").click();
  await expect(page.getByLabel("View link", { exact: true })).toHaveValue(
    page.url(),
  );
  await expect(page.getByLabel("Edit link", { exact: true })).toHaveCount(0);
});

test("saved edit access works on direct links but never skips form PIN verification", async ({
  page,
  scrapbook,
}) => {
  const editURL = page.url();
  await login(page, scrapbook.toUpperCase());
  const mode = page.getByRole("switch", { name: "Edit mode" });
  await mode.click();
  await enterPin(page, "0000");
  await button(page, "Edit scrapbook").click();
  await expect(page.getByText(/Incorrect PIN/)).toBeVisible();
  await expect(page).toHaveURL("/");
  await mode.click();
  await expect(page.getByText(/Incorrect PIN/)).toBeHidden();
  await mode.click();
  await expect(page.getByRole("textbox", { name: "Editor PIN" })).toHaveValue(
    "",
  );
  await enterPin(page, editorPin);
  await button(page, "Edit scrapbook").click();
  await expect(page).toHaveURL(editURL);
  await ready(page);
  await page.reload();
  await ready(page);
  await expect(button(page, "Create your first entry")).toBeVisible();
});

test("privacy changes dismiss stale prompts and forgetting access locks every editor tab", async ({
  page,
  context,
  scrapbook,
}) => {
  const other = await context.newPage();
  await other.goto(page.url());
  await ready(other);
  for (const tab of [page, other]) {
    await tab.getByRole("switch", { name: "Private scrapbook" }).click();
    await expect(
      tab.getByRole("dialog", { name: "Make private" }),
    ).toBeVisible();
  }
  await enterPin(page, viewerPin, "Private scrapbook PIN");
  await button(page, "Make private").click();
  for (const tab of [page, other]) {
    await expect(tab.getByRole("dialog")).toHaveCount(0);
    await expect(
      tab.getByRole("switch", { name: "Private scrapbook" }),
    ).toBeChecked();
  }
  await button(page, "Share").click();
  await button(page, "Clear Edit Access").click();
  await button(page, "Forget access").click();
  await expect(page).toHaveURL("/");
  await expect(
    other.getByRole("textbox", { name: "Editor PIN" }),
  ).toBeVisible();
  await expect(button(other, "Share")).toHaveCount(0);
  await login(page, scrapbook);
  await button(page, "View scrapbook").click();
  await page
    .getByLabel("Enter your scrapbook name")
    .fill(scrapbook.toUpperCase());
  await enterPin(page, "0000", "Private scrapbook PIN");
  await button(page, "View scrapbook").click();
  await expect(page.getByText(/Incorrect PIN/)).toBeVisible();
  await page.reload();
  await enterPin(page, viewerPin, "Private scrapbook PIN");
  await button(page, "View scrapbook").click();
  await ready(page);
  await expect(page.getByText(/read-only mode/)).toBeVisible();
  await page.goto("/" + scrapbook + "/edit");
  await expect(page.getByRole("textbox", { name: "Editor PIN" })).toBeVisible();
});

test("copy uses the intended link and reopening resets feedback", async ({
  page,
  context,
  scrapbook,
  baseURL,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await button(page, "Share").click();
  for (const [label, url] of [
    ["View", baseURL + "/" + scrapbook],
    ["Edit", page.url()],
  ]) {
    await button(page, "Copy " + label.toLowerCase() + " link").click();
    await expect(page.getByText(label + " link copied.")).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(url);
  }
  await button(page, "Close").click();
  await button(page, "Share").click();
  await expect(page.getByText(/link copied/)).toHaveCount(0);
});

test("without clipboard support the correct URL is selected for manual copying", async ({
  page,
  scrapbook,
  baseURL,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "clipboard", { value: undefined }),
  );
  await page.reload();
  await ready(page);
  await button(page, "Share").click();
  await button(page, "Copy edit link").click();
  const edit = page.getByLabel("Edit link", { exact: true });
  await expect(edit).toBeFocused();
  await expect(edit).toHaveValue(baseURL + "/" + scrapbook + "/edit");
  await expect(edit).toHaveJSProperty("selectionStart", 0);
  await expect(edit).toHaveJSProperty("selectionEnd", page.url().length);
  await expect(page.getByText(/Edit link selected/)).toBeVisible();
});

test("a missing scrapbook redirects to creation and clears the warning URL", async ({
  page,
}) => {
  await login(page, "missing-scrapbook");
  await button(page, "View scrapbook").click();
  await expect(page.getByLabel("Create a name for your scrapbook")).toHaveValue(
    "missing-scrapbook",
  );
  await expect(
    page.getByRole("heading", { name: /doesn't exist/ }),
  ).toBeVisible();
  await expect(page).toHaveURL("/");
});
