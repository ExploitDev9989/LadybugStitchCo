const {test}=require('node:test');
const assert=require('node:assert/strict');
const {buildSession,testKey}=require('../api/shared/checkout.cjs');
const catalog=[{id:'shirt',name:'Shirt',variants:[{id:'small',available:true,price:3500,options:{Size:'Small'}},{id:'sold',available:false,price:3500,options:{}}]}];
const body=()=>({requestId:'11111111-1111-4111-8111-111111111111',items:[{productId:'shirt',variantId:'small',quantity:2,notes:'Kim'}]});
test('checkout ignores client prices and preserves personalization',()=>{const b=body();b.items[0].price=1;const {params}=buildSession(b,catalog);assert.equal(params.get('line_items[0][price_data][unit_amount]'),'3500');assert.equal(params.get('metadata[notes_0]'),'Kim');assert.equal(params.get('line_items[0][quantity]'),'2');});
test('rejects invalid quantities, unknown and unavailable variants',()=>{for(const patch of [{quantity:0},{quantity:100},{quantity:1.5},{variantId:'sold'},{productId:'fake'},{notes:'x'.repeat(501)}]){const b=body();Object.assign(b.items[0],patch);assert.throws(()=>buildSession(b,catalog));}});
test('rejects empty and oversized carts',()=>{assert.throws(()=>buildSession({...body(),items:[]},catalog));assert.throws(()=>buildSession({...body(),items:Array(21).fill(body().items[0])},catalog));});
test('idempotency is stable for retries and changes with cart',()=>{const b=body(),first=buildSession(b,catalog).idempotencyKey;assert.equal(first,buildSession(b,catalog).idempotencyKey);b.items[0].notes='Ana';assert.notEqual(first,buildSession(b,catalog).idempotencyKey);});
test('live keys cannot enable this test integration',()=>{assert.equal(testKey('rk_live_example'),false);assert.equal(testKey('sk_test_example'),true);assert.equal(testKey('rk_test_example'),true);assert.equal(testKey(),false);});

const {liveConfig}=require('../api/shared/checkout.cjs');
test('live checkout requires live credentials and confirmed tax setup',()=>{
 assert.throws(()=>liveConfig({CHECKOUT_MODE:'live',STRIPE_LIVE_SECRET_KEY:'sk_test_example',STRIPE_TAX_READY:'true'}));
 assert.throws(()=>liveConfig({CHECKOUT_MODE:'live',STRIPE_LIVE_SECRET_KEY:'rk_live_example'}));
 assert.equal(liveConfig({CHECKOUT_MODE:'live',STRIPE_LIVE_SECRET_KEY:'rk_live_example',STRIPE_TAX_READY:'true'}).live,true);
});
test('live checkout charges one $15 US shipping rate, adds tax, and retains payment order details',()=>{
 const {params}=buildSession(body(),catalog,{live:true});
 assert.equal(params.get('shipping_options[0][shipping_rate_data][fixed_amount][amount]'),'1500');
 assert.equal(params.get('shipping_address_collection[allowed_countries][0]'),'US');
 assert.equal(params.get('automatic_tax[enabled]'),'true');
 assert.equal(params.get('payment_intent_data[metadata][notes_0]'),'Kim');
 assert.equal(params.get('metadata[store]'),'ladybug-live');
 assert.equal(params.get('allowed_payment_method_types[0]'),'card');
});
