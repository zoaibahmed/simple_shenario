const verifiedAuth=require("./verified-auth-helper.cjs");
const assert = require("node:assert/strict"),
  crypto = require("crypto");
require("dotenv").config({
  path: require("node:path").resolve(__dirname, "../.env"),
});
const m = require("mongoose");
(async () => {
  await m.connect(process.env.MONGODB_URI, { dbName: "shenario" });
  const email = "qa-" + crypto.randomUUID() + "@example.invalid",
    password = crypto.randomBytes(20).toString("hex");
  let uid, pid;
  const carts = [];
  const call = async (path, method = "GET", body, token, cart) => {
    await verifiedAuth.prepare(path,body);
    const r = await fetch(verifiedAuth.base()+"/" + path, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: "Bearer " + token } : {}),
        ...(cart ? { "x-cart-token": cart } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    return verifiedAuth.finish(path,{ status: r.status, body: await r.json() });
  };
  try {
    const auth = await call("auth/register", "POST", { email, password }),
      token = auth.body.access_token;
    const user = await m.connection.collection("users").findOne({ email });
    uid = String(user._id);
    await m.connection
      .collection("users")
      .updateOne({ _id: user._id }, { $set: { role: "ADMIN" } });
    const result = await call(
      "admin/products",
      "POST",
      {
        name: "Synthetic concurrency test",
        slug: crypto.randomUUID(),
        sku: crypto.randomUUID(),
        pricePence: 100,
        status: "published",
      },
      token,
    );
    pid = result.body._id;
    await call("admin/products/" + pid + "/stock", "POST", { delta: 1 }, token);
    for (let i = 0; i < 2; i++) {
      const result = await call("carts", "POST", {});
      carts.push(result.body.token);
      assert.equal(
        (
          await call(
            "cart/items",
            "POST",
            { productId: pid, qty: 1 },
            null,
            result.body.token,
          )
        ).status,
        201,
      );
    }
    const payload = {
      email,
      address: "Synthetic test",
      country: "GB",
      paymentMethod: "sandbox",
      idempotencyKey: crypto.randomUUID(),
    };
    const results = await Promise.all(
      carts.map((cart, i) =>
        call(
          "checkout",
          "POST",
          { ...payload, idempotencyKey: payload.idempotencyKey + i },
          token,
          cart,
        ),
      ),
    );
    assert.equal(results.filter((r) => r.status === 201).length, 1);
    assert.equal(results.filter((r) => r.status === 400).length, 1);
    assert.equal(
      (
        await m.connection
          .collection("products")
          .findOne({ _id: new m.Types.ObjectId(pid) })
      ).stock,
      0,
    );
    assert.equal(
      await m.connection
        .collection("orders")
        .countDocuments({ customerId: uid }),
      1,
    );
    const placed=await m.connection.collection('orders').findOne({customerId:uid});
    assert.equal((await call('admin/manage/orders/'+String(placed._id),'PATCH',{status:'cancelled'},token)).status,200);
    assert.equal((await call('admin/manage/orders/'+String(placed._id),'PATCH',{status:'cancelled'},token)).status,200);
    assert.equal((await m.connection.collection('products').findOne({_id:new m.Types.ObjectId(pid)})).stock,1);
    console.log('PASS sandbox cancellation restores stock once, including repeat requests');
    console.log(
      "PASS concurrent checkout: one remaining item sold once, second order rejected, stock never negative",
    );
  } finally {
    if (pid) {
      await m.connection
        .collection("products")
        .deleteOne({ _id: new m.Types.ObjectId(pid) });
      await m.connection
        .collection("inventory_events")
        .deleteMany({ productId: pid });
    }
    if (uid) {
      await m.connection.collection("orders").deleteMany({ customerId: uid });
      await m.connection.collection("sessions").deleteMany({ userId: uid });
      await m.connection
        .collection("users")
        .deleteOne({ _id: new m.Types.ObjectId(uid) });
    }
    for (const token of carts)
      await m.connection
        .collection("carts")
        .deleteOne({
          tokenHash: crypto.createHash("sha256").update(token).digest("hex"),
        });
    await m.disconnect();
  }
})().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
