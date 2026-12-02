import { Schema } from "mongoose";
export const ProductSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 200 },
    slug: {
      type: String,
      required: true,
      unique: true,
      match: /^[a-z0-9-]{1,160}$/,
    },
    sku: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      maxlength: 100,
    },
    legacyId: { type: String },
    deletedAt: { type: Date },
    description: { type: String, default: "", maxlength: 10000 },
    weightGrams: { type: Number, min: 1, max: 1000000, validate: (value: number|null) => value === null || Number.isInteger(value) },
    image: { type: String, default: "", maxlength: 2000 },
    pricePence: {
      type: Number,
      required: true,
      min: 0,
      validate: Number.isInteger,
    },
    stock: { type: Number, default: 0, min: 0, validate: Number.isInteger },
    reserved: { type: Number, default: 0, min: 0, validate: Number.isInteger },
    stockByLocation: { type: Map, of: Number, default: undefined },
    status: {
      type: String,
      enum: ["draft", "published", "archived"],
      default: "draft",
    },
  },
  { timestamps: true, collection: "products" },
);
