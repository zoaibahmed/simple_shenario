import { BagService } from "./bag.service";
import { OrderManagementService } from "./order-management.service";
import { CheckoutPolicyService } from "./checkout-policy.service";
import { CheckoutSettingsController } from "./checkout-settings.controller";
import { OrderManagementController } from "./order-management.controller";
import { AnalyticsController } from "./analytics.controller";
import { CustomerAssetsController } from "./customer-assets.controller";
import { MongooseModule } from "@nestjs/mongoose";
import { ProductSchema } from "./product.schema";
import { SandboxPaymentAdapter } from "./payments.service";
import { UploadsController } from "./uploads.controller";
import {
  ManagementController,
  PublishedContentController,
  CustomerSubmissionController,
} from "./management.controller";
import { CheckoutController } from "./checkout.controller";
import { Module } from "@nestjs/common";
import { CommerceController, AdminController } from "./commerce.controller";
import { CommerceService } from "./commerce.service";
@Module({
  imports: [
    MongooseModule.forFeature([{ name: "Product", schema: ProductSchema }]),
  ],
  controllers: [
    OrderManagementController,
    CheckoutSettingsController,
    AnalyticsController,
    CommerceController,
    AdminController,
    CheckoutController,
    ManagementController,
    PublishedContentController,
    CustomerSubmissionController,
    UploadsController,
    CustomerAssetsController,
  ],
  providers: [CommerceService, SandboxPaymentAdapter, BagService, OrderManagementService, CheckoutPolicyService],
})
export class CommerceModule {}
