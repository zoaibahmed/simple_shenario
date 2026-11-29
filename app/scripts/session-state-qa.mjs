import { chromium } from "playwright";
import { createRequire } from "node:module";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
const require = createRequire(import.meta.url),
  helper = require("../../backend/test/verified-auth-helper.cjs"),
  m = require("../../backend/node_modules/mongoose");
await helper.prepare("health");
await m.connect(process.env.MONGODB_URI);
async function register() {
  const email = "state-" + randomUUID() + "@example.invalid",
    r = await fetch(helper.base() + "/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email,
        password: "synthetic secure password 12345",
        name: "QA session",
      }),
    });
  return {
    email,
    auth: (
      await helper.finish("auth/register", {
        status: r.status,
        body: await r.json(),
      })
    ).body,
  };
}
const first = await register(),
  second = await register(),
  u1 = await m.connection.collection("users").findOne({ email: first.email }),
  u2 = await m.connection.collection("users").findOne({ email: second.email });
await m.connection
  .collection("orders")
  .insertOne({
    customerId: String(u1._id),
    reference: "TEST-PRIVATE-" + randomUUID(),
    sandbox: true,
    createdAt: new Date(),
  });
const browser = await chromium.launch({ channel: "chrome" }),
  context = await browser.newContext(),
  page = await context.newPage();
let mode = "delayed";
await context.addInitScript(
  (token) => sessionStorage.setItem("shenerio-session", token),
  second.auth.access_token,
);
await context.route("http://localhost:4000/api/v1/**", async (route) => {
  if (route.request().url().endsWith("/users/me")) {
    if (mode === "delayed") await new Promise((r) => setTimeout(r, 900));
    if (mode === "offline") {
      await route.fulfill({
        status: 503,
        json: { message: "Synthetic network interruption" },
      });
      return;
    }
  }
  const response = await route.fetch({
    url: route
      .request()
      .url()
      .replace("http://localhost:4000/api/v1", helper.base()),
  });
  await route.fulfill({ response });
});
try {
  await page.goto("http://localhost:3000/#/account", {
    waitUntil: "domcontentloaded",
  });
  await page
    .getByRole("heading", { name: "Opening your account.", exact: true })
    .waitFor();
  assert.equal(await page.locator("input[name=password]").count(), 0);
  await page
    .getByRole("heading", { name: "Your orders", exact: true })
    .waitFor();
  assert.equal(
    await page.getByText("Your ritual starts here.", { exact: true }).count(),
    1,
  );
  assert.equal(
    (await page.locator("body").innerText()).includes("TEST-PRIVATE-"),
    false,
  );
  mode = "offline";
  await page.reload({ waitUntil: "networkidle" });
  await page
    .getByRole("heading", { name: "A moment to reconnect.", exact: true })
    .waitFor();
  assert.equal(await page.locator("input[name=password]").count(), 0);
  mode = "normal";
  await page
    .getByRole("button", { name: "Retry connection", exact: true })
    .click();
  await page
    .getByRole("heading", { name: "Your orders", exact: true })
    .waitFor();
  await m.connection
    .collection("sessions")
    .deleteMany({ userId: String(u2._id) });
  await page.reload({ waitUntil: "networkidle" });
  await page
    .getByRole("heading", { name: "Welcome back.", exact: true })
    .waitFor();
  await page
    .getByText("Your session has expired. Please sign in again.", {
      exact: true,
    })
    .waitFor();
  assert.equal(
    await page.evaluate(() => sessionStorage.getItem("shenerio-session")),
    null,
  );
  console.log(
    "PASS delayed-session loading without login flash, network-error recovery, account order isolation and expired-session explanation",
  );
} finally {
  for (const u of [u1, u2]) {
    await m.connection
      .collection("sessions")
      .deleteMany({ userId: String(u._id) });
    await m.connection
      .collection("orders")
      .deleteMany({ customerId: String(u._id) });
    await m.connection.collection("users").deleteOne({ _id: u._id });
  }
  await browser.close();
  await m.disconnect();
}
