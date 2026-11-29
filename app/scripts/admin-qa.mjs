import { requireIsolatedApi } from './qa-environment.mjs';
await requireIsolatedApi();
import AxeBuilder from "@axe-core/playwright";
import { chromium } from "playwright";
import { createRequire } from "node:module";
import { randomUUID, randomBytes } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
const require = createRequire(import.meta.url),
  m = require("../../backend/node_modules/mongoose");
require("../../backend/node_modules/dotenv").config({
  path: fileURLToPath(new URL("../../backend/.env", import.meta.url)),
});
const email = "qa-" + randomUUID() + "@example.invalid",
  password = randomBytes(20).toString("hex"),
  out = fileURLToPath(
    new URL("../../docs/implementation/admin-qa/", import.meta.url),
  );
const b = await chromium.launch({ channel: "chrome" }),
  context = await b.newContext({ viewport: { width: 1440, height: 1000 } }),
  p = await context.newPage(),
  errors = [];
p.setDefaultNavigationTimeout(120000);
p.on("pageerror", (e) => errors.push(e.message));
p.on("console", (message) => {
  if (message.type() === "error") errors.push(message.text());
});
let uid;
try {
  await m.connect(process.env.MONGODB_URI, { dbName: "shenario" });
  await fetch("http://localhost:4000/api/v1/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password, name: "Synthetic QA owner" }),
  });
  const user = await m.connection.collection("users").findOne({ email });
  uid = String(user._id);
  await m.connection
    .collection("users")
    .updateOne({ _id: user._id }, { $set: { role: "SUPER_ADMIN" } });
  await p.goto("http://localhost:3000/#/admin", { waitUntil: "networkidle" });
  await p.getByLabel("Email", { exact: true }).focus();
  await p.keyboard.press("Tab");
  assert.equal(
    await p
      .getByLabel("Password", { exact: true })
      .evaluate((el) => el === document.activeElement),
    true,
  );
  await p.getByLabel("Email", { exact: true }).fill(email);
  await p.getByLabel("Password", { exact: true }).fill(password);
  await p.getByRole("button", { name: "Sign in", exact: true }).click();
  await p.locator("main h1").waitFor();
  await mkdir(out, { recursive: true });
  for (const label of [
    "Overview",
    "Products",
    "Inventory",
    "Orders",
    "Customers",
    "Promotions",
    "Contact enquiries",
    "Live chat",
    "Newsletter",
    "Reviews",
    "Customer media",
    "Before & After",
    "Announcements",
    "Reports",
    "Shipping",
    "System settings",
    "Staff & permissions",
    "Audit logs",
  ]) {
    await p.getByRole("button", { name: label === "Overview" ? "Dashboard" : label === "Reports" ? "Analytics" : label, exact: true }).click();
    await p.waitForTimeout(500);
    if (label === "Reports") {
      const response = p.waitForResponse(
        (r) =>
          r.url().includes("/admin/analytics?days=7") && r.status() === 200,
      );
      await p.getByLabel("Analytics period", { exact: true }).selectOption("7");
      await response;
    }
    assert.equal(await p.getByRole("alert").count(), 0);
    await p.screenshot({
      path: out + "/" + label.toLowerCase().replace(/[^a-z]+/g, "-") + ".png",
      fullPage: true,
    });
    console.log("PASS admin view", label);
  }
  for (const width of [1280, 1024, 768, 390, 375, 320]) {
    await p.setViewportSize({ width, height: 900 });
    if (width < 1024) await p.locator(".admin-menu-toggle").click();
    await p.getByRole("button", { name: "Products", exact: true }).click();
    await p.waitForTimeout(200);
    assert.equal(
      await p.evaluate(() => document.documentElement.scrollWidth > innerWidth),
      false,
    );
    await p.screenshot({
      path: out + "/products-" + width + ".png",
      fullPage: true,
    });
  }
  await p.setViewportSize({ width: 390, height: 900 });
  if ((await p.locator(".admin-nav").getAttribute("data-open")) === "false")
    await p.locator(".admin-menu-toggle").click();
  await p.getByRole("button", { name: "Dashboard", exact: true }).click();
  await p.waitForTimeout(700);
  await p.screenshot({ path: out + "/dashboard-mobile.png", fullPage: true });
  await p.emulateMedia({ reducedMotion: "reduce" });
  const a11y = await new AxeBuilder({ page: p })
    .include(".admin-shell")
    .analyze();
  if (a11y.violations.length)
    console.log(
      JSON.stringify(
        a11y.violations.map((v) => ({
          id: v.id,
          nodes: v.nodes.map((n) => ({
            target: n.target,
            summary: n.failureSummary,
          })),
        })),
      ),
    );
  assert.deepEqual(
    a11y.violations
      .filter((item) => ["serious", "critical"].includes(item.impact))
      .map((item) => item.id),
    [],
  );
  console.log(
    "PASS keyboard focus and no serious/critical automated accessibility findings",
  );
  assert.deepEqual(errors, []);
  console.log("PASS admin responsive widths and runtime checks");
} finally {
  if (uid) {
    await m.connection.collection("sessions").deleteMany({ userId: uid });
    await m.connection
      .collection("staff_presence")
      .deleteMany({ staffId: uid });
    await m.connection
      .collection("users")
      .deleteOne({ _id: new m.Types.ObjectId(uid) });
  }
  await m.disconnect();
  await b.close();
}
