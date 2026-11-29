import { chromium } from "playwright";
import { createRequire } from "node:module";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
const require = createRequire(import.meta.url),
  verifiedAuth = require("../../backend/test/verified-auth-helper.cjs"),
  m = require("../../backend/node_modules/mongoose"),
  base = "http://localhost:4001/api/v1";
if (!(await fetch(base + "/health").then((r) => r.json())).isolatedTest)
  throw Error("Isolated API required");
await m.connect("mongodb://127.0.0.1:47017/shenario?replicaSet=authqa");
await m.connection
  .collection("products")
  .updateMany({}, { $set: { stock: 8, reserved: 0 } });
const b = await chromium.launch({ channel: "chrome" }),
  context = await b.newContext(),
  p = await context.newPage(),
  errors = [];
await context.route("http://localhost:4000/api/v1/**", async (route) => {
  const r = await route.fetch({
    url: route.request().url().replace("http://localhost:4000/api/v1", base),
  });
  await route.fulfill({ response: r });
});
p.on("pageerror", (e) => errors.push(e.message));
p.on("console", (e) => {
  if (e.type() === "error") errors.push(e.text());
});
async function req(path, body, auth, cart, method = "POST") {
  const r = await fetch(base + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(auth ? { Authorization: "Bearer " + auth } : {}),
      ...(cart ? { "x-cart-token": cart } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  return verifiedAuth.finish(path.slice(1), {
    status: r.status,
    body: await r.json(),
  });
}
try {
  for (const route of [
    "/",
    "/shop",
    "/product/lumiclear-target-serum",
    "/product/lumiclear-radiance-cream",
  ]) {
    await p.goto("http://localhost:3000/#" + route, {
      waitUntil: "networkidle",
    });
    const buttons = p.getByRole("button", { name: "Add to bag", exact: false });
    await buttons.first().waitFor();
    const count = await buttons.count();
    for (let index = 0; index < count; index++) {
      await buttons.nth(index).click();
      await p.locator(".store-bag-panel").waitFor();
      await p
        .locator('button[aria-label="Open bag, 1 item"]')
        .waitFor({ state: "attached" });
      const product = p.locator(".store-bag-product-name").first(),
        name = await product.innerText();
      await p
        .getByRole("button", {
          name: "Increase quantity of " + name,
          exact: true,
        })
        .click();
      await p
        .locator('button[aria-label="Open bag, 2 items"]')
        .waitFor({ state: "attached" });
      await p.reload({ waitUntil: "networkidle" });
      await p.locator('button[aria-label="Open bag, 2 items"]').click();
      await p
        .getByRole("button", {
          name: "Remove " + name + " from bag",
          exact: true,
        })
        .click();
      await p
        .getByRole("heading", { name: "Your bag is empty.", exact: true })
        .waitFor();
      await p.keyboard.press("Escape");
    }
    console.log("PASS guest bag add/quantity/persistence/removal", route);
  }
  const products = await m.connection.collection("products").find({}).toArray(),
    id = String(products[0]._id),
    email = "bag-" + randomUUID() + "@example.invalid",
    auth = await req("/auth/register", {
      email,
      password: "isolated secure password 123",
    }),
    token = auth.body.access_token;
  assert.ok(token);
  const c1 = (await req("/carts", {})).body.token;
  await req("/cart/items", { productId: id, qty: 2 }, null, c1);
  await req("/cart/claim", {}, token, c1);
  const c2 = (await req("/carts", {})).body.token;
  await req("/cart/items", { productId: id, qty: 1 }, null, c2);
  const merged = await req("/cart/claim", {}, token, c2);
  assert.equal(merged.body.lines[0].qty, 3);
  assert.equal((await req("/cart/claim", {}, token, c2)).body.lines[0].qty, 3);
  assert.equal((await req("/cart", null, null, c1, "GET")).status, 401);
  assert.equal(
    (await req("/cart/items", { productId: id, qty: 9 }, token, c2)).status,
    400,
  );
  const order = await req(
    "/checkout",
    {
      email,
      address: "Synthetic address",
      country: "UK",
      idempotencyKey: randomUUID(),
      paymentMethod: "sandbox",
    },
    token,
    c2,
  );
  assert.equal(order.status, 201);
  assert.equal(
    (await req("/cart", null, token, c1, "GET")).body.lines.length,
    0,
  );
  assert.equal(
    (
      await m.connection
        .collection("products")
        .findOne({ _id: products[0]._id })
    ).stock,
    5,
  );
  assert.deepEqual(errors, []);
  console.log(
    "PASS account bag merge/idempotency/ownership/stock restrictions/sandbox checkout and no browser errors",
  );
} finally {
  await b.close();
  await m.disconnect();
}
