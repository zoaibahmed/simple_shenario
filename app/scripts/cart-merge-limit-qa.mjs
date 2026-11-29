import { chromium } from "playwright";
import { createRequire } from "node:module";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
const require = createRequire(import.meta.url),
  h = require("../../backend/test/verified-auth-helper.cjs"),
  m = require("../../backend/node_modules/mongoose");
await h.prepare("health");
await m.connect(process.env.MONGODB_URI);
const email = "merge-" + randomUUID() + "@example.invalid",
  r = await fetch(h.base() + "/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email,
      password: "synthetic secure password 12345",
    }),
  }),
  auth = (
    await h.finish("auth/register", { status: r.status, body: await r.json() })
  ).body,
  profile = await m.connection.collection("users").findOne({ email });
const product = await m.connection
  .collection("products")
  .insertOne({
    name: "QA merge-limit product",
    slug: "merge-" + randomUUID(),
    sku: randomUUID(),
    image: "/assets/serum-main.jpeg",
    pricePence: 100,
    status: "published",
    stock: 200,
    reserved: 0,
  });
await m.connection
  .collection("account_carts")
  .insertOne({
    _id: String(profile._id),
    lines: [{ productId: String(product.insertedId), qty: 98 }],
  });
const cart = await fetch(h.base() + "/carts", { method: "POST" }).then((r) =>
  r.json(),
);
await fetch(h.base() + "/cart/items", {
  method: "POST",
  headers: { "Content-Type": "application/json", "x-cart-token": cart.token },
  body: JSON.stringify({ productId: String(product.insertedId), qty: 2 }),
});
const b = await chromium.launch({ channel: "chrome" }),
  c = await b.newContext(),
  p = await c.newPage();
await c.addInitScript(
  ({ session, cart }) => {
    sessionStorage.setItem("shenerio-session", session);
    localStorage.setItem("shenerio-api-cart", cart);
  },
  { session: auth.access_token, cart: cart.token },
);
await c.route("http://localhost:4000/api/v1/**", async (route) => {
  const r = await route.fetch({
    url: route
      .request()
      .url()
      .replace("http://localhost:4000/api/v1", h.base()),
  });
  await route.fulfill({ response: r });
});
try {
  await p.goto("http://localhost:3000/#/shop", { waitUntil: "networkidle" });
  await p.getByRole("alert").filter({ hasText: "combined bags" }).waitFor();
  await p.locator('button[aria-label="Open bag, 2 items"]').click();
  await p
    .getByRole("button", {
      name: "Decrease quantity of QA merge-limit product",
      exact: true,
    })
    .click();
  await p
    .locator('button[aria-label="Open bag, 99 items"]')
    .waitFor({ state: "attached" });
  assert.equal(
    (
      await m.connection
        .collection("account_carts")
        .findOne({ _id: String(profile._id) })
    ).lines[0].qty,
    99,
  );
  console.log(
    "PASS over-limit bag merge preserves both bags, permits quantity correction and then merges automatically without lost quantities",
  );
} finally {
  await b.close();
  await m.connection
    .collection("products")
    .deleteOne({ _id: product.insertedId });
  await m.connection.collection("users").deleteOne({ _id: profile._id });
  await m.connection
    .collection("sessions")
    .deleteMany({ userId: String(profile._id) });
  await m.connection
    .collection("carts")
    .deleteMany({ customerId: String(profile._id) });
  await m.connection
    .collection("account_carts")
    .deleteOne({ _id: String(profile._id) });
  await m.disconnect();
}
