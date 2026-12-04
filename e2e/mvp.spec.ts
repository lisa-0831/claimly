import { expect, test, type Page } from "@playwright/test";

function iso(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

async function noHorizontalOverflow(page: Page) {
  const extra = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(extra).toBeLessThanOrEqual(1);
}

async function chooseDemo(page: Page, id: string) {
  await page.goto("./");
  await page.getByLabel("START FROM").selectOption(id);
  await expect(page.getByRole("note")).toContainText("Fictional demo");
}

function continueFromDetails(page: Page) {
  return page.locator("button:visible", { hasText: "Check my eligibility" });
}

test.describe("desktop compensation check", () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test("blocks an empty check and a future flight", async ({ page }) => {
    await page.goto("./");
    await expect(page.getByLabel("OPERATING AIRLINE")).toBeVisible();
    await continueFromDetails(page).click();
    await expect(page.getByRole("alert")).toBeVisible();
    await expect(page.getByTestId("eligibility-status")).toHaveCount(0);
    await noHorizontalOverflow(page);

    await chooseDemo(page, "cdg-jfk-waiting");
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    await page.getByLabel("DATE").fill(iso(tomorrow));
    await continueFromDetails(page).click();
    await expect(page.getByRole("alert").getByText(/still in the future/i)).toBeVisible();
  });

  test("calculates different results and keeps claim status", async ({ page }) => {
    await chooseDemo(page, "cdg-jfk-waiting");
    await continueFromDetails(page).click();
    await expect(page.getByTestId("eligibility-status")).toContainText("POTENTIALLY ELIGIBLE");
    await expect(page.getByTestId("compensation")).toHaveText("Up to €600");
    await page.locator("button:visible", { hasText: "Continue" }).click();
    await expect(page.getByRole("button", { name: "Submitted, still waiting" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    await page.getByRole("button", { name: "Flight Details" }).click();
    await page.getByTestId("arrival-delay").fill("3h 30m");
    await continueFromDetails(page).click();
    await expect(page.getByTestId("compensation")).toHaveText("Up to €300");
    await page.getByRole("button", { name: "Flight Details" }).click();
    await page.getByTestId("arrival-delay").fill("90m");
    await continueFromDetails(page).click();
    await expect(page.getByTestId("eligibility-status")).toContainText("UNLIKELY");
    await expect(page.getByTestId("compensation")).toHaveText("No fixed amount");
    await expect(page.getByTestId("compensation")).not.toContainText("€600");

    await page.getByRole("button", { name: "Flight Details" }).click();
    await page.getByTestId("arrival-delay").fill("4h 35m");
    await continueFromDetails(page).click();
    await expect(page.getByTestId("compensation")).toHaveText("Up to €600");
    await page.locator("button:visible", { hasText: "Continue" }).click();
    await page.getByRole("button", { name: "Rejected" }).click();
    await page.getByLabel("REJECTION REASON").selectOption("extraordinary_circumstances");
    await page.locator("button:visible", { hasText: "See my next steps" }).click();
    await expect(page.getByText(/reconsider/i).first()).toBeVisible();
    await page.getByRole("button", { name: "Claim Status" }).click();
    await expect(page.getByRole("button", { name: "Rejected" })).toHaveAttribute("aria-pressed", "true");
    await noHorizontalOverflow(page);
  });

  test("uses the delay helper, gates DGAC, and resets", async ({ page }) => {
    await chooseDemo(page, "ory-lis-short");
    await expect(page.getByRole("button", { name: "Next Steps" })).toBeDisabled();
    await page.locator("#desk-scheduled").fill("2026-11-02T16:30");
    await page.locator("#desk-actual").fill("2026-11-02T18:00");
    await page.getByRole("button", { name: "Calculate from arrival times" }).click();
    await expect(page.getByText("Ready to apply: 1h 30m")).toBeVisible();
    await page.getByTestId("desk-apply-delay").click();
    await expect(page.getByTestId("arrival-delay")).toHaveValue("1h 30m");

    await page.locator("#desk-typed").fill("4.30");
    await page.getByTestId("desk-check-duration").click();
    await expect(page.getByText(/ambiguous/i)).toBeVisible();
    await expect(page.getByTestId("arrival-delay")).toHaveValue("1h 30m");

    await continueFromDetails(page).click();
    await page.locator("button:visible", { hasText: "Continue" }).click();
    await page.locator("button:visible", { hasText: "See my next steps" }).click();
    await expect(page.getByText(/Select the current status/i)).toBeVisible();
    await page.getByRole("button", { name: "Not yet" }).click();
    await page.locator("button:visible", { hasText: "See my next steps" }).click();
    await expect(page.locator("#official-route a[href*='signalement']")).toHaveCount(0);
    await expect(page.getByText(/do not support fixed compensation|Fixed compensation is not supported|unlikely/i).first()).toBeVisible();

    await chooseDemo(page, "cdg-jfk-dgac-ready");
    await continueFromDetails(page).click();
    await page.locator("button:visible", { hasText: "Continue" }).click();
    await page.locator("button:visible", { hasText: "See my next steps" }).click();
    const today = iso(new Date());
    if (today >= "2026-03-15") {
      await expect(page.locator("#official-route a[href*='signalement']")).toBeVisible();
    }
    await page.getByRole("button", { name: "Claim Status" }).click();
    await page.getByLabel("WHEN DID YOU SUBMIT?").fill(today);
    await page.locator("button:visible", { hasText: "See my next steps" }).click();
    await expect(page.locator("#official-route a[href*='signalement']")).toHaveCount(0);
    await expect(page.getByText(/not recommended before/i).first()).toBeVisible();

    await page.getByRole("button", { name: "Optional professional help" }).click();
    await expect(page.getByText(/does not refer you/i)).toBeVisible();
    await expect(page.getByText(/pay only if you win/i)).toHaveCount(0);
    await expect(page.getByText(/partner lawyer/i)).toHaveCount(0);

    await page.locator(".topbar").getByRole("button", { name: "Start new check" }).click();
    await expect(page.getByLabel("FLIGHT NUMBER")).toHaveValue("");
    await expect(page.getByRole("note")).toHaveCount(0);
  });

  test("builds an editable letter from the current flight", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await chooseDemo(page, "cdg-jfk-waiting");
    await continueFromDetails(page).click();
    await page.locator("button:visible", { hasText: "Continue" }).click();
    await page.locator("button:visible", { hasText: "See my next steps" }).click();
    const booking = page.getByRole("checkbox", { name: /Booking confirmation/i });
    await expect(booking).toBeChecked();
    await booking.uncheck();
    await page.getByRole("button", { name: "Eligibility" }).click();
    await page.getByRole("button", { name: "Next Steps" }).click();
    await expect(booking).not.toBeChecked();

    await page.locator("#official-route").getByRole("button", { name: "Generate letter" }).click();
    const draft = page.getByTestId("letter-draft");
    await expect(draft).toContainText("NW 452");
    await expect(draft).toContainText("4h 35m");
    await expect(draft).toContainText("[YOUR FULL NAME]");
    await expect(draft).not.toContainText("4h 30m");
    await expect(draft).not.toContainText("Please reply in writing");
    await expect(draft).not.toContainText("This draft has not been sent");
    await expect(
      page.getByText(
        "This is a draft. Claimly has not sent this letter. Please review it before sending it to your airline.",
      ),
    ).toBeVisible();
    await draft.fill("Edited draft for NW 452");
    await page.getByRole("button", { name: "Copy text" }).click();
    await expect(page.getByRole("button", { name: "Copied" })).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("Edited draft for NW 452");

    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("button", { name: "Download letter" }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe("NW452-follow-up.txt");
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await noHorizontalOverflow(page);
  });
});

test.describe("mobile compensation check", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("keeps the airline field and avoids horizontal overflow", async ({ page }) => {
    await chooseDemo(page, "cdg-jfk-waiting");
    await expect(page.getByLabel("OPERATING AIRLINE")).toBeVisible();
    await noHorizontalOverflow(page);
    await page.locator("button:visible", { hasText: "Check eligibility" }).click();
    await expect(page.getByTestId("compensation")).toHaveText("Up to €600");
    await noHorizontalOverflow(page);
    await page.locator("button:visible", { hasText: "Continue" }).click();
    await noHorizontalOverflow(page);
    await page.locator("button:visible", { hasText: "See my next steps" }).click();
    await expect(page.locator("#official-route")).toBeVisible();
    await page.getByRole("button", { name: "Optional professional help" }).click();
    await noHorizontalOverflow(page);
    await page.getByRole("button", { name: "Start new check" }).click();
    await expect(page.getByLabel("FLIGHT NUMBER")).toHaveValue("");
  });
});

test("production bundle stays under /claimly/", async ({ page }) => {
  test.skip(process.env.E2E_PAGES !== "1", "Runs against the GitHub Pages preview.");
  const rootRequests: string[] = [];
  page.on("response", (response) => {
    const url = new URL(response.url());
    if (url.pathname === "/favicon.png" || url.pathname.startsWith("/assets/")) {
      rootRequests.push(url.pathname);
    }
  });
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));

  await page.goto("./");
  const script = await page.locator("script[type='module']").getAttribute("src");
  const icon = await page.locator("link[rel='icon']").getAttribute("href");
  expect(script).toMatch(/^\/claimly\/assets\/.+\.js$/);
  expect(icon).toBe("/claimly/favicon.png");
  await expect(page.getByLabel("OPERATING AIRLINE")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("OPERATING AIRLINE")).toBeVisible();
  await page.goto("not-a-route");
  await expect(page.getByLabel("OPERATING AIRLINE")).toBeVisible();
  expect(rootRequests).toEqual([]);
  expect(pageErrors).toEqual([]);
});
