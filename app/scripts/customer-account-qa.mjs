import { requireIsolatedApi } from './qa-environment.mjs';
const qaApi = await requireIsolatedApi(true);
import { chromium } from "playwright";
import AxeBuilder from "@axe-core/playwright";
import { createRequire } from "node:module";
import { randomUUID, randomBytes } from "node:crypto";
import { fileURLToPath } from "node:url";
import { mkdir } from "node:fs/promises";
import assert from "node:assert/strict";
const require = createRequire(import.meta.url),
  m = require("../../backend/node_modules/mongoose");
if (!process.env.MONGODB_URI?.includes("127.0.0.1"))
  throw Error("Customer QA requires isolated local MongoDB");
const email = "account-" + randomUUID() + "@example.invalid",
  password = randomBytes(18).toString("hex"),
  out = fileURLToPath(
    new URL("../../docs/implementation/admin-qa/", import.meta.url),
  );
const browser = await chromium.launch({ channel: "chrome" }),
  context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
  }),
  page = await context.newPage(),
  errors = [];
if (qaApi !== 'http://localhost:4000/api/v1') await context.route('http://localhost:4000/api/v1/**', async route => {
  const response = await route.fetch({url: route.request().url().replace('http://localhost:4000/api/v1', qaApi)});
  await route.fulfill({response});
});
page.setDefaultNavigationTimeout(120000);
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (message) => {
  if (message.type() === "error") errors.push(message.text());
});
let uid;
await mkdir(out, { recursive: true });
try {
  await m.connect(process.env.MONGODB_URI, { dbName: "shenario" });
  await page.goto("http://localhost:3000/#/account", {
    waitUntil: "networkidle",
  });
  await page.screenshot({
    path: out + "account-sign-in-desktop.png",
    fullPage: true,
  });
  await page
    .getByRole("button", { name: "Create account", exact: true })
    .first()
    .click();
  await page.getByLabel("Full name", { exact: true }).fill("QA customer");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page
    .locator("form")
    .getByRole("button", { name: "Create account", exact: true })
    .click();
  await page
    .getByRole("heading", { name: "Your orders", exact: true })
    .waitFor();
  uid = String((await m.connection.collection("users").findOne({ email }))._id);
  await page.screenshot({
    path: out + "account-overview-desktop.png",
    fullPage: true,
  });
  await page
    .getByRole("button", { name: "Profile & addresses", exact: true })
    .click();
  await page
    .getByLabel("Your name", { exact: true })
    .fill("QA customer updated");
  await page.getByLabel("Address label", { exact: true }).fill("Test home");
  await page
    .getByLabel("Street address", { exact: true })
    .fill("Synthetic test address");
  await page.getByLabel("City", { exact: true }).fill("London");
  await page.getByLabel("Postcode", { exact: true }).fill("TEST");
  await page.getByLabel("Country", { exact: true }).fill("UK");
  await page.getByRole("button", { name: "Save details", exact: true }).click();
  await page
    .getByText("Your details have been saved.", { exact: true })
    .waitFor();
  assert.equal(
    (await m.connection.collection("users").findOne({ email })).addresses
      .length,
    1,
  );
  await page.screenshot({
    path: out + "account-addresses-desktop.png",
    fullPage: true,
  });
  await page
    .getByRole("button", { name: "Remove address", exact: true })
    .click();
  await page.getByText("Address removed.", { exact: true }).waitFor();
  assert.equal(
    (await m.connection.collection("users").findOne({ email })).addresses
      .length,
    0,
  );
  for (const width of [1440, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await page.getByRole("button", { name: "Overview", exact: true }).click();
    await page.waitForTimeout(250);
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      ),
      false,
    );
    if (width === 390)
      await page.screenshot({
        path: out + "account-overview-mobile.png",
        fullPage: true,
      });
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  const a11y = await new AxeBuilder({ page })
    .include(".account-experience")
    .analyze();
  assert.deepEqual(
    a11y.violations
      .filter((v) => ["serious", "critical"].includes(v.impact))
      .map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.target) })),
    [],
  );
  await page
    .getByRole("link", { name: "Share your ritual", exact: false })
    .click();
  await page.getByLabel("Contribution type").selectOption("reviews");
  await page
    .getByLabel("Your experience and routine context")
    .fill(
      "Synthetic QA submission, private and not evidence of product results.",
    );
  await page.locator("input[name=consent]").check();
  await page
    .getByRole("button", { name: "Submit for review", exact: true })
    .click();
  await page
    .getByRole("status")
    .filter({ hasText: "stored privately" })
    .waitFor();
  await page.screenshot({
    path: out + "account-share-mobile.png",
    fullPage: true,
  });
  await page.goto("http://localhost:3000/#/reset-password", {
    waitUntil: "networkidle",
  });
  await page
    .getByText("Please use your personal link.", { exact: false })
    .waitFor();
  await page.goto("http://localhost:3000/#/account", {
    waitUntil: "networkidle",
  });
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await page
    .getByRole("heading", { name: "Welcome back.", exact: true })
    .waitFor();
  assert.equal(
    await page.evaluate(() => sessionStorage.getItem("shenerio-session")),
    null,
  );
  await page.screenshot({
    path: out + "account-sign-in-mobile.png",
    fullPage: true,
  });
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page
    .locator("form")
    .getByRole("button", { name: "Sign in", exact: true })
    .click();
  await page
    .getByRole("heading", { name: "Your orders", exact: true })
    .waitFor();
  await page.reload({ waitUntil: "networkidle" });
  await page
    .getByRole("heading", { name: "Your orders", exact: true })
    .waitFor();
  assert.deepEqual(errors, []);
  console.log(
    "PASS customer registration, login, profile/address persistence/removal, private contribution, sign-out/revocation UI, refresh, 1440/768/390/320 layouts, reduced motion, no serious/critical account axe findings and no console/runtime errors",
  );
} finally {
  if (!uid) {
    const u = await m.connection.collection("users").findOne({ email });
    if (u) uid = String(u._id);
  }
  if (uid) {
    await m.connection.collection("reviews").deleteMany({ submittedBy: uid });
    await m.connection.collection("sessions").deleteMany({ userId: uid });
    await m.connection
      .collection("users")
      .deleteOne({ _id: new m.Types.ObjectId(uid) });
  }
  await m.disconnect();
  await browser.close();
}
