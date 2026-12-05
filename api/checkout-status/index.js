const {liveConfig,stripeRequest}=require('../shared/checkout.cjs');
module.exports=async(context,req)=>{
  const reply=(status,body)=>context.res={status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'},body};
  let config;try{config=liveConfig()}catch{return reply(503,{error:'Checkout is unavailable.'})}
  const {key}=config;
  if(!/^cs_(test|live)_[A-Za-z0-9]{10,200}$/.test(req.query.session_id||'')) return reply(400,{error:'Invalid session.'});
  try {
    const data=await stripeRequest('checkout/sessions/'+encodeURIComponent(req.query.session_id),key);
    if(data.livemode!==config.live || data.metadata?.store!==(config.live?'ladybug-live':'ladybug-test')) return reply(404,{error:'Session not found.'});
    reply(200,{paid:data.payment_status==='paid',test:!config.live});
  } catch { reply(502,{error:'Unable to verify this payment. Check Stripe before retrying.'}); }
};
