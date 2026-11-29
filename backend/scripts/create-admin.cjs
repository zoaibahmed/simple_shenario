require("dotenv").config();
const mongoose = require("mongoose"),
  bcrypt = require("bcrypt");
(async () => {
  const email = process.env.INITIAL_ADMIN_EMAIL,
    password = process.env.INITIAL_ADMIN_PASSWORD;
  if (!email || !password || password.length < 16)
    throw Error(
      "Set INITIAL_ADMIN_EMAIL and a password of at least 16 characters in the local environment.",
    );
  await mongoose.connect(process.env.MONGODB_URI, { dbName: "shenario" });
  const users = mongoose.connection.collection("users");
  if (await users.findOne({ role: { $in: ["ADMIN", "SUPER_ADMIN"] } }))
    throw Error("Initial administrator already exists. Use staff management.");
  if (await users.findOne({ email: email.toLowerCase() }))
    throw Error("Email already belongs to an existing account.");
  await users.insertOne({
    email: email.toLowerCase(),
    password: await bcrypt.hash(password, 12),
    name: "Store administrator",
    role: "SUPER_ADMIN",
    createdAt: new Date(),
  });
  console.log(
    "Initial administrator created. Remove setup credentials from your environment.",
  );
})()
  .catch(() => {
    console.error(
      "Administrator setup failed. Check local configuration or existing administrator.",
    );
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
