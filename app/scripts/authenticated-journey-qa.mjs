import { chromium } from "playwright";
import AxeBuilder from "@axe-core/playwright";
import { createRequire } from "node:module";
import { randomUUID, createHash } from "node:crypto";
import { readFile, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
const require = createRequire(import.meta.url),
  m = require("../../backend/node_modules/mongoose"),
  bcrypt = require("../../backend/node_modules/bcrypt"),
  base = "http://localhost:4001/api/v1",
  out = fileURLToPath(
    new URL("../../tmp/customer-auth-qa/", import.meta.url),
  );
assert.equal(
  (await fetch(base + "/health").then((r) => r.json())).isolatedTest,
  true,
);
await m.connect("mongodb://127.0.0.1:47017/shenario?replicaSet=authqa");
await m.connection
  .collection("products")
  .updateMany(
    { legacyId: { $in: ["serum", "cream"] } },
    { $set: { stock: 10, reserved: 0 } },
  );
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: "chrome" }),
  context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
  }),
  page = await context.newPage(),
  errors = [];
let sessionChecks = 0;
page.on("request", (request) => {
  if (request.method() === "GET" && request.url().endsWith("/users/me"))
    sessionChecks++;
});
page.setDefaultNavigationTimeout(120000);
page.on("dialog", (dialog) => dialog.accept());
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (message) => {
  if (message.type() === "error") errors.push(message.text());
});
await context.route("http://localhost:4000/api/v1/**", async (route) => {
  try {const response = await route.fetch({
    url: route.request().url().replace("http://localhost:4000/api/v1", base),
  });
  await route.fulfill({ response });}catch{await route.abort("aborted").catch(()=>{});}
});
await context.addInitScript(() => {
  window.__loginFlashed = false;
  new MutationObserver(() => {
    if (document.querySelector("input[name=password]")?.checkVisibility())
      window.__loginFlashed = true;
  }).observe(document, { subtree: true, childList: true, attributes: true });
});
async function codeFor(challenge) {
  const raw = await readFile(
    fileURLToPath(
      new URL(
        "../../tmp/auth-test-mail/" +
          createHash("sha256").update(challenge.challengeId).digest("hex") +
          ".eml",
        import.meta.url,
      ),
    ),
    "utf8",
  );
  return raw.match(/Your verification code is: (\d{6})/)[1];
}
async function verify() {
  const challenge = await page.evaluate(() =>
    JSON.parse(sessionStorage.getItem("shenerio-pending-auth")),
  );
  assert.equal(
    await page.evaluate(() => Boolean(sessionStorage.getItem("shenerio-session"))),
    false,
  );
  const code = await codeFor(challenge);
  await page
    .getByLabel("Verification code", { exact: true })
    .evaluate((input, code) => {
      const data = new DataTransfer();
      data.setData("text", code.slice(0, 3) + " " + code.slice(3));
      input.dispatchEvent(
        new ClipboardEvent("paste", {
          bubbles: true,
          cancelable: true,
          clipboardData: data,
        }),
      );
    }, code);
  assert.ok((await page.getByLabel("Verification code", { exact: true }).inputValue()) === code);
  await page
    .getByRole("button", { name: "Verify & continue", exact: true })
    .click();
}
async function signIn(email, password, requiresOtp = true) {
  await page.goto("http://localhost:3000/#/account", {
    waitUntil: "networkidle",
  });
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page
    .locator("form")
    .getByRole("button", { name: "Sign in", exact: true })
    .click();
  if (!requiresOtp) {
    await page.locator(".admin-shell main h1").waitFor();
    assert.equal(await page.getByLabel("Verification code", {exact:true}).count(),0);
    assert.ok(await page.evaluate(()=>sessionStorage.getItem("shenerio-session")));
    return;
  }
  await page
    .getByRole("heading", { name: "Verify your email.", exact: true })
    .waitFor();
  await verify();
}
const email = "journey-" + randomUUID() + "@example.invalid",
  password = "Synthetic secure password 12345";
let uid;
try {
  await page.goto("http://localhost:3000/#/product/lumiclear-target-serum", {
    waitUntil: "networkidle",
  });
  await page
    .getByRole("button", { name: "Increase quantity", exact: true })
    .click();
  await page.getByRole("button", { name: "Add to bag", exact: false }).click();
  await page.locator(".store-bag-panel").waitFor();
  await page.keyboard.press("Escape");
  await page.goto("http://localhost:3000/#/shop", { waitUntil: "networkidle" });
  await page
    .locator("article")
    .filter({
      has: page.getByRole("heading", {
        name: "Lumiclear Radiance Cream",
        exact: true,
      }),
    })
    .getByRole("button", { name: "Add to bag", exact: false })
    .click();
  await page.locator(".store-bag-panel").waitFor();
  await page.keyboard.press("Escape");
  await page.goto("http://localhost:3000/#/account", {
    waitUntil: "networkidle",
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
    .getByRole("heading", { name: "Verify your email.", exact: true })
    .waitFor();
  assert.equal(
    await page.getByLabel("Verification code").getAttribute("autocomplete"),
    "one-time-code",
  );
  assert.equal(
    await page.getByLabel("Verification code").getAttribute("inputmode"),
    "numeric",
  );
  for (const width of [1440, 1024, 768, 390, 375]) {
    await page.setViewportSize({ width, height: 1000 });
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      ),
      false,
    );
    if (width === 1440 || width === 390)
      await page.screenshot({
        path: out + "otp-" + width + ".png",
        fullPage: true,
      });
  }
  const axe = await new AxeBuilder({ page })
    .include(".account-experience")
    .analyze();
  assert.deepEqual(
    axe.violations
      .filter((v) => ["serious", "critical"].includes(v.impact))
      .map((v) => v.id),
    [],
  );
  await page.reload({ waitUntil: "networkidle" });
  await page
    .getByRole("heading", { name: "Verify your email.", exact: true })
    .waitFor();
  await verify();
  await page
    .getByRole("heading", { name: "Your orders", exact: true })
    .waitFor();
  for(const width of [1440,1024,768,390,375]){
    await page.setViewportSize({width,height:1000});
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
    await page.locator('button[aria-label="Open bag, 3 items"]').click();
    await page.locator('.store-bag-panel').waitFor();
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
    assert.ok((await page.locator('.store-bag-panel').innerText()).includes('Subtotal'));
    await page.keyboard.press('Escape');
  }
  uid = String((await m.connection.collection("users").findOne({ email }))._id);
  await page.locator('button[aria-label="Open bag, 3 items"]').waitFor();
  await page.screenshot({ path: out + "account-mobile.png", fullPage: true });
  const beforeNavigationChecks = sessionChecks;
  await page.evaluate(() => {
    window.__loginFlashed = false;
  });
  await page
    .getByRole("link", { name: "SHENERIO LONDON", exact: false })
    .first()
    .click();
  await page.getByRole("link", { name: "Account", exact: true }).click();
  await page
    .getByRole("heading", { name: "Your orders", exact: true })
    .waitFor();
  assert.equal(await page.evaluate(() => window.__loginFlashed), false);
  assert.equal(sessionChecks, beforeNavigationChecks);
  await page.reload({ waitUntil: "networkidle" });
  await page
    .getByRole("heading", { name: "Your orders", exact: true })
    .waitFor();
  assert.equal(await page.evaluate(() => window.__loginFlashed), false);
  assert.equal(sessionChecks, beforeNavigationChecks + 1);
  await page
    .getByRole("button", { name: "Profile & addresses", exact: true })
    .click();
  await page.getByLabel("Address label", { exact: true }).fill("QA address");
  await page
    .getByLabel("Street address", { exact: true })
    .fill("Synthetic test street");
  await page.getByLabel("Country", {exact:true}).fill("UK");
  await page.getByRole("button", { name: "Save details", exact: true }).click();
  await page
    .getByText("Your details have been saved.", { exact: true })
    .waitFor();
  await page.goto("http://localhost:3000/#/checkout", {
    waitUntil: "networkidle",
  });
  await page.getByLabel("Contact email").fill(email);
  await page.getByLabel("Delivery address",{exact:true}).fill("Synthetic test address");
  await page.getByLabel("Full name", {exact:true}).fill("Synthetic checkout customer");
  await page.getByLabel("Town / City", {exact:true}).fill("London");
  await page.getByLabel("Postcode / Postal code", {exact:true}).fill("QA1 1QA");
  await page.getByLabel("Country", { exact: true }).selectOption("GB");
  await page.getByLabel("Use sandbox card test (no card details)").check();
  await page
    .getByRole("button", { name: "Place sandbox order", exact: true })
    .click();
  await page
    .getByRole("heading", { name: "Thank you for your order.", exact: true })
    .waitFor();
  const order = await m.connection
    .collection("orders")
    .findOne({ customerId: uid });
  assert.equal(order.totalPence, 8800);
  await page.goto("http://localhost:3000/#/account", {
    waitUntil: "networkidle",
  });
  await page.getByText(order.reference, { exact: true }).waitFor();
  await page.goto("http://localhost:3000/#/admin", {
    waitUntil: "networkidle",
  });
  await page
    .getByRole("heading", { name: "Your orders", exact: true })
    .waitFor();
  assert.equal(await page.locator(".admin-shell").count(), 0);
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await page
    .getByRole("heading", { name: "Welcome back.", exact: true })
    .waitFor();
  assert.equal(
    await page.evaluate(() => Boolean(sessionStorage.getItem("shenerio-session"))),
    false,
  );
  console.log(
    "PASS customer guest bag → registration OTP/refresh → account without login flash → addresses → sandbox checkout/order history → logout",
  );
  const adminEmail = "staff-" + randomUUID() + "@example.invalid";
  const admin = await m.connection
    .collection("users")
    .insertOne({
      email: adminEmail,
      password: await bcrypt.hash(password, 12),
      name: "QA owner",
      role: "SUPER_ADMIN",
      createdAt: new Date(),
    });
  await page.goto("http://localhost:3000/#/admin", {
    waitUntil: "networkidle",
  });
  await page
    .getByRole("heading", { name: "Welcome back.", exact: true })
    .waitFor();
  assert.equal(
    await page
      .getByRole("heading", { name: "Staff sign in", exact: true })
      .count(),
    0,
  );
  await signIn(adminEmail, password, false);
  await page.locator(".admin-shell main h1").waitFor();
  for (const width of [1440, 1024, 768, 390, 375]) {
    await page.setViewportSize({ width, height: 1000 });
    if (
      width < 1024 &&
      (await page.locator(".admin-nav").getAttribute("data-open")) === "false"
    )
      await page.locator(".admin-menu-toggle").click();
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      ),
      false,
    );
    console.log(
      "Admin sidebar width check",
      width,
      await page
        .locator(".admin-nav")
        .evaluate((el) => ({
          client: el.clientWidth,
          content: el.scrollWidth,
          wrap: getComputedStyle(el).flexWrap,
        })),
    );
    assert.equal(
      await page
        .locator(".admin-nav")
        .evaluate((el) => el.scrollWidth > el.clientWidth),
      false,
    );
    if (width === 1440 || width === 390)
      await page.screenshot({
        path: out + "admin-" + width + ".png",
        fullPage: true,
      });
  }
  await page.setViewportSize({ width: 1440, height: 1000 });
  for (const label of [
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
    "Analytics",
    "Shipping",
    "System settings",
    "Staff & permissions",
    "Audit logs",
  ]) {
    await page.getByRole("button", { name: label, exact: true }).click();
    await page.waitForTimeout(300);
    assert.equal(await page.getByRole("alert").count(), 0);
  }
  await page.getByRole("button", { name: "Products", exact: true }).click();
  await page.getByRole("button", { name: "Add product", exact: true }).click();
  await page.getByLabel("Product name", { exact: true }).fill("QA managed product");
  await page.getByLabel("SKU", { exact: true }).fill("QA-" + randomUUID());
  await page.getByLabel("URL handle", { exact: true }).fill("qa-" + randomUUID());
  await page.getByRole("button", {name:"Use image link", exact:true}).click();
  await page
    .getByLabel("Image link", { exact: true })
    .fill("/assets/serum-main.jpeg");
  await page.getByLabel("Price (GBP)", { exact: true }).fill("1");
  await page.getByRole("button", { name: "Save product", exact: true }).click();
  await page.getByText("Product saved.", { exact: true }).waitFor();
  await page.getByRole("button", { name: "Inventory", exact: true }).click();
  const stockRow = page
    .getByRole("row")
    .filter({ has: page.getByText("QA managed product", { exact: true }) });
  await stockRow.getByRole("button", { name: "Adjust stock", exact: true }).click();
  const stockDialog = page.getByRole("dialog");
  await stockDialog.getByLabel("Quantity", { exact: true }).fill("3");
  await stockDialog.getByLabel("Reason for adjustment", { exact: true }).fill("Isolated verification");
  await stockDialog.getByRole("button", { name: "Apply adjustment", exact: true }).click();
  await page.getByText("Stock adjusted.", { exact: true }).waitFor();
  const managed = await m.connection
    .collection("products")
    .findOne({ name: "QA managed product" });
  assert.equal(managed.stock, 3);
  await stockRow.getByRole("button", { name: "Edit", exact: true }).click();
  await page.getByLabel("Product name", { exact: true }).fill("QA edited product");
  await page.getByRole("button", { name: "Save product", exact: true }).click();
  await page.getByText("Product saved.", { exact: true }).waitFor();
  assert.equal(
    (await m.connection.collection("products").findOne({ _id: managed._id }))
      .name,
    "QA edited product",
  );
  await page
    .getByRole("button", { name: "Contact enquiries", exact: true })
    .click();
  await page.getByRole("button", { name: "Orders", exact: true }).click();
  await page.getByText(order.reference, { exact: true }).waitFor();
  await m.connection.collection("products").deleteOne({ _id: managed._id });
  await m.connection
    .collection("inventory_events")
    .deleteMany({ productId: String(managed._id) });
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await page
    .getByRole("heading", { name: "Welcome back.", exact: true })
    .waitFor();
  await m.connection.collection("users").deleteOne({ _id: admin.insertedId });
  console.log(
    "PASS shared administrator password login without OTP, role redirect, 17 management views, matching order, no sidebar overflow at five sizes and logout",
  );
  for (const role of ["CUSTOMER_SUPPORT", "STORE_MANAGER"]) {
    const staffEmail = "role-" + randomUUID() + "@example.invalid",
      staff = await m.connection
        .collection("users")
        .insertOne({
          email: staffEmail,
          password: await bcrypt.hash(password, 12),
          name: "QA staff",
          role,
          createdAt: new Date(),
        });
    await signIn(staffEmail, password);
    await page.locator(".admin-shell main h1").waitFor();
    if (role === "CUSTOMER_SUPPORT") {
      await page
        .getByRole("heading", { name: "Your team workspace", exact: true })
        .waitFor();
      assert.equal(
        await page
          .getByRole("button", { name: "Products", exact: true })
          .count(),
        0,
      );
    } else
      await page
        .getByRole("button", { name: "Products", exact: true })
        .waitFor();
    await page.getByRole("button", { name: "Sign out", exact: true }).click();
    await page
      .getByRole("heading", { name: "Welcome back.", exact: true })
      .waitFor();
    await m.connection.collection("users").deleteOne({ _id: staff.insertedId });
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  assert.deepEqual(errors, []);
  console.log(
    "PASS support/manager redirects and permissions; responsive OTP/account/admin; no unexpected browser console/runtime errors",
  );
} finally {
  if (uid) {
    await m.connection.collection("orders").deleteMany({ customerId: uid });
    await m.connection.collection("account_carts").deleteOne({ _id: uid });
    await m.connection.collection("carts").deleteMany({ customerId: uid });
    await m.connection.collection("sessions").deleteMany({ userId: uid });
    await m.connection
      .collection("users")
      .deleteOne({ _id: new m.Types.ObjectId(uid) });
  }
  await browser.close();
  await m.disconnect();
}
