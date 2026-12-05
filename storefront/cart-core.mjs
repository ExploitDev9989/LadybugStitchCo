export const cartKey='ladybug-cart-v1';
export function normalizeCart(raw,catalog){
  if(!Array.isArray(raw))return [];
  return raw.slice(0,100).flatMap(row=>{
    if(!row||typeof row!=='object')return [];
    const p=catalog.find(p=>p.id===row.productId);
    const v=p?.variants.find(v=>v.id===row.variantId&&v.available);
    if(!v||!Number.isInteger(row.quantity)||row.quantity<1)return [];
    return [{productId:p.id,variantId:v.id,quantity:Math.min(row.quantity,99),notes:typeof row.notes==='string'?row.notes.slice(0,500):''}];
  });
}
export function subtotal(cart,catalog){return cart.reduce((total,row)=>total+catalog.find(p=>p.id===row.productId).variants.find(v=>v.id===row.variantId).price*row.quantity,0)}
export function addItem(cart,item){
  const previous=cart.find(r=>r.productId===item.productId&&r.variantId===item.variantId&&r.notes===item.notes);
  if(previous)previous.quantity=Math.min(99,previous.quantity+item.quantity);else cart.push(item);
  return cart;
}
