const {testKey,stripeRequest}=require('../shared/checkout.cjs');
module.exports=async(context,req)=>{
  const reply=(status,body)=>context.res={status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'},body};
  const key=process.env.STRIPE_TEST_SECRET_KEY;
  if(!testKey(key)) return reply(503,{error:'Test checkout is not configured.'});
  if(!/^cs_test_[A-Za-z0-9]{10,200}$/.test(req.query.session_id||'')) return reply(400,{error:'Invalid test session.'});
  try {
    const data=await stripeRequest('checkout/sessions/'+encodeURIComponent(req.query.session_id),key);
    if(data.livemode!==false || data.metadata?.store!=='ladybug-test') return reply(404,{error:'Test session not found.'});
    reply(200,{paid:data.payment_status==='paid',test:true});
  } catch { reply(502,{error:'Unable to verify this test payment. Check Stripe before retrying.'}); }
};
