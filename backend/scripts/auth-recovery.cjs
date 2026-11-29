require("dotenv").config();
const m = require("mongoose"),
  nodemailer = require("nodemailer"),
  crypto = require("node:crypto");
(async () => {
  const email = process.env.RECOVERY_ADMIN_EMAIL;
  if (!email)
    throw Error("Set RECOVERY_ADMIN_EMAIL privately in the environment.");
  if (
    !process.env.SMTP_HOST ||
    !process.env.SMTP_USER ||
    !process.env.SMTP_APP_PASSWORD ||
    !process.env.SMTP_FROM_EMAIL
  )
    throw Error(
      "Configure SMTP first. Recovery does not bypass email verification.",
    );
  const secure = process.env.SMTP_SECURE === "true",
    transport = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure,
      requireTLS: !secure,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_APP_PASSWORD,
      },
      tls: { minVersion: "TLSv1.2", rejectUnauthorized: true },
      logger: false,
      debug: false,
      connectionTimeout: 10000,
    });
  await transport.verify();
  transport.close();
  await m.connect(process.env.MONGODB_URI, { dbName: "shenario" });
  const user = await m.connection
    .collection("users")
    .findOne({
      email: email.trim().toLowerCase(),
      role: { $in: ["SUPER_ADMIN", "ADMIN"] },
    });
  if (!user) throw Error("Authorised administrator not found.");
  const id = String(user._id),
    key = crypto
      .createHmac("sha256", process.env.OTP_SECRET || process.env.JWT_SECRET)
      .update("email:" + user.email)
      .digest("hex");
  await m.connection
    .collection("otp_challenges")
    .updateMany(
      {
        userId: id,
        status: { $in: ["sent", "pending", "locked", "delivery_failed"] },
      },
      { $set: { status: "cancelled" } },
    );
  await m.connection.collection("otp_controls").deleteOne({ _id: key });
  await m.connection.collection("sessions").deleteMany({ userId: id });
  await m.connection.collection("staff_presence").deleteOne({ staffId: id });
  await m.connection
    .collection("auth_audit")
    .insertOne({
      action: "operator_auth_recovery",
      actor: id,
      createdAt: new Date(),
      expiresAt: new Date(Date.now() + 30 * 86400000),
    });
  console.log(
    "SMTP connection verified; stale challenges and sessions revoked. Sign in through the website and complete a fresh email code. No OTP bypass was enabled.",
  );
})()
  .catch(() => {
    console.error(
      "Recovery could not complete. Check the private SMTP settings, database access and administrator email. No OTP bypass was enabled.",
    );
    process.exitCode = 1;
  })
  .finally(() => m.disconnect());
