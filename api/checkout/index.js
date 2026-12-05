const {SITE,liveConfig,buildSession,stripeRequest}=require('../shared/checkout.cjs');
const catalog=require('../catalog.json');
module.exports=async(context,req)=>{
  const reply=(status,body)=>context.res={status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'},body};
  if(req.headers.origin!==SITE) return reply(403,{error:'Please start checkout from our store.'});
  let config;try{config=liveConfig()}catch{return reply(503,{error:'Checkout is temporarily unavailable. No payment was taken.'})}
  const {key}=config;
  if(JSON.stringify(req.body||{}).length>20000) return reply(400,{error:'Cart is too large.'});
  let session;
  try { session=buildSession(req.body,catalog,config); } catch(e) { return reply(400,{error:e.message}); }
  try {
    const data=await stripeRequest('checkout/sessions',key,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded','Idempotency-Key':session.idempotencyKey},body:session.params.toString()});
    if(data.livemode!==config.live || !data.url?.startsWith('https://checkout.stripe.com/')) throw Error('Unexpected checkout mode');
    reply(200,{url:data.url});
  } catch { reply(502,{error:'Stripe checkout could not open. Please try again.'}); }
};
