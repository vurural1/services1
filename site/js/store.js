window.startVUStore = function(){
'use strict';
const data=window.VU_DATA,s=data.settings,products=data.products,categories=data.categories,content=data.content,images=data.images,reviews=data.reviews;
const $=id=>document.getElementById(id),q=(sel,root=document)=>root.querySelector(sel),qa=(sel,root=document)=>Array.from(root.querySelectorAll(sel));
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:2}).format(Number(n)||0);
const isTrue=v=>['true','yes','1'].includes(String(v).toLowerCase());
const demo=isTrue(s.DemoMode);const bestSellers=new Set(data.bestSellers||[]);
function image(key){if(Object.prototype.hasOwnProperty.call(images,key))return images[key];try{const url=new URL(key);if(url.protocol==='https:')return url.href;}catch(e){}return images['packaging.webp']||images['hero.webp']||'';}
function https(v){try{const u=new URL(v);return u.protocol==='https:'?u.href:'';}catch(e){return '';}}
function txt(id,v){$(id).textContent=String(v??'');}
function img(id,key){const el=$(id);el.src=image(key);el.dataset.vuKey=key||'';}
const pname=p=>hindi&&p.hindiName?p.hindiName:p.name,pdesc=p=>hindi&&p.hindiDescription?p.hindiDescription:p.description;
const available=p=>p.variants.filter(v=>v.stock>0);
function cheapest(p){return (available(p).length?available(p):p.variants).slice().sort((a,b)=>a.price-b.price)[0];}
const byProduct=new Map(products.map(p=>[p.id,p])),byVariant=new Map();
products.forEach(p=>p.variants.forEach(v=>byVariant.set(v.id,{p,v})));
const wishlist=new Set(),cart=new Map(),compare=new Set(),recent=[];let authToken='',account=null,challenge='',checkoutRequest='',returnToCart=false,hindi=false;let collection='all',chosenCategory='',search='',sort='default',priceLimit=0,onlyWish=false,selectedProduct=null,selectedVariant=null,detailQty=1,cartQuote=null,coupon='',quoteVersion=0,toastTimer,lastFocus=null;
function toast(message){txt('toast',message);$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,3500);}
function errorText(err){return String(err?.message||'Unable to complete the request. Try again.').replace(/^Exception:\s*/,'');}
function rpc(name,p){return window.VU_RPC(name,p);}
function bindContent(key,headingId,textId,imgId){const c=content[key];if(!c)return;if(headingId)txt(headingId,c.heading);if(textId)txt(textId,c.text);if(imgId)img(imgId,c.image);}
txt('brandName',s.BrandName);txt('footerBrandName',s.BrandName);txt('footerTagline',s.Tagline);txt('heroHeading',s.HeroHeading);txt('heroDescription',s.HeroDescription);img('heroImage',s.HeroImage);txt('aboutHeading',s.AboutHeading);txt('aboutText',s.AboutText);img('aboutImage','packaging.webp');
bindContent('process','processHeading','processText','processImage');bindContent('wholesale','bulkHeading','bulkText','bulkImage');txt('paymentNote',s.PaymentNote);txt('copyright','© '+new Date().getFullYear()+' '+s.BrandName);$('demoBanner').hidden=!demo;
if(s.BrandLogo){qa('.brand-mark').forEach(el=>{const photo=document.createElement('img');photo.src=image(s.BrandLogo);photo.alt=s.BrandName+' logo';photo.dataset.vuKey=s.BrandLogo;el.replaceChildren(photo);el.classList.add('brand-logo');});}
if(bestSellers.size){const b=document.createElement('button');b.type='button';b.dataset.collection='best';b.textContent='Best sellers';$('collectionTabs').append(b);}
if(demo){txt('checkoutButton','Send test order request');txt('paymentNote','Demo storefront. Sign in to place test orders. Do not send real payment.');}
const contacts=$('contactDetails');
if(s.BusinessAddress){const p=document.createElement('p');p.textContent=s.BusinessAddress;contacts.append(p);}
if(s.ContactPhone){const a=document.createElement('a');a.textContent=s.ContactPhone;a.href='tel:'+String(s.ContactPhone).replace(/[^+0-9]/g,'');contacts.append(a);}
if(s.ContactEmail&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.ContactEmail)){const a=document.createElement('a');a.textContent=s.ContactEmail;a.href='mailto:'+s.ContactEmail;contacts.append(a);}
const whats=String(s.WhatsAppNumber||'').replace(/\D/g,'');if(/^[1-9]\d{9,14}$/.test(whats)){const a=$('whatsappLink');a.href='https://wa.me/'+whats;a.hidden=false;}
[['Instagram',s.InstagramURL],['Facebook',s.FacebookURL]].forEach(([name,value])=>{const url=https(value);if(url){const a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.textContent=name+' ↗';$('socialLinks').append(a);}});
[['Privacy policy','PrivacyPolicy'],['Shipping policy','ShippingPolicy'],['Return policy','ReturnPolicy'],['Terms','Terms']].forEach(([title,key])=>{if(String(s[key]||'').trim()){const b=document.createElement('button');b.type='button';b.textContent=title;b.addEventListener('click',()=>{txt('policyTitle',title);txt('policyText',s[key]);openOverlay('policyOverlay');});$('footerPolicies').append(b);}});
$('categoryGrid').innerHTML=categories.map(c=>'<button class="category-card" data-category="'+esc(c.name)+'" type="button"><img data-vu-key="'+esc(c.image)+'" src="'+esc(image(c.image))+'" alt="'+esc(c.name)+'"><div class="category-info"><span>'+esc(c.name)+'</span><span aria-hidden="true">↗</span></div></button>').join('');
$('categoryFilter').innerHTML='<option value="">All categories</option>'+categories.map(c=>'<option value="'+esc(c.name)+'">'+esc(c.name)+'</option>').join('');
$('stepsGrid').innerHTML=['step1','step2','step3','step4'].map((k,i)=>{const c=content[k];return c?'<article class="step"><span class="step-number">'+(i+1)+'</span><h3>'+esc(c.heading)+'</h3><p>'+esc(c.text)+'</p></article>':'';}).join('');
$('guideGrid').innerHTML=['usage1','usage2','usage3'].map(k=>{const c=content[k];return c?'<article class="guide"><img loading="lazy" data-vu-key="'+esc(c.image)+'" src="'+esc(image(c.image))+'" alt=""><div><h3>'+esc(c.heading)+'</h3><p>'+esc(c.text)+'</p></div></article>':'';}).join('');
$('faqList').innerHTML=Object.entries(content).filter(([k])=>/^faq\d+$/.test(k)).map(([,c])=>'<details><summary>'+esc(c.heading)+'</summary><p>'+esc(c.text)+'</p></details>').join('');
if(reviews.length){$('reviews').hidden=false;$('reviewGrid').innerHTML=reviews.map(r=>'<article class="review"><div class="stars" aria-label="'+r.rating+' out of 5">'+('★'.repeat(r.rating))+('☆'.repeat(5-r.rating))+'</div><p>'+esc(r.review)+'</p><strong>'+esc(r.name)+'</strong>'+(r.productId&&byProduct.has(r.productId)?'<small>'+esc(byProduct.get(r.productId).name)+'</small>':'')+'</article>').join('');}
function card(p){
 const v=cheapest(p),stock=available(p).length>0,variants=p.variants.map(x=>x.weight+' '+x.unit+' '+x.packaging);
 return '<article class="product-card"><button class="product-image-btn" type="button" data-product="'+esc(p.id)+'" aria-label="View '+esc(pname(p))+'"><img loading="lazy" data-vu-key="'+esc(p.image)+'" src="'+esc(image(p.image))+'" alt="'+esc(pname(p))+'">'+(!stock?'<span class="badge-stock">Sold out</span>':'')+'</button><div class="product-body"><span class="product-cat">'+esc(p.category)+'</span><h3 class="product-name"><button type="button" data-product="'+esc(p.id)+'">'+esc(pname(p))+'</button></h3><p class="product-description">'+esc(pdesc(p))+'</p><div class="product-meta">'+esc(variants.join(' · '))+'</div><div class="product-price"><span class="price">'+(p.variants.length>1?'From ':'')+esc(money(v.price))+'</span>'+(v.mrp?'<span class="mrp">'+esc(money(v.mrp))+'</span>':'')+'</div><div class="card-actions"><button type="button" class="secondary" data-product="'+esc(p.id)+'">'+(stock?'Choose option':'View details')+'</button><button type="button" class="wish '+(wishlist.has(p.id)?'saved':'')+'" data-wish="'+esc(p.id)+'" aria-label="'+(wishlist.has(p.id)?'Remove from':'Add to')+' wishlist">'+(wishlist.has(p.id)?'♥':'♡')+'</button></div><button type="button" class="text-link compare-button" data-compare="'+esc(p.id)+'">'+(compare.has(p.id)?'Remove from comparison':'Compare')+'</button></div></article>';
}
function renderProducts(){
 let list=products.filter(p=>(!onlyWish||wishlist.has(p.id))&&(!chosenCategory||p.category===chosenCategory)&&(collection==='all'||(collection==='featured'&&p.featured)||(collection==='new'&&p.newArrival)||(collection==='best'&&bestSellers.has(p.id)))&&(!search||[p.name,p.hindiName,p.category,p.description,p.hindiDescription,p.ingredients].join(' ').toLowerCase().includes(search))&&(!priceLimit||cheapest(p).price<=priceLimit)&&(!$('availabilityFilter').value||p.variants.some(v=>v.stock>0))&&(!$('weightFilter').value||p.variants.some(v=>{const g=v.unit==='kg'?v.weight*1000:v.weight;return $('weightFilter').value==='small'?g<=100:g>100;})));
 if(sort==='price-asc'||sort==='price-desc')list.sort((a,b)=>(cheapest(a).price-cheapest(b).price)*(sort==='price-asc'?1:-1));if(sort==='name')list.sort((a,b)=>a.name.localeCompare(b.name));
 $('productGrid').innerHTML=list.map(card).join('');$('emptyProducts').hidden=list.length>0;txt('resultCount',(onlyWish?'Wishlist · ':'')+list.length+' product'+(list.length===1?'':'s'));
 $('categoryFilter').value=chosenCategory;$('sortFilter').value=sort;$('priceFilter').value=priceLimit?String(priceLimit):'';
 qa('[data-collection]').forEach(b=>b.classList.toggle('selected',b.dataset.collection===collection&&!onlyWish));
 hydrateImages();txt('compareOpen','Compare selected ('+compare.size+')');txt('wishCount',wishlist.size);$('wishCount').hidden=wishlist.size===0;
}
function goShop(){document.getElementById('shop').scrollIntoView({behavior:'smooth'});}
function reset(){$('availabilityFilter').value='';$('weightFilter').value='';collection='all';chosenCategory='';search='';sort='default';priceLimit=0;onlyWish=false;$('searchInput').value='';renderProducts();}
$('categoryGrid').addEventListener('click',e=>{const b=e.target.closest('[data-category]');if(b){reset();chosenCategory=b.dataset.category;renderProducts();goShop();}});
$('categoryFilter').addEventListener('change',e=>{chosenCategory=e.target.value;renderProducts();});$('priceFilter').addEventListener('change',e=>{priceLimit=Number(e.target.value)||0;renderProducts();});$('sortFilter').addEventListener('change',e=>{sort=e.target.value;renderProducts();});
$('searchInput').addEventListener('input',e=>{search=e.target.value.trim().toLowerCase();onlyWish=false;renderProducts();});$('collectionTabs').addEventListener('click',e=>{const b=e.target.closest('[data-collection]');if(b){onlyWish=false;collection=b.dataset.collection;renderProducts();}});
$('searchToggle').addEventListener('click',()=>{goShop();$('searchInput').focus({preventScroll:true});});$('wishlistToggle').addEventListener('click',()=>{const next=!onlyWish;reset();onlyWish=next;renderProducts();goShop();});$('resetFilters').addEventListener('click',reset);$('viewAllCategories').addEventListener('click',reset);
$('productGrid').addEventListener('click',e=>{const cmp=e.target.closest('[data-compare]');if(cmp){if(compare.has(cmp.dataset.compare))compare.delete(cmp.dataset.compare);else if(compare.size<3)compare.add(cmp.dataset.compare);else return toast('Compare up to three products.');renderProducts();return;}const w=e.target.closest('[data-wish]');if(w){if(wishlist.has(w.dataset.wish))wishlist.delete(w.dataset.wish);else wishlist.add(w.dataset.wish);if(authToken)rpc('setVUWishlist',{token:authToken,id:w.dataset.wish,saved:wishlist.has(w.dataset.wish)}).catch(err=>toast(errorText(err)));renderProducts();return;}const b=e.target.closest('[data-product]');if(b)openProduct(byProduct.get(b.dataset.product));});
$('mobileMenu').addEventListener('click',()=>{const open=$('navigation').classList.toggle('open');$('mobileMenu').setAttribute('aria-expanded',String(open));});$('navigation').addEventListener('click',e=>{if(e.target.closest('a')){$('navigation').classList.remove('open');$('mobileMenu').setAttribute('aria-expanded','false');}});
function openOverlay(id){if(id!=='productOverlay')stopDetailVideo();qa('.overlay').forEach(x=>x.hidden=true);lastFocus=document.activeElement;$(id).hidden=false;document.body.style.overflow='hidden';q('.close-btn',$(id))?.focus();}
function closeOverlay(id){if(id==='productOverlay')stopDetailVideo();$(id).hidden=true;document.body.style.overflow='';if(lastFocus?.isConnected)lastFocus.focus({preventScroll:true});}
document.addEventListener('click',e=>{const close=e.target.closest('[data-close]');if(close)closeOverlay(close.dataset.close);if(e.target.classList.contains('overlay'))closeOverlay(e.target.id);if(e.target.closest('[data-track]'))openOverlay('trackOverlay');});
document.addEventListener('keydown',e=>{const overlay=qa('.overlay').find(x=>!x.hidden);if(!overlay)return;if(e.key==='Escape')closeOverlay(overlay.id);if(e.key==='Tab'){const focusable=qa('button:not(:disabled),input:not(:disabled),textarea:not(:disabled),select:not(:disabled),a[href],video[controls]',overlay).filter(el=>el.offsetParent!==null&&!el.closest('.honeypot'));if(focusable.length){const first=focusable[0],last=focusable.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}}});
function mp4Url(key){try{const u=new URL(String(key));return u.protocol==='https:'&&/\.mp4$/i.test(u.pathname)?u.href:'';}catch(e){return '';}}
function stopDetailVideo(){const v=$('detailVideo');v.pause();v.removeAttribute('src');v.load();v.hidden=true;$('detailImage').hidden=false;}
function showMedia(key,i){stopDetailVideo();const url=mp4Url(key);if(url){$('detailImage').hidden=true;$('detailVideo').hidden=false;$('detailVideo').src=url;}else{img('detailImage',key);hydrateImages();}qa('[data-thumb]',$('detailThumbs')).forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)));}
function openProduct(p){if(!p)return;if(!recent.includes(p.id))recent.unshift(p.id);selectedProduct=p;selectedVariant=cheapest(p);detailQty=1;txt('productTitle',pname(p));txt('detailCategory',p.category);txt('detailDescription',pdesc(p));stopDetailVideo();img('detailImage',p.image);$('detailImage').alt=p.name;
 $('detailThumbs').innerHTML=[p.image,...p.images].filter(Boolean).map((key,i)=>mp4Url(key)?'<button class="video-thumb" type="button" data-thumb="'+i+'" aria-label="View product video" aria-pressed="false">▶<br>Video</button>':'<button type="button" data-thumb="'+i+'" aria-pressed="'+(i===0?'true':'false')+'" aria-label="View image '+(i+1)+'"><img data-vu-key="'+esc(key)+'" src="'+esc(image(key))+'" alt=""></button>').join('');
 $('variantSelect').innerHTML=p.variants.map(v=>'<option value="'+esc(v.id)+'"'+(v.id===selectedVariant.id?' selected':'')+'>'+esc(v.weight+' '+v.unit+' • '+v.packaging+' • '+money(v.price)+(v.stock?'':' • Sold out'))+'</option>').join('');
 $('productFacts').innerHTML=[['Ingredients',p.ingredients],['How to use',p.usage],['Storage',p.storage],['Shelf life',p.shelfLife],['Origin',p.origin],['Allergens',p.allergens],['Nutrition',p.nutrition],['Quality',p.quality]].filter(r=>r[1]).map(([k,v])=>'<dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd>').join('');
 $('relatedProducts').innerHTML=products.filter(x=>x.category===p.category&&x.id!==p.id).slice(0,4).map(x=>'<button type="button" class="text-link" data-related="'+esc(x.id)+'">'+esc(x.name)+'</button>').join('')||'<span class="muted">Explore other products in the shop.</span>';updateDetail();openOverlay('productOverlay');hydrateImages();
}
$('detailThumbs').addEventListener('click',e=>{const b=e.target.closest('[data-thumb]');if(b&&selectedProduct){const keys=[selectedProduct.image,...selectedProduct.images].filter(Boolean);showMedia(keys[Number(b.dataset.thumb)],Number(b.dataset.thumb));}});
$('variantSelect').addEventListener('change',e=>{selectedVariant=byVariant.get(e.target.value)?.v;detailQty=1;updateDetail();});
function updateDetail(){if(!selectedVariant)return;const v=selectedVariant;detailQty=Math.max(1,Math.min(detailQty,v.stock||1,99));txt('detailQuantity',detailQty);$('detailPrice').innerHTML=esc(money(v.price))+(v.mrp?' <span class="mrp">'+esc(money(v.mrp))+'</span>':'');
 $('watchStock').hidden=v.stock>0;txt('detailStock',v.stock>0?'In stock · '+v.weight+' '+v.unit+' '+v.packaging:'Out of stock');$('detailMinus').disabled=detailQty<=1;$('detailPlus').disabled=detailQty>=Math.min(v.stock,99);$('addCart').disabled=!v.stock||!isTrue(s.AcceptOrders);$('buyNow').disabled=$('addCart').disabled;}
$('detailMinus').addEventListener('click',()=>{detailQty--;updateDetail();});$('detailPlus').addEventListener('click',()=>{detailQty++;updateDetail();});
function addSelected(buy){if(!selectedVariant||$('addCart').disabled)return;checkoutRequest='';const id=selectedVariant.id,max=Math.min(selectedVariant.stock,99),qty=Math.min((cart.get(id)||0)+detailQty,max);cart.set(id,qty);cartQuote=null;refreshCart();closeOverlay('productOverlay');toast('Added to cart');if(buy)openCart();}
$('addCart').addEventListener('click',()=>addSelected(false));$('buyNow').addEventListener('click',()=>addSelected(true));
function payloadItems(){return Array.from(cart,([id,qty])=>({id,qty}));}
function totals(q){$('cartTotals').innerHTML='<div class="total-line"><span>Subtotal</span><strong>'+esc(money(q.subtotal))+'</strong></div><div class="total-line"><span>Discount</span><strong>'+esc(money(q.discount))+'</strong></div><div class="total-line"><span>Delivery estimate</span><strong>'+esc(money(q.delivery))+'</strong></div><div class="total-line final"><span>Estimated total</span><span>'+esc(money(q.total))+'</span></div>';}
function localTotals(){let subtotal=0;cart.forEach((qty,id)=>subtotal+=Math.round(byVariant.get(id).v.price*100)*qty);subtotal/=100;const fee=Number(s.ShippingFee)||0,threshold=Number(s.FreeShippingThreshold)||0,delivery=cart.size?(threshold>0&&subtotal>=threshold?0:fee):0;return {subtotal,discount:0,delivery,total:subtotal+delivery};}
function refreshCart(){
 txt('cartCount',Array.from(cart.values()).reduce((a,b)=>a+b,0));
 $('cartRows').innerHTML=cart.size?Array.from(cart,([id,qty])=>{const {p,v}=byVariant.get(id);return '<div class="cart-row"><img data-vu-key="'+esc(p.image)+'" src="'+esc(image(p.image))+'" alt=""><div><strong>'+esc(pname(p))+'</strong><small>'+esc(v.weight+' '+v.unit+' • '+v.packaging)+'</small><div class="quantity"><button type="button" data-cart-id="'+esc(id)+'" data-delta="-1" aria-label="Decrease quantity">−</button><output>'+qty+'</output><button type="button" data-cart-id="'+esc(id)+'" data-delta="1" aria-label="Increase quantity"'+(qty>=Math.min(v.stock,99)?' disabled':'')+'>+</button></div></div><strong>'+esc(money(qty*v.price))+'</strong></div>';}).join(''):'<p class="empty">Your cart is empty.</p>';
 totals(cartQuote||localTotals());$('checkoutButton').disabled=!cart.size||!cartQuote||!cartQuote.serviceable||!authToken||!isTrue(s.AcceptOrders);q('button[type=submit]',$('couponForm')).disabled=!cart.size;
}
async function refreshQuote(){
 const version=++quoteVersion;cartQuote=null;refreshCart();if(!cart.size){txt('cartStatus','');return;}
 txt('cartStatus','Checking current prices and availability…');
 try{const f=$('checkoutForm'),quote=await rpc('getVUQuote',{items:payloadItems(),coupon,pin:f.elements.pin.value,deliveryMode:f.elements.deliveryMode.value,token:authToken||''});if(version!==quoteVersion)return;cartQuote=quote;txt('cartStatus',quote.serviceable?(coupon?'Coupon applied.':'Prices and availability checked. Estimated delivery: '+quote.deliveryDays+' day(s).'):'Enter delivery PIN to check final total.');$('cartStatus').classList.remove('error');refreshCart();}
 catch(err){if(version!==quoteVersion)return;txt('cartStatus',errorText(err));$('cartStatus').classList.add('error');if(coupon){coupon='';$('couponForm').elements.coupon.value='';await refreshQuote();txt('cartStatus','Coupon could not be applied.');}refreshCart();}
}
function openCart(){openOverlay('cartOverlay');syncCheckout();hydrateImages();refreshQuote();}
$('cartToggle').addEventListener('click',openCart);$('cartRows').addEventListener('click',e=>{const b=e.target.closest('[data-cart-id]');if(!b)return;checkoutRequest='';const id=b.dataset.cartId,v=byVariant.get(id).v,n=Math.min(v.stock,99,(cart.get(id)||0)+Number(b.dataset.delta));if(n<=0)cart.delete(id);else cart.set(id,n);refreshQuote();});
$('couponForm').addEventListener('submit',e=>{e.preventDefault();checkoutRequest='';coupon=e.currentTarget.elements.coupon.value.trim().toUpperCase();refreshQuote();});
function formObj(form){const p=Object.fromEntries(new FormData(form).entries());p.consent=Boolean(form.elements.consent?.checked);return p;}
function formStatus(form,msg,error=false){const status=q('.form-status',form);status.textContent=msg;status.classList.toggle('error',error);}
$('checkoutForm').addEventListener('submit',async e=>{
 e.preventDefault();const form=e.currentTarget;if(!authToken||!cart.size||!cartQuote||!cartQuote.serviceable||!form.reportValidity())return;
 const btn=$('checkoutButton');btn.disabled=true;formStatus(form,'Placing order…');
 if(!checkoutRequest)checkoutRequest=(globalThis.crypto?.randomUUID?.()||('req-'+Date.now()+'-'+Math.random().toString(36).slice(2)));
 const request={...formObj(form),token:authToken,requestId:checkoutRequest,items:payloadItems(),coupon,expectedTotal:cartQuote.total};
 try{const result=await rpc('submitVUOrder',request);if(form.elements.saveAddress.checked&&!request.addressId&&request.deliveryMode==='Delivery')try{await rpc('saveVUAddress',{token:authToken,label:'Home '+request.pin,address:request});}catch(err){toast('Order saved; address could not be saved.');}
 cart.clear();cartQuote=null;coupon='';checkoutRequest='';$('couponForm').reset();refreshCart();toast('Order '+result.reference+' saved.');await refreshAccount();openOverlay('trackOverlay');await refreshStock();}
 catch(err){formStatus(form,errorText(err),true);await refreshQuote();}
 finally{refreshCart();}
});
function sendForm(id,endpoint,enabled,message){
 const form=$(id),btn=q('button[type=submit]',form),label=btn.textContent;btn.disabled=!isTrue(s[enabled]);
 form.addEventListener('submit',async e=>{e.preventDefault();if(btn.disabled||!form.reportValidity())return;btn.disabled=true;btn.textContent='Sending…';formStatus(form,'');try{const r=await rpc(endpoint,formObj(form));form.reset();formStatus(form,message+(r.reference?' Reference: '+r.reference:''));}catch(err){formStatus(form,errorText(err),true);}finally{btn.disabled=false;btn.textContent=label;}});
}
sendForm('bulkForm','submitVUBulk','AcceptMessages','Bulk enquiry received.');sendForm('contactForm','submitVUMessage','AcceptMessages','Message received.');
// V2 account, checkout and collection controls.
const isPickup=()=>$('deliveryMode').value==='Pickup';
const loadedPhotos=new Map(),photoInflight=new Set();
let photoObserver=null;
function hydrateImages(){
  if(!window.IntersectionObserver)return;
  if(!photoObserver)photoObserver=new IntersectionObserver(entries=>entries.forEach(entry=>{
    if(!entry.isIntersecting)return;
    const el=entry.target,k=el.dataset.vuKey;photoObserver.unobserve(el);
    if(!k?.startsWith('drive:'))return;
    if(loadedPhotos.has(k)){el.src=loadedPhotos.get(k);return;}
    if(photoInflight.has(k)){setTimeout(()=>{if(el.isConnected)photoObserver.observe(el);},700);return;}
    photoInflight.add(k);
    rpc('getVUImage',k).then(url=>{if(/^data:image\/(jpeg|png|webp);base64,/.test(url)){loadedPhotos.set(k,url);if(el.dataset.vuKey===k)el.src=url;qa('img[data-vu-key]').filter(x=>x.dataset.vuKey===k).forEach(x=>x.src=url);}}).catch(()=>{}).finally(()=>photoInflight.delete(k));
  }),{rootMargin:'200px'});
  qa('img[data-vu-key]').forEach(el=>{const key=el.dataset.vuKey;if(loadedPhotos.has(key))el.src=loadedPhotos.get(key);else if(key?.startsWith('drive:'))photoObserver.observe(el);});
}
function formAction(id,fn){const form=$(id);form.addEventListener('submit',async e=>{e.preventDefault();if(!form.reportValidity())return;const b=q('button[type=submit]',form);b.disabled=true;formStatus(form,'Please wait…');try{await fn(form);formStatus(form,'');}catch(err){formStatus(form,errorText(err),true);}finally{b.disabled=false;}});}
function syncCheckout(){
 const f=$('checkoutForm');const c=account?.customer;txt('checkoutAccount',c?'Signed in as '+c.email:'Sign in with your email to place an order.');f.elements.email.value=c?.email||'';
 if(c){if(!f.elements.name.value)f.elements.name.value=c.name||'';if(!f.elements.phone.value)f.elements.phone.value=c.phone||'';}
 const opt=$('savedAddresses'),current=isPickup()?'':opt.value;opt.innerHTML='<option value="">Enter a new address</option>'+((account?.addresses)||[]).map(a=>'<option value="'+esc(a.id)+'">'+esc(a.label+' · '+a.address.pin)+'</option>').join('');if([...opt.options].some(o=>o.value===current))opt.value=current;$('savedAddressLabel').hidden=!account?.addresses?.length||isPickup();
 $('deliveryFields').hidden=isPickup();if(isPickup())txt('pinStatus','Pickup: '+s.PickupAddress);qa('input[required],input[data-required]',$('deliveryFields')).forEach(x=>{x.dataset.required='1';x.required=!isPickup();});
 refreshCart();
}
function showAccount(){openOverlay('trackOverlay');if(authToken)refreshAccount().catch(e=>{authToken='';account=null;renderAccount();toast(errorText(e));});}
async function refreshAccount(){account=await rpc('getVUAccount',{token:authToken});renderAccount();return account;}
function renderAccount(){
 $('loginPanel').hidden=!!authToken;$('accountPanel').hidden=!authToken;
 if(!account){syncCheckout();return;}
 const c=account.customer;txt('accountEmail',c.email);$('profileForm').elements.name.value=c.name||'';$('profileForm').elements.phone.value=c.phone||'';txt('accountSubscribe',account.subscribed?'Unsubscribe':'Subscribe to updates');
 wishlist.clear();account.wishlist.forEach(x=>wishlist.add(x));renderProducts();
 $('accountAddresses').innerHTML=account.addresses.map(a=>'<div class="account-order"><strong>'+esc(a.label)+'</strong><p>'+esc([a.address.house,a.address.street,a.address.city,a.address.state,a.address.pin].join(', '))+'</p><button type="button" class="text-link" data-remove-address="'+esc(a.id)+'">Remove saved address</button></div>').join('')||'<p class="muted">Save an address when checking out.</p>';
 $('accountOrders').innerHTML=account.orders.map(o=>{
 const pay=o.status==='Awaiting payment',canCancel=['Awaiting payment','Payment under review','Confirmed','Processing','Packed'].includes(o.status),delivered=o.status==='Delivered';
 return '<article class="account-order"><div class="account-top"><strong>'+esc(o.reference)+'</strong><span class="status-chip">'+esc(o.status)+'</span></div><p>'+esc(o.date+' · '+money(o.total)+' · '+o.payment)+(o.demo?' · TEST':'')+'</p><p>'+o.items.map(x=>esc(x.name+' '+x.weight+x.unit+' × '+x.qty)).join(', ')+'</p>'+(o.address?'<p class="muted">'+esc(o.address)+'</p>':'')+(o.tracking?'<p>Tracking: '+esc(o.courier+' '+o.tracking)+'</p>':'')+(pay?'<div class="payment-box"><strong>'+esc(o.demo?'Test order: do not send money':'Manual UPI payment')+'</strong><p>'+esc(o.demo?'Use a unique dummy transaction reference for testing.':('Pay '+money(o.total)+' to '+s.UPIId+' ('+s.UPIPayee+'). Verify the payee before sending.'))+'</p><p>Reservation until '+esc(new Date(o.expires).toLocaleString('en-IN'))+'</p><button type="button" class="primary" data-order-action="pay" data-ref="'+esc(o.reference)+'">Submit transaction reference</button></div>':'')+'<div class="v2-links">'+(canCancel?'<button class="text-link" data-order-action="cancel" data-ref="'+esc(o.reference)+'">Cancel / request cancellation</button>':'')+'<button class="text-link" data-order-action="reorder" data-ref="'+esc(o.reference)+'">Buy again</button><button class="text-link" data-order-action="receipt" data-ref="'+esc(o.reference)+'">Order receipt</button>'+(delivered&&!o.demo?'<button class="text-link" data-order-action="return" data-ref="'+esc(o.reference)+'">Request return</button>':'')+(delivered&&!o.demo?o.items.map(x=>'<button class="text-link" data-order-action="review" data-ref="'+esc(o.reference)+'" data-product-id="'+esc(x.productId)+'">Review '+esc(x.name)+'</button>').join(''):'')+'</div></article>';
 }).join('')||'<p class="muted">You have no orders yet.</p>';
 $('accountReturns').innerHTML=(account.returns||[]).map(r=>'<div class="account-order"><strong>'+esc(r.id)+'</strong><p>'+esc(r.reference+' · '+r.status)+'</p><p>'+esc(r.reason)+'</p>'+(r.refund?'<p>Refund '+esc(money(r.refund))+'</p>':'')+'</div>').join('')||'<p class="muted">No return requests.</p>';
 syncCheckout();
}
function requireLogin(){if(authToken)return true;showAccount();toast('Sign in to use this feature.');return false;}
$('trackToggle').addEventListener('click',()=>{returnToCart=false;showAccount();});document.addEventListener('click',e=>{if(e.target.closest('[data-track]'))showAccount();});
$('checkoutLogin').onclick=()=>{returnToCart=true;showAccount();};
formAction('emailForm',async f=>{const r=await rpc('requestVUCode',formObj(f));challenge=r.challenge;$('otpForm').hidden=false;toast('Check your email for a verification code.');});
formAction('otpForm',async f=>{const r=await rpc('verifyVUCode',{challenge,code:f.elements.code.value});authToken=r.token;f.reset();$('otpForm').hidden=true;await refreshAccount();if(returnToCart){returnToCart=false;openCart();}});
formAction('profileForm',async f=>{await rpc('profileVU',{token:authToken,...formObj(f)});await refreshAccount();toast('Profile saved.');});
$('signOut').onclick=async()=>{try{await rpc('logoutVU',{token:authToken});}catch(e){}authToken='';account=null;wishlist.clear();$('checkoutForm').reset();renderAccount();renderProducts();toast('Signed out.');};
$('accountAddresses').onclick=async e=>{const b=e.target.closest('[data-remove-address]');if(!b)return;try{await rpc('deleteVUAddress',{token:authToken,id:b.dataset.removeAddress});await refreshAccount();}catch(err){toast(errorText(err));}};
$('accountSubscribe').onclick=async()=>{try{if(account.subscribed)await rpc('unsubscribeVU',{token:authToken});else{if(!confirm('Receive VU Rural product news by email?'))return;await rpc('subscribeVU',{token:authToken,consent:true});}await refreshAccount();toast('Subscription updated.');}catch(e){toast(errorText(e));}};
formAction('newsletterForm',async f=>{if(!requireLogin())throw new Error('Sign in first, then subscribe using My account.');if(f.elements.email.value.trim().toLowerCase()!==account.customer.email)throw new Error('Use your verified email.');await rpc('subscribeVU',{token:authToken,consent:f.elements.consent.checked});await refreshAccount();toast('Subscribed. Welcome email queued.');});
$('accountOrders').onclick=async e=>{
 const b=e.target.closest('[data-order-action]');if(!b)return;const o=account.orders.find(x=>x.reference===b.dataset.ref);if(!o)return;const a=b.dataset.orderAction;b.disabled=true;
 try{
  if(a==='pay'){const transaction=prompt('Enter transaction reference (do not enter UPI PIN):');if(!transaction)return;await rpc('submitVUPayment',{token:authToken,reference:o.reference,transaction});}
  if(a==='cancel'){const reason=prompt('Reason for cancellation:');if(!reason)return;await rpc('cancelVUOrder',{token:authToken,reference:o.reference,reason});}
  if(a==='reorder'){await refreshStock();for(const x of o.items){const v=byVariant.get(x.id)?.v;if(v&&v.stock>0)cart.set(x.id,Math.min(v.stock,99,x.qty));}checkoutRequest='';openCart();return;}
  if(a==='receipt'){ $('receiptContent').innerHTML='<h3>VU Rural</h3><p>Order '+esc(o.reference)+' · '+esc(o.date)+'</p><p>'+esc(o.name)+' · '+esc(o.address)+'</p><p>'+esc(o.status+' / '+o.payment)+(o.demo?' · TEST':'')+'</p><table class="receipt-table"><thead><tr><th>Product</th><th>Qty</th><th>Amount</th></tr></thead><tbody>'+o.items.map(x=>'<tr><td>'+esc(x.name+' '+x.weight+x.unit)+'</td><td>'+esc(x.qty)+'</td><td>'+esc(money(x.unitPrice*x.qty))+'</td></tr>').join('')+'</tbody></table><p>Subtotal '+esc(money(o.subtotal))+' · Discount '+esc(money(o.discount))+' · Delivery '+esc(money(o.delivery))+'</p><strong>Total '+esc(money(o.total))+'</strong><p class="muted">Order receipt, not a tax invoice.</p>';openOverlay('invoiceOverlay');return;}
  if(a==='return'){const reason=prompt('Reason for return:');if(!reason)return;await rpc('requestVUReturn',{token:authToken,reference:o.reference,reason});toast('Return request submitted.');}
  if(a==='review'){const rating=prompt('Rating 1 to 5:');if(!rating)return;const review=prompt('Your review:');if(!review)return;const displayName=prompt('Display name:');if(!displayName)return;await rpc('submitVUReview',{token:authToken,reference:o.reference,productId:b.dataset.productId,rating:Number(rating),review,displayName});toast('Review submitted for moderation.');}
  await refreshAccount();await refreshStock();
 }catch(err){toast(errorText(err));}finally{b.disabled=false;}
};
$('printReceipt').onclick=()=>window.print();
$('languageToggle').onclick=()=>{hindi=!hindi;txt('languageToggle',hindi?'English':'हिन्दी');$('searchInput').placeholder=hindi?'उत्पाद खोजें…':'Search herbs, spices, flowers…';renderProducts();toast(hindi?'उपलब्ध उत्पाद विवरण हिन्दी में':'English product details');};
$('savedAddresses').onchange=()=>{const a=account?.addresses.find(x=>x.id===$('savedAddresses').value)?.address;if(a)Object.entries(a).forEach(([k,v])=>{if($('checkoutForm').elements[k])$('checkoutForm').elements[k].value=v;});checkoutRequest='';refreshQuote();};
$('deliveryMode').onchange=()=>{checkoutRequest='';syncCheckout();refreshQuote();};
if(isTrue(s.AllowPickup)&&s.PickupAddress)$('deliveryMode').insertAdjacentHTML('beforeend','<option>Pickup</option>');
let quoteTimer;$('checkoutForm').elements.pin.oninput=()=>{checkoutRequest='';clearTimeout(quoteTimer);quoteTimer=setTimeout(refreshQuote,400);};
$('checkoutForm').addEventListener('input',e=>{if(!['pin','website'].includes(e.target.name)){checkoutRequest='';if(e.target.name!=='addressId'&&e.target.closest('#deliveryFields')&&e.target.name!=='saveAddress')$('savedAddresses').value='';}});
$('watchStock').onclick=async()=>{if(!requireLogin()||!selectedVariant)return;try{await rpc('watchVUStock',{token:authToken,id:selectedVariant.id});toast('Back-in-stock email requested.');}catch(e){toast(errorText(e));}};
$('relatedProducts').onclick=e=>{const b=e.target.closest('[data-related]');if(b)openProduct(byProduct.get(b.dataset.related));};
['availabilityFilter','weightFilter'].forEach(id=>$(id).onchange=renderProducts);
function showComparison(ids,title){txt('compareTitle',title);$('compareContent').innerHTML=ids.length?'<div class="compare-grid">'+ids.map(id=>{const p=byProduct.get(id);if(!p)return '';return '<div class="account-order"><img data-vu-key="'+esc(p.image)+'" src="'+esc(image(p.image))+'" alt="'+esc(pname(p))+'"><h3>'+esc(pname(p))+'</h3><p>'+esc(pdesc(p))+'</p><p>'+p.variants.map(v=>esc(v.weight+' '+v.unit+' '+v.packaging+' / '+money(v.price))).join('<br>')+'</p><p>'+esc(p.ingredients)+'</p><button type="button" class="secondary" data-related="'+esc(id)+'">View details</button></div>';}).join('')+'</div>':'<p>Choose products to compare or view their details first.</p>';openOverlay('compareOverlay');hydrateImages();}
$('compareOpen').onclick=()=>showComparison([...compare],'Compare products');$('recentOpen').onclick=()=>showComparison(recent.slice(0,6),'Recently viewed');
$('compareContent').onclick=e=>{const b=e.target.closest('[data-related]');if(b)openProduct(byProduct.get(b.dataset.related));};
async function refreshStock(){try{const r=await rpc('getVUAvailability',{});r.forEach(x=>{const v=byVariant.get(x.id)?.v;if(v){v.stock=x.stock;v.price=x.price;}});renderProducts();refreshCart();}catch(e){}}
if(s.FarmersText||s.QualityText||s.ComplianceText){$('originSection').hidden=false;txt('farmersText',s.FarmersText);txt('qualityText',s.QualityText);txt('complianceText',s.ComplianceText);}
renderProducts();syncCheckout();hydrateImages();refreshCart();
};