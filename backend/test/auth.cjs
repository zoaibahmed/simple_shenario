const verifiedAuth=require("./verified-auth-helper.cjs");
const assert = require("node:assert/strict");
const crypto = require("crypto");
require("dotenv").config({
  path: require("node:path").resolve(__dirname, "../.env"),
});
const mongoose = require("mongoose");
(async () => {
  const email = `qa-${crypto.randomUUID()}@example.invalid`,
    password = crypto.randomBytes(20).toString("hex");
  const call = async (path, method = "GET", body, token) => {
    await verifiedAuth.prepare(path,body);
    const r = await fetch(verifiedAuth.base()+"/" + path, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: "Bearer " + token } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    return verifiedAuth.finish(path,{ status: r.status, body: await r.json() });
  };
  try {
    let r = await call("auth/register", "POST", {
      email,
      password,
      name: "Synthetic QA",
    });
    assert.equal(r.status, 201);
    const token = r.body.access_token;
    r = await call("users/me", "GET", null, token);
    assert.equal(r.status, 200);
    assert.equal(r.body.password, undefined);
    assert.equal(
      (await call("admin/products", "GET", null, token)).status,
      403,
    );
    assert.equal(
      (
        await call("auth/register", "POST", {
          email: "bad",
          password,
          role: "ADMIN",
        })
      ).status,
      400,
    );
    assert.equal(
      (await call("auth/login", "POST", { email, password })).status,
      201,
    );
    await call("auth/logout", "POST", {}, token);
    assert.equal((await call("users/me", "GET", null, token)).status, 401);
    console.log(
      "PASS registration, login, protected profile, role denial, logout revocation",
    );
  } finally {
    await mongoose.connect(process.env.MONGODB_URI, { dbName: "shenario" });
    const user = await mongoose.connection
      .collection("users")
      .findOne({ email });
    if (user) {
      await mongoose.connection
        .collection("sessions")
        .deleteMany({ userId: String(user._id) });
      await mongoose.connection
        .collection("users")
        .deleteOne({ _id: user._id });
    }
    await mongoose.disconnect();
  }
})().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
