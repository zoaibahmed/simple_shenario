const fs = require("node:fs"),
  path = require("node:path"),
  crypto = require("node:crypto"),
  { MongoClient } = require("mongoose").mongo;
const base = () => process.env.QA_API_URL || "http://localhost:4001/api/v1";
let checked;
async function ready() {
  if (!checked)
    checked = (async () => {
      if (!process.env.MONGODB_URI?.startsWith("mongodb://127.0.0.1"))
        throw Error("API mutation tests require disposable local MongoDB");
      const health = await fetch(base() + "/health").then((r) => r.json());
      if (!health.isolatedTest)
        throw Error("API mutation tests refuse the Atlas review API");
    })();
  return checked;
}
async function prepare(pathname, body) {
  await ready();
  if (pathname === "auth/login" && body?.email?.endsWith("@example.invalid")) {
    const client = await new MongoClient(process.env.MONGODB_URI).connect();
    try {
      const db = client.db("shenario"),
        user = await db.collection("users").findOne({ email: body.email }),
        challenge =
          user &&
          (await db
            .collection("otp_challenges")
            .findOne({ userId: String(user._id) }));
      if (challenge)
        await db
          .collection("otp_controls")
          .updateOne(
            { _id: challenge.key },
            { $set: { nextAllowedAt: new Date(0) } },
          );
    } finally {
      await client.close();
    }
  }
}
async function finish(pathname, result) {
  if (
    !["auth/login", "auth/register"].includes(pathname) ||
    !result.body.challengeId
  )
    return result;
  await ready();
  const file = path.resolve(
      __dirname,
      "../../tmp/auth-test-mail",
      crypto
        .createHash("sha256")
        .update(result.body.challengeId)
        .digest("hex") + ".eml",
    ),
    code = fs
      .readFileSync(file, "utf8")
      .match(/Your verification code is: (\d{6})/)[1],
    r = await fetch(base() + "/auth/otp/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ challengeId: result.body.challengeId, code }),
    });
  return { status: r.status, body: await r.json() };
}
module.exports = { base, prepare, finish };
