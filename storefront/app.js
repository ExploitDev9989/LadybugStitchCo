import {cartKey,normalizeCart,subtotal,addItem} from './cart-core.mjs';
const money=cents=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(cents/100);
const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let timer;
function notice(message){document.querySelector('#notice').textContent=message;clearTimeout(timer);timer=setTimeout(()=>document.querySelector('#notice').textContent='',4500)}
document.querySelector('.menu-toggle').addEventListener('click',e=>{const open=e.currentTarget.getAttribute('aria-expanded')!=='true';e.currentTarget.setAttribute('aria-expanded',String(open));document.querySelector('#navigation').classList.toggle('open',open)});
document.querySelector('#product-search')?.addEventListener('input',e=>{let count=0;document.querySelectorAll('.product-card').forEach(card=>{card.hidden=!card.querySelector('h2').textContent.toLowerCase().includes(e.target.value.trim().toLowerCase());if(!card.hidden)count++});document.querySelector('#result-count').textContent=`${count} product${count===1?'':'s'}`;document.querySelector('#no-results').hidden=count>0});
document.querySelector('#inquiry')?.addEventListener('submit',e=>{
 if(e.submitter?.value!=='download')return;
 e.preventDefault();
 const values=new FormData(e.currentTarget);
 const text=[...values].filter(([key])=>!key.startsWith('_')).map(([k,v])=>`${k}: ${v}`).join('\n\n');
 const url=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));
 const link=document.createElement('a');link.href=url;link.download='ladybug-custom-request.txt';link.click();
 setTimeout(()=>URL.revokeObjectURL(url),1000);
 document.querySelector('#form-status').textContent='Request downloaded. Use Submit request to send it to Ladybug Stitch Co.';
});
try{
 const response=await fetch('/catalog.json');if(!response.ok)throw Error('Catalog unavailable');const catalog=await response.json();
 let checkoutConfig={enabled:false,live:false};
 try{const settings=await fetch('/api/checkout-config');if(settings.ok)checkoutConfig=await settings.json()}catch{}
 const preview=document.querySelector('.preview');
 if(preview)preview.textContent=checkoutConfig.live?'Made to order · Please allow 7–14 business days for processing.':'Store preview · Real orders and payments are not enabled yet.';
 let raw=[];try{raw=JSON.parse(localStorage.getItem(cartKey)||'[]')}catch{}
 let cart=normalizeCart(raw,catalog);
 const badge=()=>document.querySelectorAll('[data-cart-count]').forEach(e=>e.textContent=cart.reduce((s,r)=>s+r.quantity,0));
 function save(){try{localStorage.setItem(cartKey,JSON.stringify(cart))}catch{notice('Your browser cannot save this cart. Keep this page open.')}badge()}
 badge();
 document.querySelector('#add-product')?.addEventListener('submit',e=>{e.preventDefault();const form=e.currentTarget,data=new FormData(form);const product=catalog.find(p=>p.id===form.dataset.product);const variant=product?.variants.find(v=>v.id===data.get('variant')&&v.available);const quantity=Number(data.get('quantity'));if(!variant||!Number.isInteger(quantity)||quantity<1||quantity>99)return;addItem(cart,{productId:product.id,variantId:variant.id,quantity,notes:String(data.get('notes')).trim().slice(0,500)});save();notice(`${product.name} added to your cart.`)});
 function renderCart(){
  const target=document.querySelector('#cart-items');if(!target)return;
  target.innerHTML=cart.length?cart.map((row,index)=>{const product=catalog.find(p=>p.id===row.productId),variant=product.variants.find(v=>v.id===row.variantId);return `<article class="cart-row"><a href="${product.url}"><img src="${product.images[0]}" alt="${escape(product.name)}"></a><div><h2><a href="${product.url}">${escape(product.name)}</a></h2><p>${escape(Object.values(variant.options).join(' / ')||'Standard')}</p>${row.notes?`<p>Personalization: ${escape(row.notes)}</p>`:''}<p>${money(variant.price)} each</p><button class="remove" data-remove="${index}" aria-label="Remove ${escape(product.name)}">Remove</button></div><div><label>Quantity for ${escape(product.name)}<input data-quantity="${index}" type="number" min="1" max="99" step="1" value="${row.quantity}"></label><p>${money(variant.price*row.quantity)}</p></div></article>`}).join(''):'<p>Your cart is waiting for something special.</p>';
  document.querySelector('#cart-summary').innerHTML=cart.length?`<p class="cart-total">Subtotal: ${money(subtotal(cart,catalog))}</p><p>US shipping: $15 per order. Applicable tax is calculated at checkout.</p><div class="cart-note"><p>${checkoutConfig.live?'Please allow 7–14 business days for processing before shipping.':'Test checkout only. No real charge or order will be placed.'}</p><button class="button" id="checkout-button" ${checkoutConfig.enabled?'':'disabled'}>${checkoutConfig.enabled?(checkoutConfig.live?'Checkout':'Test checkout'):'Checkout unavailable'}</button><p id="checkout-status" role="status"></p></div>`:'';
 }
 document.querySelector('#cart-items')?.addEventListener('click',e=>{const button=e.target.closest('[data-remove]');if(!button)return;cart.splice(Number(button.dataset.remove),1);save();renderCart();notice('Item removed from your cart.')});
 document.querySelector('#cart-items')?.addEventListener('change',e=>{if(!e.target.matches('[data-quantity]'))return;const qty=Number(e.target.value),i=Number(e.target.dataset.quantity);if(!Number.isInteger(qty)||qty<1||qty>99){e.target.value=cart[i].quantity;notice('Choose a whole quantity from 1 to 99.');return}cart[i].quantity=qty;save();renderCart()});
 window.addEventListener('storage',e=>{if(e.key!==cartKey)return;try{cart=normalizeCart(JSON.parse(e.newValue||'[]'),catalog);badge();renderCart()}catch{}});
 renderCart();
 let checkoutBusy=false;
 document.querySelector('#cart-summary')?.addEventListener('click',async e=>{
  if(!e.target.closest('#checkout-button')||checkoutBusy)return;
  checkoutBusy=true;
  const button=document.querySelector('#checkout-button'), status=document.querySelector('#checkout-status');
  button.disabled=true;status.textContent='Opening secure checkout…';
  try{
   const snapshot=JSON.stringify(cart);
   let pending;try{pending=JSON.parse(sessionStorage.getItem('ladybug-checkout')||'null')}catch{}
   if(!pending||pending.cart!==snapshot)pending={cart:snapshot,requestId:crypto.randomUUID()};
   sessionStorage.setItem('ladybug-checkout',JSON.stringify(pending));
   const response=await fetch('/api/checkout',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({items:cart,requestId:pending.requestId})});
   let result;try{result=await response.json()}catch{throw Error('Checkout is not available yet. Please try again later.')}
   if(!response.ok)throw Error(result.error||'Checkout could not open.');
   if(new URL(result.url).origin!=='https://checkout.stripe.com')throw Error('Unexpected checkout destination.');
   location.assign(result.url);
  }catch(error){status.textContent=error.message;button.disabled=false;checkoutBusy=false;}
 });
 const sessionId=new URLSearchParams(location.search).get('session_id');
 if(sessionId&&document.querySelector('#cart-summary')){
  const resultNotice=document.createElement('p');resultNotice.setAttribute('role','status');
  document.querySelector('#cart-summary').before(resultNotice);resultNotice.textContent='Verifying payment…';
  try{
   const response=await fetch('/api/checkout-status?session_id='+encodeURIComponent(sessionId));
   const result=await response.json();if(!response.ok)throw Error(result.error);
   resultNotice.textContent=result.paid?(result.test?'Test payment confirmed. No real charge or order was placed.':'Payment confirmed. Thank you for your order! Please allow 7–14 business days for processing.'):'Payment is not completed. Your cart is saved.';
   if(result.paid){let pending;try{pending=JSON.parse(sessionStorage.getItem('ladybug-checkout')||'null')}catch{}
    if(pending?.cart===JSON.stringify(cart)){cart=[];save();renderCart();}
    sessionStorage.removeItem('ladybug-checkout');
   }
  }catch{resultNotice.textContent='Could not verify your payment. Please contact us before retrying. Your cart is saved.';}
 }
}catch(error){notice('The catalog could not load. Please refresh to try again.');document.querySelector('#add-product button')?.setAttribute('disabled','');if(document.querySelector('#cart-items'))document.querySelector('#cart-items').textContent='Your cart could not load. Please refresh to try again.';console.error(error)}
