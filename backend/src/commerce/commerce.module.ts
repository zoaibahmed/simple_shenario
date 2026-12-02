import { BagService } from "./bag.service";
import {EditorialController,PublicEditorialController} from './editorial.controller';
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
import { StoreSettingsController } from './store-settings.controller';
import { StoreSettingsService } from './store-settings.service';
import { ReturnsController } from './returns.controller';
import { OrderNotifications } from './order-notifications.service';
import { CheckoutAccessGuard } from './checkout-access.guard';
import { StorePolicyController } from './store-policy.controller';
@Module({
  imports: [
    MongooseModule.forFeature([{ name: "Product", schema: ProductSchema }]),
  ],
  controllers: [
    EditorialController,
    PublicEditorialController,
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
    StoreSettingsController,
    ReturnsController,
    StorePolicyController,
  ],
  providers: [CommerceService, SandboxPaymentAdapter, BagService, OrderManagementService, CheckoutPolicyService, StoreSettingsService, OrderNotifications, CheckoutAccessGuard],
})
export class CommerceModule {}
