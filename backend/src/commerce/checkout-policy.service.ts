import {Injectable,BadRequestException} from '@nestjs/common';
import {InjectConnection} from '@nestjs/mongoose';
import {Connection,ClientSession} from 'mongoose';
import {deliveryAmount,discountAmount} from './pricing';
export type CheckoutSelection={country?:string;discountCode?:string;shippingMethod?:string;paymentMethod?:string};
@Injectable()
export class CheckoutPolicyService{
  constructor(@InjectConnection()private db:Connection){}
  sandbox(){return process.env.ENABLE_SANDBOX_CHECKOUT==='true';}
  country(value:unknown){const code=String(value||'').trim().toUpperCase();if(!/^[A-Z]{2}$/.test(code))throw new BadRequestException('Choose a delivery country');return code==='UK'?'GB':code;}
  async settings(){const record=await this.db.collection<any>('commerce_settings').findOne({_id:'checkout'});return record?.cashOnDelivery||{enabled:false,countries:[],feePence:0,minimumPence:0,maximumPence:null};}
  async save(body:any,actor:string){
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
  async options(){return {sandbox:this.sandbox(),liveCardAvailable:false,cashOnDelivery:await this.settings(),provider:'unconfigured',currency:'GBP'};}
  async price(lines:any[],selection:CheckoutSelection,session?:ClientSession,strict=false){
    if(lines.some(line=>line.unavailable===true||(typeof line.available==='number'&&line.qty>line.available)))throw new BadRequestException('Availability changed. Please review your bag before continuing.');
    const country=this.country(selection.country),subtotalPence=lines.reduce((sum,line)=>sum+line.pricePence*line.qty,0);
    if(!Number.isSafeInteger(subtotalPence)||subtotalPence<0)throw new BadRequestException('Invalid basket total');
    const method=selection.paymentMethod||'sandbox';
    if(!['sandbox','sandbox_cod','card','CASH_ON_DELIVERY'].includes(method))throw new BadRequestException('Choose an available payment method');
    const cod=method==='sandbox_cod'||method==='CASH_ON_DELIVERY';
    const rules=await this.db.collection('shipping').find({status:'approved'},{session}).sort({createdAt:1,_id:1}).toArray();
    const deliveryMethods=rules.filter(rule=>String(rule.countries||'').split(',').map(value=>value.trim().toUpperCase().replace(/^UK$/,'GB')).includes(country)).map(rule=>({id:String(rule._id),name:String(rule.name||'Configured delivery'),amountPence:deliveryAmount(subtotalPence,Number(rule.amountPence||0),rule.minimumPence),sandbox:false}));
    if(!deliveryMethods.length&&this.sandbox())deliveryMethods.push({id:'sandbox',name:'Sandbox delivery — no live dispatch',amountPence:0,sandbox:true});
    const shipping=deliveryMethods.find(rule=>rule.id===selection.shippingMethod)||(!selection.shippingMethod?deliveryMethods[0]:undefined);
    if(selection.shippingMethod&&!shipping)throw new BadRequestException('Your delivery option changed. Choose an available method.');
    let discountPence=0;
    if(selection.discountCode?.trim()){
      const code=selection.discountCode.trim().slice(0,100).replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
      const promotion=await this.db.collection('promotions').findOne({code:{$regex:'^'+code+'$',$options:'i'},status:'approved',startsAt:{$lte:new Date()},endsAt:{$gte:new Date()}},{session});
      if(!promotion||subtotalPence<Number(promotion.minimumPence||0))throw new BadRequestException('This discount is not available for your selection');
      discountPence=discountAmount(subtotalPence,Number(promotion.discountPercent||0),Number(promotion.amountPence||0));
    }
    const record=await this.db.collection<any>('commerce_settings').findOne({_id:'checkout'},{session}),policy=record?.cashOnDelivery||{enabled:false,countries:[],minimumPence:0,maximumPence:null,feePence:0};
    const codEligible=this.sandbox()&&policy.enabled===true&&policy.countries.includes(country)&&subtotalPence-discountPence>=policy.minimumPence&&(policy.maximumPence===null||subtotalPence-discountPence<=policy.maximumPence)&&!!shipping;
    const codReason=!policy.enabled?'Cash on delivery has not been enabled.':!policy.countries.includes(country)?'Cash on delivery is not available for this destination.':!codEligible?'This order does not meet the configured COD limits.':'Development COD only; no live delivery or collection.';
    if(strict&&(!this.sandbox()||method==='card'))throw new BadRequestException('Live card payments are not connected. Use an available sandbox method.');
    if(strict&&!shipping)throw new BadRequestException('No approved delivery option is available for this destination');
    if(strict&&cod&&!codEligible)throw new BadRequestException(codReason);
    const paymentFeePence=cod&&codEligible?policy.feePence:0,shippingPence=shipping?.amountPence||0,taxPence=0;
    return {lines,subtotalPence,discountPence,shippingPence,paymentFeePence,taxPence,taxConfigured:false,totalPence:subtotalPence-discountPence+shippingPence+paymentFeePence+taxPence,shippingMethod:shipping?.id||'',shippingDescription:shipping?.name||'No delivery option available',deliveryMethods,country,currency:'GBP',sandbox:true,paymentMethods:{card:{enabled:false,reason:'Live card payments await an authorised provider.'},sandbox:{enabled:this.sandbox()},cod:{enabled:policy.enabled===true,eligible:codEligible,reason:codReason,feePence:policy.feePence}},canPlace:this.sandbox()&&!!shipping&&(!cod||codEligible)&&method!=='card'};
  }
}
