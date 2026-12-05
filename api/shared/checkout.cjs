const crypto = require('node:crypto');
const SITE = 'https://icy-plant-0e2809a10.6.azurestaticapps.net';
function testKey(key) { return /^(sk|rk)_test_[A-Za-z0-9]+$/.test(key || ''); }
function buildSession(body, catalog) {
  if (!body || !Array.isArray(body.items) || body.items.length < 1 || body.items.length > 20) throw Error('Choose between 1 and 20 cart items.');
  if (!/^[0-9a-f-]{36}$/i.test(body.requestId || '')) throw Error('Refresh the cart and try again.');
  const params = new URLSearchParams({mode:'payment',success_url:SITE+'/cart?session_id={CHECKOUT_SESSION_ID}',cancel_url:SITE+'/cart?checkout=cancelled','allowed_payment_method_types[0]':'card','shipping_address_collection[allowed_countries][0]':'US','custom_text[submit][message]':'TEST ONLY: no real payment or order. Shipping and tax are not configured for launch.'});
  body.items.forEach((row,i)=>{
    const product = catalog.find(p=>p.id===row?.productId);
    const variant = product?.variants.find(v=>v.id===row?.variantId && v.available);
    if (!variant || !Number.isInteger(row.quantity) || row.quantity<1 || row.quantity>99) throw Error('An item is unavailable or has an invalid quantity. Please update your cart.');
    if (!Number.isSafeInteger(variant.price) || variant.price<50) throw Error('An item price is unavailable.');
    if (typeof row.notes !== 'string' || row.notes.length>500) throw Error('Personalization must be 500 characters or fewer.');
    const prefix = `line_items[${i}]`;
    const label = [product.name,...Object.values(variant.options)].join(' / ').slice(0,250);
    params.set(`${prefix}[quantity]`,String(row.quantity));
    params.set(`${prefix}[price_data][currency]`,'usd');
    params.set(`${prefix}[price_data][unit_amount]`,String(variant.price));
    params.set(`${prefix}[price_data][product_data][name]`,label);
    params.set(`${prefix}[price_data][product_data][metadata][productId]`,product.id);
    params.set(`${prefix}[price_data][product_data][metadata][variantId]`,variant.id);
    if(row.notes.trim()) params.set(`${prefix}[price_data][product_data][description]`,'Personalization: '+row.notes.trim());
    params.set(`metadata[item_${i}]`,JSON.stringify({productId:product.id,variantId:variant.id,quantity:row.quantity}));
    params.set(`metadata[notes_${i}]`,row.notes.trim());
  });
  params.set('metadata[store]','ladybug-test');
  return {params,idempotencyKey:'ladybug-'+crypto.createHash('sha256').update(body.requestId+params.toString()).digest('hex')};
}
async function stripeRequest(path,key,options={}) {
  const response=await fetch('https://api.stripe.com/v1/'+path,{...options,headers:{Authorization:'Bearer '+key,'Stripe-Version':'2026-11-18.endive',...options.headers},signal:AbortSignal.timeout(15000)});
  const data=await response.json();
  if(!response.ok) throw Error('Stripe request failed');
  return data;
}
module.exports={SITE,testKey,buildSession,stripeRequest};
