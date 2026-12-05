const crypto = require('node:crypto');
const SITE = 'https://icy-plant-0e2809a10.6.azurestaticapps.net';
function testKey(key) { return /^(sk|rk)_test_[A-Za-z0-9]+$/.test(key || ''); }
function liveConfig(env=process.env) {
  const live=env.CHECKOUT_MODE==='live';
  const key=live?env.STRIPE_LIVE_SECRET_KEY:env.STRIPE_TEST_SECRET_KEY;
  if(!(live?/^(sk|rk)_live_[A-Za-z0-9]+$/.test(key||''):testKey(key)))throw Error('Checkout is not configured.');
  if(live&&env.STRIPE_TAX_READY!=='true')throw Error('Tax setup is not complete.');
  return {live,key};
}
function buildSession(body, catalog, config={live:false}) {
  if (!body || !Array.isArray(body.items) || body.items.length < 1 || body.items.length > 20) throw Error('Choose between 1 and 20 cart items.');
  if (!/^[0-9a-f-]{36}$/i.test(body.requestId || '')) throw Error('Refresh the cart and try again.');
  const params = new URLSearchParams({mode:'payment',success_url:SITE+'/cart?session_id={CHECKOUT_SESSION_ID}',cancel_url:SITE+'/cart?checkout=cancelled','allowed_payment_method_types[0]':'card','shipping_address_collection[allowed_countries][0]':'US','custom_text[submit][message]':config.live?'Made to order. Please allow 7–14 business days for processing before shipping.':'TEST ONLY: no real payment or order.'});
  params.set('shipping_options[0][shipping_rate_data][display_name]','US shipping');
  params.set('shipping_options[0][shipping_rate_data][type]','fixed_amount');
  params.set('shipping_options[0][shipping_rate_data][fixed_amount][amount]','1500');
  params.set('shipping_options[0][shipping_rate_data][fixed_amount][currency]','usd');
  params.set('shipping_options[0][shipping_rate_data][tax_behavior]','exclusive');
  if(config.live)params.set('automatic_tax[enabled]','true');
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
    params.set(`${prefix}[price_data][tax_behavior]`,'exclusive');
    params.set(`${prefix}[price_data][unit_amount]`,String(variant.price));
    params.set(`${prefix}[price_data][product_data][name]`,label);
    params.set(`${prefix}[price_data][product_data][metadata][productId]`,product.id);
    params.set(`${prefix}[price_data][product_data][metadata][variantId]`,variant.id);
    if(row.notes.trim()) params.set(`${prefix}[price_data][product_data][description]`,'Personalization: '+row.notes.trim());
    params.set(`metadata[item_${i}]`,JSON.stringify({productId:product.id,variantId:variant.id,quantity:row.quantity}));
    params.set(`metadata[notes_${i}]`,row.notes.trim());
  });
  params.set('metadata[store]',config.live?'ladybug-live':'ladybug-test');
  params.set('payment_intent_data[description]','Ladybug Stitch Co. order');
  for(const [name,value] of [...params])if(name.startsWith('metadata['))params.set('payment_intent_data[metadata]'+name.slice(8),value);
  return {params,idempotencyKey:'ladybug-'+crypto.createHash('sha256').update(body.requestId+params.toString()).digest('hex')};
}
async function stripeRequest(path,key,options={}) {
  const response=await fetch('https://api.stripe.com/v1/'+path,{...options,headers:{Authorization:'Bearer '+key,'Stripe-Version':'2026-11-18.endive',...options.headers},signal:AbortSignal.timeout(15000)});
  const data=await response.json();
  if(!response.ok) throw Error('Stripe request failed');
  return data;
}
module.exports={SITE,testKey,liveConfig,buildSession,stripeRequest};
