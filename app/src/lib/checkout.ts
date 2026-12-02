export const deliveryCountries=[['GB','United Kingdom'],['BD','Bangladesh'],['IE','Ireland'],['FR','France'],['DE','Germany'],['NL','Netherlands'],['ES','Spain'],['IT','Italy'],['BE','Belgium'],['SE','Sweden'],['DK','Denmark'],['NO','Norway'],['CH','Switzerland'],['US','United States'],['CA','Canada'],['AU','Australia'],['NZ','New Zealand'],['KR','South Korea'],['JP','Japan'],['SG','Singapore'],['AE','United Arab Emirates'],['SA','Saudi Arabia'],['PK','Pakistan']] as const;
export type DeliveryDetails={email:string;name:string;line1:string;line2:string;city:string;postalCode:string;country:string;phone:string};
export function validateDelivery(details:DeliveryDetails){
  const errors:Partial<Record<keyof DeliveryDetails,string>>={};
  for(const key of ['email','name','line1','city','postalCode','country'] as const)if(!details[key].trim())errors[key]=({email:'Enter your contact email.',name:'Enter the recipientâ€™s full name.',line1:'Enter your street address.',city:'Enter your town or city.',postalCode:'Enter your postcode or postal code.',country:'Choose a delivery country.'})[key];
  if(details.email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(details.email.trim()))errors.email='Enter a valid email address.';
  for(const key of Object.keys(details) as (keyof DeliveryDetails)[])if(details[key].length>(key==='email'?254:200))errors[key]='Please shorten this field.';
  if(details.country&&!/^[A-Z]{2}$/.test(details.country))errors.country='Choose a valid delivery country.';
  return errors;
}
export type CheckoutQuote={lines:{productId:string;name:string;qty:number;pricePence:number}[];subtotalPence:number;discountPence:number;shippingPence:number;paymentFeePence:number;taxPence:number;taxConfigured:boolean;totalPence:number;shippingMethod:string;shippingDescription:string;deliveryMethods:{id:string;name:string;amountPence:number;sandbox:boolean;estimate?:string}[];paymentMethods:{card:{enabled:boolean;reason:string};sandbox:{enabled:boolean};cod:{enabled:boolean;eligible:boolean;reason:string;feePence:number}};canPlace:boolean;sandbox:boolean};
export type AcceptedOrder={reference:string;totalPence:number;paymentStatus:string;paymentMethod:string;sandbox:boolean};
