import { requireIsolatedApi } from './qa-environment.mjs';
await requireIsolatedApi();
import { chromium } from "playwright";
import { createRequire } from "node:module";
import { randomUUID, randomBytes } from "node:crypto";
import assert from "node:assert/strict";
const require = createRequire(import.meta.url),
  m = require("../../backend/node_modules/mongoose");
if (!process.env.MONGODB_URI?.includes("127.0.0.1"))
  throw Error("Admin workflow QA requires isolated local MongoDB");
const email = "workflow-" + randomUUID() + "@example.invalid",
  password = randomBytes(18).toString("hex"),
  name = "Synthetic workflow " + randomUUID().slice(0, 6),
  base = "http://localhost:4000/api/v1/";
let uid, productId;
const ids = [];
const browser = await chromium.launch({ channel: "chrome" }),
  context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
  }),
  page = await context.newPage(),
  errors = [];
page.setDefaultNavigationTimeout(120000);
page.on("dialog", (dialog) => dialog.accept());
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (message) => {
  if (message.type() === "error") errors.push(message.text());
});
async function call(path, method = "GET", body, token) {
  const r = await fetch(base + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: "Bearer " + token } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const value = await r.json();
  if (!r.ok) throw Error(r.status + " " + JSON.stringify(value));
  return value;
}
async function nav(label) {
  await page.getByRole("button", { name: label === "Overview" ? "Dashboard" : label === "Reports" ? "Analytics" : label, exact: true }).click();
  await page.waitForTimeout(250);
}
try {
  await m.connect(process.env.MONGODB_URI, { dbName: "shenario" });
  const auth = await call("auth/register", "POST", { email, password, name });
  const user = await m.connection.collection("users").findOne({ email });
  uid = String(user._id);
  await m.connection
    .collection("users")
    .updateOne({ _id: user._id }, { $set: { role: "SUPER_ADMIN" } });
  const product = await call(
    "admin/products",
    "POST",
    {
      name,
      sku: "WF-" + randomUUID(),
      slug: "wf-" + randomUUID(),
      image: "/assets/serum-main.jpeg",
      pricePence: 2500,
      status: "draft",
    },
    auth.access_token,
  );
  productId = String(product._id);
  const enquiry = await call("contact", "POST", {
    name,
    email,
    subject: "Synthetic workflow enquiry",
    message: "Test message; remove after QA.",
  });
  ids.push(["enquiries", enquiry.receiptId]);
  const chat = await call("chat", "POST", {
    name,
    contact: email,
    country: "UK",
    message: "Synthetic workflow chat",
  });
  ids.push(["conversations", chat.id]);
  await page.goto("http://localhost:3000/#/admin", {
    waitUntil: "networkidle",
  });
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await nav("Inventory");
  const row = page
    .getByRole("row")
    .filter({ has: page.getByText(name, { exact: true }) });
  await row.getByLabel("Stock adjustment for " + name).fill("4");
  await row
    .getByLabel("Adjustment reason for " + name)
    .fill("Synthetic workflow restock");
  await row.getByRole("button", { name: "Adjust stock", exact: true }).click();
  await page.getByText("Stock adjusted.", { exact: true }).waitFor();
  assert.equal(
    (
      await m.connection
        .collection("products")
        .findOne({ _id: new m.Types.ObjectId(productId) })
    ).stock,
    4,
  );
  await row.getByRole("button", { name: "History", exact: true }).click();
  await page
    .getByText("Synthetic workflow restock", { exact: false })
    .waitFor();
  await nav("Promotions");
  await page
    .getByRole("button", { name: "Add promotion", exact: true })
    .click();
  await page.getByLabel("Promotion name", { exact: true }).fill(name);
  await page
    .getByLabel("Discount code", { exact: true })
    .fill("TEST-" + randomUUID().slice(0, 7));
  await page.getByLabel("Discount (%)", { exact: true }).fill("5");
  await page.getByLabel("Minimum spend (GBP)", { exact: true }).fill("25.50");
  await page.getByRole("button", { name: "Save changes", exact: true }).click();
  await page.getByText("Changes saved.", { exact: true }).waitFor();
  const promotion = await m.connection
    .collection("promotions")
    .findOne({ name });
  ids.push(["promotions", String(promotion._id)]);
  assert.equal(promotion.minimumPence, 2550);
  assert.equal(promotion.status, "draft");
  await nav("Contact enquiries");
  await page
    .getByRole("row")
    .filter({ has: page.getByText(name, { exact: true }) })
    .getByRole("button", { name: "View details", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Mark resolved", exact: true })
    .click();
  await page.getByText("Enquiry status updated.", { exact: true }).waitFor();
  assert.ok(
    (
      await m.connection
        .collection("enquiries")
        .findOne({ _id: new m.Types.ObjectId(enquiry.receiptId) })
    ).resolvedAt,
  );
  await nav("Live chat");
  await page
    .getByRole("row")
    .filter({ has: page.getByText(email, { exact: true }) })
    .getByRole("button", { name: "View details", exact: true })
    .click();
  await page
    .getByLabel("Reply to customer", { exact: true })
    .fill("Synthetic staff reply for local QA.");
  await page.getByRole("button", { name: "Send reply", exact: true }).click();
  await page.getByText("Reply sent.", { exact: true }).waitFor();
  assert.equal(
    (
      await m.connection
        .collection("conversations")
        .findOne({ _id: new m.Types.ObjectId(chat.id) })
    ).messages.at(-1).sender,
    "staff",
  );
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await m.connection
    .collection("users")
    .updateOne({ _id: user._id }, { $set: { role: "CONTENT_MANAGER" } });
  await page.evaluate(() =>
    sessionStorage.setItem("shenerio-admin-page", "Overview"),
  );
  await page.reload({ waitUntil: "networkidle" });
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page
    .getByRole("heading", { name: "Your team workspace", exact: true })
    .waitFor();
  assert.equal(
    await page.getByRole("button", { name: "Products", exact: true }).count(),
    0,
  );
  assert.equal(await page.getByRole("alert").count(), 0);
  assert.deepEqual(errors, []);
  console.log(
    "PASS browser inventory adjustment/reason/history, draft promotion GBP conversion, enquiry resolution timestamp, real staff chat reply, restricted-role navigation and no runtime/console errors",
  );
} finally {
  if (productId) {
    await m.connection
      .collection("products")
      .deleteOne({ _id: new m.Types.ObjectId(productId) });
    await m.connection.collection("inventory_events").deleteMany({ productId });
  }
  for (const [kind, id] of ids)
    if (id)
      await m.connection
        .collection(kind)
        .deleteOne({ _id: new m.Types.ObjectId(id) });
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
  await browser.close();
}
