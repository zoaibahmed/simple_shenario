export type CartLine = {productId:string;qty:number}
export function normaliseCart(value:unknown,allowedIds:readonly string[]):CartLine[]{
  if(!Array.isArray(value))return []
  const result:CartLine[]=[]
  for(const line of value){if(!line||typeof line!=='object'||!allowedIds.includes(line.productId)||typeof line.qty!=='number'||!Number.isFinite(line.qty)||line.qty<1)continue;const qty=Math.min(99,Math.floor(line.qty)),existing=result.find(item=>item.productId===line.productId);if(existing)existing.qty=Math.min(99,existing.qty+qty);else result.push({productId:line.productId,qty})}
  return result
}
