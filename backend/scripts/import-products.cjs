require("dotenv").config();
const m = require("mongoose");
(async () => {
  await m.connect(process.env.MONGODB_URI, { dbName: "shenario" });
  for (const p of [
    {
      legacyId: "serum",
      slug: "lumiclear-target-serum",
      name: "Lumiclear Target Serum",
      sku: "SH-LUM-SERUM",
      pricePence: 2600,
      image: "/assets/serum-main.jpeg",
    },
    {
      legacyId: "cream",
      slug: "lumiclear-radiance-cream",
      name: "Lumiclear Radiance Cream",
      sku: "SH-LUM-CREAM",
      pricePence: 3600,
      image: "/assets/cream-main.jpeg",
    },
  ])
    await m.connection
      .collection("products")
      .updateOne(
        { slug: p.slug },
        {
          $setOnInsert: {
            ...p,
            status: "published",
            stock: 0,
            reserved: 0,
            createdAt: new Date(),
          },
        },
        { upsert: true },
      );
  console.log("Official products imported with zero stock.");
})()
  .catch(() => {
    console.error("Import failed");
    process.exitCode = 1;
  })
  .finally(() => m.disconnect());
