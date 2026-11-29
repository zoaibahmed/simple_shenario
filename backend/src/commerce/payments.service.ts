import { Injectable, ForbiddenException, BadRequestException } from "@nestjs/common";
export interface PaymentConfirmation {
  provider: string;
  status: "sandbox_confirmed" | "pending";
  method?: "sandbox" | "CASH_ON_DELIVERY";
  amountPence: number;
  live: false;
}
export interface PaymentAdapter {
  confirm(amountPence: number): Promise<PaymentConfirmation>;
}
// Future integrations must use provider-owned fields/session tokens, never raw card data.
export interface HostedCardPaymentProvider {
  createHostedSession(orderReference:string,amountPence:number,currency:'GBP'):Promise<{sessionId:string;redirectUrl:string}>;
  verifyPaymentEvent(rawBody:Buffer,signature:string):Promise<{providerReference:string;orderReference:string;status:'paid'|'failed'|'refunded';amountPence:number}>;
}
@Injectable()
export class SandboxPaymentAdapter implements PaymentAdapter {
  async confirm(amountPence: number, token = "sandbox_success"): Promise<PaymentConfirmation> {
    if (process.env.ENABLE_SANDBOX_CHECKOUT !== "true")
      throw new ForbiddenException("Sandbox payment adapter is disabled");
    if(token === "sandbox_declined") throw new BadRequestException("Sandbox payment declined. Choose a successful test outcome or another method.");
    if(token !== "sandbox_success") throw new BadRequestException("Use a non-sensitive sandbox payment token");
    return {
      provider: "sandbox",
      status: "sandbox_confirmed",
      amountPence,
      live: false,
      method: "sandbox",
    };
  }
  async cashOnDelivery(amountPence:number):Promise<PaymentConfirmation>{
    if(process.env.ENABLE_SANDBOX_CHECKOUT!=="true")throw new ForbiddenException("Live COD has not been activated");
    return {provider:"cash_on_delivery",method:"CASH_ON_DELIVERY",status:"pending",amountPence,live:false};
  }
}
