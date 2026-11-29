import { requireIsolatedApi } from './qa-environment.mjs';
const qaApi = await requireIsolatedApi(true);
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { randomUUID, randomBytes, createHash } from "node:crypto";
const require = createRequire(import.meta.url),
  m = require("../../backend/node_modules/mongoose");
require("../../backend/node_modules/dotenv").config({
  path: fileURLToPath(new URL("../../backend/.env", import.meta.url)),
});
const base = qaApi,
  email = "qa-" + randomUUID() + "@example.invalid",
  password = randomBytes(20).toString("hex"),
  sku = "QA-" + randomUUID(),
  slug = "qa-" + randomUUID();
let productId, userId;
const b = await chromium.launch({ channel: "chrome" });
const p = await b.newPage();
if (qaApi !== 'http://localhost:4000/api/v1') await p.route('http://localhost:4000/api/v1/**', async route => {
  const response = await route.fetch({url: route.request().url().replace('http://localhost:4000/api/v1', qaApi)});
  await route.fulfill({response});
});
const errors = [];
p.setDefaultNavigationTimeout(120000);
p.on("pageerror", (e) => errors.push(e.message));
p.on("console", (message) => {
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
  return r.json();
}
try {
  await m.connect(process.env.MONGODB_URI, { dbName: "shenario" });
  await call("/auth/register", "POST", {
    email,
    password,
    name: "Synthetic QA",
  });
  const user = await m.connection.collection("users").findOne({ email });
  userId = String(user._id);
  await m.connection
    .collection("users")
    .updateOne({ _id: user._id }, { $set: { role: "ADMIN" } });
  await p.goto("http://localhost:3000/#/admin", { waitUntil: "networkidle" });
  await p.getByLabel("Email", { exact: true }).fill(email);
  await p.getByLabel("Password", { exact: true }).fill(password);
  await p
    .locator("form")
    .getByRole("button", { name: "Sign in", exact: true })
    .click();
  await p.getByRole("button", { name: "Products", exact: true }).click();
  await p.getByRole("button", { name: "Add product", exact: true }).click();
  await p.getByLabel("name", { exact: true }).fill("Synthetic QA product");
  await p.getByLabel("sku", { exact: true }).fill(sku);
  await p.getByLabel("slug", { exact: true }).fill(slug);
  await p.getByLabel("image", { exact: true }).fill("/assets/serum-main.jpeg");
  await p.getByLabel("Price (GBP)", { exact: true }).fill("1");
  await p.locator("select[name=status]").selectOption("published");
  await p.getByRole("button", { name: "Save product", exact: true }).click();
  await p.getByText("Product saved.", { exact: true }).waitFor();
  const product = await m.connection.collection("products").findOne({ sku });
  productId = String(product._id);
  const auth = await call("/auth/login", "POST", { email, password });
  await call(
    "/admin/products/" + productId + "/stock",
    "POST",
    { delta: 5 },
    auth.access_token,
  );
  await p.reload({ waitUntil: "networkidle" });
  await p.goto("http://localhost:3000/#/shop", { waitUntil: "networkidle" });
  const card = p
    .locator("article")
    .filter({
      has: p.getByRole("heading", {
        name: "Synthetic QA product",
        exact: true,
      }),
    });
  await card.getByRole("link", { name: "DISCOVER", exact: true }).click();
  await p.getByRole("button", { name: "Add to bag", exact: true }).click();
  await p
    .getByRole("button", {
      name: "Increase quantity of Synthetic QA product",
      exact: true,
    })
    .click();
  await p.locator("output").filter({ hasText: "2" }).waitFor();
  await p.keyboard.press("Escape");
  await p.goto("http://localhost:3000/#/account", { waitUntil: "networkidle" });
  await p.getByLabel("Email", { exact: true }).fill(email);
  await p.getByLabel("Password", { exact: true }).fill(password);
  await p
    .locator("form")
    .getByRole("button", { name: "Sign in", exact: true })
    .click();
  await p.getByRole("heading", { name: "Your orders", exact: true }).waitFor();
  await p.goto("http://localhost:3000/#/checkout", {
    waitUntil: "networkidle",
  });
  await p.getByLabel("Contact email").fill(email);
  await p
    .getByLabel("Delivery address")
    .fill("Synthetic address for test only");
  await p.getByLabel("Country", { exact: true }).fill("UK");
  for(const width of [1440,390]) {
    await p.setViewportSize({width,height:1000});
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
    await p.screenshot({path:fileURLToPath(new URL('../../docs/implementation/admin-qa/checkout-'+width+'.png',import.meta.url)),fullPage:true});
  }
  await p.setViewportSize({width:1440,height:1000});
  await p
    .getByRole("button", { name: "Place sandbox order", exact: true })
    .click();
  await p
    .getByRole("heading", { name: "Test order received.", exact: true })
    .waitFor();
  const orders = await call("/orders", "GET", null, auth.access_token);
  assert.equal(orders.length, 1);
  assert.equal(orders[0].totalPence, 200);
  assert.equal(
    (await m.connection.collection("products").findOne({ _id: product._id }))
      .stock,
    3,
  );
  await p.goto("http://localhost:3000/#/account", { waitUntil: "networkidle" });
  await p.getByText(orders[0].reference, { exact: true }).waitFor();
  await p.goto("http://localhost:3000/#/admin", { waitUntil: "networkidle" });
  await p.getByLabel("Email", { exact: true }).fill(email);
  await p.getByLabel("Password", { exact: true }).fill(password);
  await p
    .locator("form")
    .getByRole("button", { name: "Sign in", exact: true })
    .click();
  await p.getByRole("button", { name: "Orders", exact: true }).click();
  await p.getByText(orders[0].reference, { exact: true }).waitFor();
  assert.deepEqual(errors, []);
  console.log(
    "PASS browser admin product creation, Shop/PDP discovery, API bag, account sign-in, sandbox checkout, MongoDB order and stock decrement",
  );
} catch (error) {
  console.log("Runtime errors:", errors);
  console.log((await p.locator("body").innerText()).slice(-1800));
  throw error;
} finally {
  if (productId) {
    await m.connection
      .collection("products")
      .deleteOne({ _id: new m.Types.ObjectId(productId) });
    await m.connection.collection("inventory_events").deleteMany({ productId });
  }
  if (userId) {
    await m.connection.collection("orders").deleteMany({ customerId: userId });
    await m.connection.collection("sessions").deleteMany({ userId });
    await m.connection
      .collection("users")
      .deleteOne({ _id: new m.Types.ObjectId(userId) });
  }
  const cartToken = await p
    .evaluate(() => localStorage.getItem("shenerio-api-cart"))
    .catch(() => null);
  if (cartToken)
    await m.connection
      .collection("carts")
      .deleteOne({
        tokenHash: createHash("sha256").update(cartToken).digest("hex"),
      });
  await m.disconnect();
  await b.close();
}
