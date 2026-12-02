import {Injectable,BadRequestException} from '@nestjs/common';
import {InjectConnection} from '@nestjs/mongoose';
import {Connection,ClientSession} from 'mongoose';
import {deliveryAmount,discountAmount} from './pricing';
import { StoreSettingsService } from './store-settings.service';
export type CheckoutSelection={country?:string;postalCode?:string;discountCode?:string;shippingMethod?:string;paymentMethod?:string};
@Injectable()
export class CheckoutPolicyService{
  constructor(@InjectConnection()private db:Connection, private readonly store: StoreSettingsService){}
  sandbox(){return process.env.ENABLE_SANDBOX_CHECKOUT==='true';}
  country(value:unknown){const code=String(value||'').trim().toUpperCase();if(!/^[A-Z]{2}$/.test(code))throw new BadRequestException('Choose a delivery country');return code==='UK'?'GB':code;}
  async settings(session?:ClientSession){
    const {value}=await this.store.get('payment',session);
    return {enabled:value.codEnabled,countries:value.countries,feePence:value.fee,minimumPence:value.minimum,maximumPence:value.maximum};
  }
  async save(body:any,actor:string){
    if((await this.store.get('payment')).revision)throw new BadRequestException('Use Store Settings to edit payment methods.');
    if(Object.keys(body).some(key=>!['enabled','countries','feePence','minimumPence','maximumPence'].includes(key))||typeof body.enabled!=='boolean'||!Array.isArray(body.countries)||body.countries.length>50)throw new BadRequestException('Check the payment configuration');
    const countries=[...new Set(body.countries.map((country:unknown)=>this.country(country)))];
    for(const key of ['feePence','minimumPence','maximumPence'])if(!(key==='maximumPence'&&body[key]===null)&&(!Number.isSafeInteger(body[key])||body[key]<0||body[key]>100000000))throw new BadRequestException('Enter valid non-negative payment amounts');
    if(body.maximumPence!==null&&body.maximumPence<body.minimumPence)throw new BadRequestException('Maximum order value must exceed the minimum');
    if(body.enabled&&!countries.length)throw new BadRequestException('Choose at least one eligible country before enabling COD');
    const policy={enabled:body.enabled,countries,feePence:body.feePence,minimumPence:body.minimumPence,maximumPence:body.maximumPence};
    await this.db.collection<any>('commerce_settings').updateOne({_id:'checkout'},{$set:{cashOnDelivery:policy,updatedAt:new Date(),updatedBy:actor}},{upsert:true});
    await this.db.collection('audit_logs').insertOne({actor,action:'checkout_configuration_updated',kind:'settings',createdAt:new Date()});
    return {cashOnDelivery:policy,sandboxOnly:true,liveCardAvailable:false};
  }
  async options(){
    const payment=await this.store.get('payment');
    const checkout=(await this.store.get('checkout')).value;
    const terms=checkout.requireTerms?await this.db.collection<any>('store_policies').findOne({_id:'terms'},{projection:{revision:1}}):null;
    return {sandbox:this.sandbox(),sandboxCard:this.sandbox()&&payment.value.sandboxCard,defaultMethod:payment.value.defaultMethod,displayFirst:payment.value.displayFirst,liveCardAvailable:false,cashOnDelivery:await this.settings(),checkout,termsRevision:terms?.revision??null,provider:'unconfigured',currency:'GBP'};
  }
  private shippingRules(session?:ClientSession) {
    return this.db.collection('shipping').find({status:'approved'},{session}).sort({createdAt:1,_id:1}).toArray();
  }
  private ruleServes(countries:unknown, country:string) {
    return String(countries ?? '').split(',').some(value => {
      const code = value.trim().toUpperCase();
      return (code === 'UK' ? 'GB' : code) === country;
    });
  }
  async deliveryAvailability() {
    const settings=await this.store.get('delivery');
    if(settings.revision)return {currency:'GBP',destinations:Object.fromEntries(['GB','BD'].map(country=>[country,settings.value.countries.some(code=>code===country)?settings.value.services.filter(service=>service.active&&service.country===country).map(service=>service.name):[]]))};
    const rules = await this.shippingRules();
    return {
      currency: 'GBP',
      destinations: Object.fromEntries(['GB', 'BD'].map(country => [
        country,
        rules.filter(rule => this.ruleServes(rule.countries, country)).map(rule => String(rule.name || 'Standard delivery')),
      ])),
    };
  }
  async price(lines:any[],selection:CheckoutSelection,session?:ClientSession,strict=false){
    if(!selection||typeof selection!=='object'||
      typeof selection.postalCode!=='undefined'&&(typeof selection.postalCode!=='string'||selection.postalCode.length>200)||
      typeof selection.discountCode!=='undefined'&&typeof selection.discountCode!=='string'||
      typeof selection.shippingMethod!=='undefined'&&typeof selection.shippingMethod!=='string')throw new BadRequestException('Review the delivery and payment selection.');
    if(lines.some(line=>line.unavailable===true||(typeof line.available==='number'&&line.qty>line.available)))throw new BadRequestException('Availability changed. Please review your bag before continuing.');
    const country=this.country(selection.country),subtotalPence=lines.reduce((sum,line)=>sum+line.pricePence*line.qty,0);
    if(!Number.isSafeInteger(subtotalPence)||subtotalPence<0)throw new BadRequestException('Invalid basket total');
    const method=selection.paymentMethod||'sandbox';
    if(!['sandbox','sandbox_cod','card','CASH_ON_DELIVERY'].includes(method))throw new BadRequestException('Choose an available payment method');
    const cod=method==='sandbox_cod'||method==='CASH_ON_DELIVERY';
    const delivery=await this.store.get('delivery',session);
    const weighed=lines.every(line=>Number.isSafeInteger(line.weightGrams)&&line.weightGrams>0);
    const weight=weighed?lines.reduce((total,line)=>total+line.weightGrams*line.qty,0):null;
    const postal=(selection.postalCode||'').replace(/\s/g,'').toUpperCase();
    const deliveryMethods: {id:string;name:string;amountPence:number;sandbox:boolean;estimate?:string}[] = [];
    if(delivery.revision){
      if(delivery.value.countries.some(code=>code===country))for(const service of delivery.value.services){
        if(!service.active||service.country!==country||subtotalPence<service.min||
          service.max!==null&&subtotalPence>service.max||service.prefixes.length&&!service.prefixes.some(prefix=>postal.startsWith(prefix)))continue;
        if(service.minGrams!=null&&(weight===null||weight<service.minGrams)||
          service.maxGrams!=null&&(weight===null||weight>service.maxGrams))continue;
        deliveryMethods.push({id:service.id,name:service.name,estimate:service.estimate,amountPence:(service.freeOver!==null&&subtotalPence>service.freeOver?0:service.rate)+service.fee,sandbox:false});
      }
    }else{
      const rules=await this.shippingRules(session);
      for(const rule of rules.filter(rule=>this.ruleServes(rule.countries,country))){
        deliveryMethods.push({id:String(rule._id),name:String(rule.name||'Configured delivery'),amountPence:deliveryAmount(subtotalPence,Number(rule.amountPence||0),rule.minimumPence),sandbox:false});
      }
      if(!deliveryMethods.length&&this.sandbox()&&country==='GB')deliveryMethods.push({id:'sandbox',name:'Sandbox delivery — no live dispatch',amountPence:0,sandbox:true});
    }
    const shipping=deliveryMethods.find(rule=>rule.id===selection.shippingMethod)||(!selection.shippingMethod?deliveryMethods[0]:undefined);
    if(selection.shippingMethod&&!shipping)throw new BadRequestException('Your delivery option changed. Choose an available method.');
    let discountPence=0;
    if(selection.discountCode?.trim()){
      if(!(await this.store.get('checkout',session)).value.discounts)throw new BadRequestException('Discount codes are currently disabled.');
      const code=selection.discountCode.trim().slice(0,100).replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
      const promotion=await this.db.collection('promotions').findOne({code:{$regex:'^'+code+'$',$options:'i'},status:'approved',startsAt:{$lte:new Date()},endsAt:{$gte:new Date()}},{session});
      if(!promotion||subtotalPence<Number(promotion.minimumPence||0))throw new BadRequestException('This discount is not available for your selection');
      discountPence=discountAmount(subtotalPence,Number(promotion.discountPercent||0),Number(promotion.amountPence||0));
    }
    const policy=await this.settings(session);
    const sandboxCard=this.sandbox()&&(await this.store.get('payment',session)).value.sandboxCard;
    const codEligible=this.sandbox()&&policy.enabled===true&&policy.countries.some(code=>code===country)&&subtotalPence-discountPence>=policy.minimumPence&&(policy.maximumPence===null||subtotalPence-discountPence<=policy.maximumPence)&&!!shipping;
    const codReason=!policy.enabled?'Cash on delivery has not been enabled.':!policy.countries.some(code=>code===country)?'Cash on delivery is not available for this destination.':!codEligible?'This order does not meet the configured COD limits.':'Development COD only; no live delivery or collection.';
    if(strict&&(!this.sandbox()||method==='card'))throw new BadRequestException('Live card payments are not connected. Use an available sandbox method.');
    if(strict&&method==='sandbox'&&!sandboxCard)throw new BadRequestException('Sandbox card testing is disabled.');
    if(strict&&!shipping)throw new BadRequestException('No approved delivery option is available for this destination');
    if(strict&&cod&&!codEligible)throw new BadRequestException(codReason);
    const paymentFeePence=cod&&codEligible?policy.feePence:0,shippingPence=shipping?.amountPence||0,taxPence=0;
    return {lines,subtotalPence,discountPence,shippingPence,paymentFeePence,taxPence,taxConfigured:false,totalPence:subtotalPence-discountPence+shippingPence+paymentFeePence+taxPence,shippingMethod:shipping?.id||'',shippingDescription:shipping?.name||'No delivery option available',deliveryMethods,country,currency:'GBP',sandbox:true,paymentMethods:{card:{enabled:false,reason:'Live card payments await an authorised provider.'},sandbox:{enabled:sandboxCard},cod:{enabled:policy.enabled===true,eligible:codEligible,reason:codReason,feePence:policy.feePence}},canPlace:!!shipping&&(cod?codEligible:method==='sandbox'&&sandboxCard)};
  }
}
