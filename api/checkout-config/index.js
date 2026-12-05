const {liveConfig}=require('../shared/checkout.cjs');
module.exports=async(context)=>{let enabled=false,live=false;try{const config=liveConfig();enabled=true;live=config.live}catch{}context.res={status:200,headers:{'Content-Type':'application/json','Cache-Control':'no-store'},body:{enabled,live,shipping:1500}};};
