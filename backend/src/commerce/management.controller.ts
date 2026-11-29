import { ApiBearerAuth } from "@nestjs/swagger";
import {
  Body,
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Query,
  Req,
  UseGuards,
  ForbiddenException,
  BadRequestException,
} from "@nestjs/common";
import { InjectConnection } from "@nestjs/mongoose";
import { Connection, Types } from "mongoose";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { OrderManagementService } from "./order-management.service";
const collections = [
  "promotions",
  "announcements",
  "shipping",
  "reviews",
  "media",
  "comparisons",
  "settings",
];
@Controller()
export class PublishedContentController {
  constructor(@InjectConnection() private db: Connection) {}
  @Get("content/:kind") async content(@Param("kind") kind: string) {
    if (!collections.includes(kind) || kind === "settings")
      throw new BadRequestException();
    const now = new Date();
    return {
      items: await this.db
        .collection(kind)
        .find(
          {
            status: "approved",
            ...(kind === "promotions"
              ? { startsAt: { $lte: now }, endsAt: { $gte: now } }
              : {}),
          },
          {
            projection: { consentRecord: 0, evidenceRecord: 0, submittedBy: 0 },
          },
        )
        .sort({ position: 1 })
        .limit(25)
        .toArray(),
    };
  }
}
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("submissions")
export class CustomerSubmissionController {
  constructor(@InjectConnection() private db: Connection) {}
  @Post() async submit(
    @Req() request: any,
    @Body()
    body: {
      kind: string;
      productId: string;
      text?: string;
      image?: string;
      video?: string;
      before?: string;
      after?: string;
      consent: boolean;
    },
  ) {
    if (
      !["reviews", "media", "comparisons"].includes(body.kind) ||
      body.consent !== true ||
      typeof body.productId !== "string"
    )
      throw new BadRequestException("Product and publication consent required");
    for (const field of ["image", "video", "before", "after"] as const)
      if (
        body[field] &&
        !/^https:\/\//.test(String(body[field])) &&
        !(
          process.env.NODE_ENV !== "production" &&
          String(body[field]).startsWith(
            (process.env.API_PUBLIC_URL || "http://localhost:4000") +
              "/api/v1/customer-assets/",
          )
        )
      )
        throw new BadRequestException("HTTPS media URLs required");
    if (body.text && body.text.length > 5000)
      throw new BadRequestException("Text too long");
    for (const field of ["image", "video", "before", "after"] as const) {
      const url = String(body[field] || "");
      if (url.includes("/customer-assets/")) {
        const id = url.split("/").pop() || "";
        if (
          !Types.ObjectId.isValid(id) ||
          !(await this.db.collection("customer_uploads.files").findOne({
            _id: new Types.ObjectId(id),
            "metadata.owner": request.user.sub,
          }))
        )
          throw new ForbiddenException(
            "Use media uploaded by your own account",
          );
      }
    }
    const profile = await this.db
      .collection("users")
      .findOne({ _id: new Types.ObjectId(request.user.sub) });
    const record = {
      name: profile?.name || "Customer contribution",
      productId: body.productId,
      text: body.text || "",
      caption: body.text || "",
      image: body.image || "",
      video: body.video || "",
      before: body.before || "",
      after: body.after || "",
      status: "draft",
      submittedBy: request.user.sub,
      consentRecord:
        "Submitted with explicit publication consent at " +
        new Date().toISOString(),
      claimsApproved: false,
      evidenceRecord: "",
      createdAt: new Date(),
    };
    await this.db.collection(body.kind).insertOne(record);
    return { status: "awaiting_review" };
  }
}
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("admin/manage")
export class ManagementController {
  constructor(@InjectConnection() private db: Connection, private orders: OrderManagementService) {}
  permit(request: any, kind?: string) {
    const role = request.user.role;
    if (["ADMIN", "SUPER_ADMIN"].includes(role)) return;
    const scope: Record<string, string[]> = {
      STORE_MANAGER: [
        "promotions",
        "announcements",
        "shipping",
        "reviews",
        "media",
        "comparisons",
        "orders",
        "users",
        "enquiries",
        "subscribers",
        "conversations",
      ],
      ORDER_MANAGER: ["orders"],
      CONTENT_MANAGER: ["media", "comparisons", "reviews", "announcements"],
      CUSTOMER_SUPPORT: ["enquiries", "conversations", "users"],
    };
    if (!kind || !scope[role]?.includes(kind)) throw new ForbiddenException();
  }

  @Get(":kind") async list(
    @Req() req: any,
    @Param("kind") kind: string,
    @Query("page") page: string,
    @Query("q") search: string,
    @Query("status") status: string,
  ) {
    this.permit(req, kind);
    if (
      req.user.role === "CONTENT_MANAGER" &&
      !["media", "comparisons", "reviews", "announcements"].includes(kind)
    )
      throw new ForbiddenException();
    if (
      !collections.includes(kind) &&
      ![
        "orders",
        "users",
        "enquiries",
        "subscribers",
        "conversations",
        "audit_logs",
      ].includes(kind)
    )
      throw new BadRequestException();
    const n = Math.max(1, Math.min(100000, Math.floor(Number(page) || 1)));
    const baseFilter: any = kind === "users" ? { role: "CUSTOMER" } : {};
    const filter: any = { ...baseFilter };
    if ((search !== undefined && typeof search !== 'string') || (status !== undefined && typeof status !== 'string')) throw new BadRequestException('Use one search and status value.');
    if(status)filter.status=String(status).slice(0,50);
    if(search?.trim()){
      const pattern=search.trim().slice(0,150).replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
      filter.$or=['name','email','reference','subject','contact','text','action','code','caption','sku'].map(key=>({[key]:{$regex:pattern,$options:'i'}}));
    }
    return {
      items: await this.db
        .collection(kind)
        .find(filter, {
          projection: { password: 0, tokenHash: 0, unsubscribeHash: 0 },
        })
        .sort({ createdAt: -1 })
        .skip((n - 1) * 25)
        .limit(25)
        .toArray(),
      total: await this.db
        .collection(kind)
        .countDocuments(filter),
      unfilteredTotal: await this.db.collection(kind).countDocuments(baseFilter),
      page: n,
    };
  }
  @Post(":kind") create(
    @Req() req: any,
    @Param("kind") kind: string,
    @Body() body: Record<string, unknown>,
  ) {
    return this.save(req, kind, body);
  }
  @Patch(":kind/:id") update(
    @Req() req: any,
    @Param("kind") kind: string,
    @Param("id") id: string,
    @Body() body: Record<string, unknown>,
  ) {
    return this.save(req, kind, body, id);
  }
  async save(
    req: any,
    kind: string,
    body: Record<string, unknown>,
    id?: string,
  ) {
    this.permit(req, kind);
    if(kind === "orders") {
      if(!id) throw new BadRequestException("Use checkout to create an order");
      return this.orders.update(id, body, req.user.sub);
    }
    if (
      !collections.includes(kind) &&
      kind !== "enquiries" &&
      kind !== "orders"
    )
      throw new BadRequestException();
    if (!id && !collections.includes(kind))
      throw new BadRequestException("Use the dedicated creation workflow");
    const allowed = [
      "name",
      "status",
      "code",
      "text",
      "url",
      "image",
      "video",
      "before",
      "after",
      "caption",
      "consentRecord",
      "evidenceRecord",
      "claimsApproved",
      "productId",
      "amountPence",
      "discountPercent",
      "minimumPence",
      "countries",
      "startsAt",
      "endsAt",
      "position",
      "notes",
      "trackingReference",
      "trackingUrl",
    ];
    if (Object.keys(body).some((key) => !allowed.includes(key)))
      throw new BadRequestException("Unsupported field");
    for (const value of Object.values(body))
      if (value !== null && typeof value === "object")
        throw new BadRequestException("Only simple values are accepted");
    for (const key of ["amountPence", "minimumPence", "position"])
      if (
        body[key] !== undefined &&
        (!Number.isInteger(body[key]) || Number(body[key]) < 0)
      )
        throw new BadRequestException("Enter a non-negative whole number");
    if (
      body.discountPercent !== undefined &&
      (!Number.isFinite(body.discountPercent) ||
        Number(body.discountPercent) < 0 ||
        Number(body.discountPercent) > 100)
    )
      throw new BadRequestException("Invalid discount");
    for (const key of ["startsAt", "endsAt"])
      if (body[key]) {
        const date = new Date(String(body[key]));
        if (Number.isNaN(+date)) throw new BadRequestException("Invalid date");
        body[key] = date;
      }
    if (id && !Types.ObjectId.isValid(id)) throw new BadRequestException();
    const existing = id
      ? await this.db.collection(kind).findOne({ _id: new Types.ObjectId(id) })
      : null;
    const merged = { ...existing, ...body };
    for (const key of [
      "url",
      "image",
      "video",
      "before",
      "after",
      "trackingUrl",
    ])
      if (
        body[key] &&
        !/^(https:\/\/|\/(?!\/))/.test(String(body[key])) &&
        !(
          process.env.NODE_ENV !== "production" &&
          String(body[key]).startsWith(
            (process.env.API_PUBLIC_URL || "http://localhost:4000") +
              "/api/v1/customer-assets/",
          )
        )
      )
        throw new BadRequestException("Use a local path or HTTPS URL");
    if (
      merged.status === "approved" &&
      ["media", "comparisons", "reviews"].includes(kind) &&
      (!merged.consentRecord ||
        !merged.evidenceRecord ||
        merged.claimsApproved !== true)
    )
      throw new BadRequestException(
        "Consent, evidence and claims approval are required",
      );
    if (
      kind === "orders" &&
      body.status &&
      !["pending", "processing", "fulfilled", "cancelled"].includes(
        String(body.status),
      )
    )
      throw new BadRequestException("Invalid order status");
    if (
      kind === "orders" &&
      body.status === "fulfilled" &&
      existing?.paymentStatus !== "sandbox_confirmed" &&
      existing?.paymentStatus !== "paid"
    )
      throw new BadRequestException(
        "Payment must be confirmed before fulfilment",
      );
    if (kind === "orders" && body.status === "cancelled") {
      if (existing?.sandbox !== true)
        throw new BadRequestException(
          "Live cancellations require the payment-provider workflow",
        );
      const session = await this.db.startSession();
      try {
        await session.withTransaction(async () => {
          const result = await this.db.collection("orders").findOneAndUpdate(
            {
              _id: new Types.ObjectId(id),
              status: { $in: ["pending", "processing"] },
            },
            { $set: { status: "cancelled", cancelledAt: new Date() } },
            { session, returnDocument: "before" },
          );
          if (!result.value) {
            const current = await this.db
              .collection("orders")
              .findOne({ _id: new Types.ObjectId(id) }, { session });
            if (current?.status === "cancelled") return;
            throw new BadRequestException("This order cannot be cancelled");
          }
          for (const line of result.value.lines) {
            await this.db
              .collection("products")
              .updateOne(
                { _id: new Types.ObjectId(line.productId) },
                { $inc: { stock: line.qty } },
                { session },
              );
            await this.db.collection("inventory_events").insertOne(
              {
                productId: line.productId,
                delta: line.qty,
                reason: "sandbox cancellation",
                createdAt: new Date(),
              },
              { session },
            );
          }
        });
        return { status: "cancelled" };
      } finally {
        await session.endSession();
      }
    }
    if (
      kind === "promotions" &&
      merged.status === "approved" &&
      (!merged.name ||
        !merged.text ||
        !merged.startsAt ||
        !merged.endsAt ||
        +new Date(merged.endsAt) <= +new Date(merged.startsAt))
    )
      throw new BadRequestException(
        "Approved promotions require a name, message and valid start/end dates",
      );
    if (kind === "orders" && body.status && body.status !== existing?.status) {
      const transitions: Record<string, string[]> = {
        pending: ["processing", "cancelled"],
        processing: ["fulfilled", "cancelled"],
        fulfilled: [],
        cancelled: [],
      };
      if (!transitions[String(existing?.status)]?.includes(String(body.status)))
        throw new BadRequestException(
          "This order status cannot be changed in that sequence",
        );
    }
    const changes: Record<string, unknown> = { ...body, updatedAt: new Date() };
    if (
      ["media", "comparisons", "reviews"].includes(kind) &&
      ["approved", "rejected"].includes(String(body.status)) &&
      existing?.status !== body.status
    )
      changes.reviewedAt = new Date();
    if (
      kind === "enquiries" &&
      body.status === "resolved" &&
      existing?.status !== "resolved"
    )
      changes.resolvedAt = new Date();
    let result;
    if (id) {
      await this.db
        .collection(kind)
        .updateOne({ _id: new Types.ObjectId(id) }, { $set: changes });
      result = { id };
    } else {
      result = await this.db.collection(kind).insertOne({
        ...changes,
        status: body.status || "draft",
        createdAt: new Date(),
      });
    }
    await this.db.collection("audit_logs").insertOne({
      actor: req.user.sub,
      action: id ? "update" : "create",
      kind,
      recordId: id || String(result.insertedId),
      createdAt: new Date(),
    });
    return { status: "saved", ...result };
  }
}
