/* Cloudflare Pages Function. The browser never sees VU_API_SECRET. */
const ACTIONS = new Set([
  'getVUPublicCatalogue','getVUAvailability','getVUImage','getVUQuote','checkVUPin',
  'requestVUCode','verifyVUCode','logoutVU','getVUAccount','profileVU',
  'saveVUAddress','deleteVUAddress','setVUWishlist','submitVUOrder','trackVUOrder',
  'submitVUPayment','cancelVUOrder','subscribeVU','unsubscribeVU','watchVUStock',
  'submitVUReview','requestVUReturn','submitVUBulk','submitVUMessage'
]);
const encoder = new TextEncoder();
const MAX_BYTES = 65536;
function response(data, status=200) {
  return new Response(JSON.stringify(data), {status, headers:{
    'Content-Type':'application/json; charset=utf-8',
    'Cache-Control':'no-store, max-age=0',
    'X-Content-Type-Options':'nosniff',
    'Referrer-Policy':'no-referrer'
  }});
}
function fail(error, status=400) { return response({ok:false,error},status); }
async function readLimited(request) {
  if (!request.body) throw new Error('Missing body');
  const reader=request.body.getReader(), decoder=new TextDecoder('utf-8',{fatal:true});
  let size=0, body='';
  try {
    while (true) {
      const {value,done}=await reader.read();
      if (done) return body+decoder.decode();
      size+=value.byteLength;
      if (size>MAX_BYTES) { await reader.cancel(); throw new Error('Request too large'); }
      body+=decoder.decode(value,{stream:true});
    }
  } finally {reader.releaseLock();}
}
function originOf(value) {
  try {const u=new URL(value);return u.protocol==='https:'&&u.href===u.origin+'/'?u.origin:'';}
  catch (_) {return '';}
}
export async function onRequest({request,env}) {
  if (request.method!=='POST') return fail('Use POST.',405);
  const origin=originOf(env.VU_SITE_ORIGIN||'');
  if (!origin || new URL(request.url).origin!==origin || request.headers.get('Origin')!==origin) {
    return fail('Store origin not authorised.',403);
  }
  if (request.headers.get('Sec-Fetch-Site') && request.headers.get('Sec-Fetch-Site')!=='same-origin') {
    return fail('Cross-site requests are not permitted.',403);
  }
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get('Content-Type')||'')) return fail('JSON required.',415);
  const url=env.VU_APPS_SCRIPT_URL||'', secret=env.VU_API_SECRET||'';
  if(!/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(url)||!/^[a-f0-9]{64}$/i.test(secret)){
    return fail('The store backend is not configured.',503);
  }
  let input;
  try {input=JSON.parse(await readLimited(request));}catch(_){return fail('Invalid or oversized request.',400);}
  if(!input||!ACTIONS.has(input.action))return fail('Unsupported store action.',403);
  if(input.action==='getVUImage'){
    if(typeof input.payload!=='string'||!/^drive:[A-Za-z0-9_-]{8,160}$/.test(input.payload))return fail('Invalid image key.');
  }else if(!input.payload||typeof input.payload!=='object'||Array.isArray(input.payload))return fail('Invalid action payload.');
  // Sign the exact payload string. The secret itself never leaves this runtime.
  const data=JSON.stringify({action:input.action,payload:input.payload});
  const timestamp=String(Date.now());
  const key=await crypto.subtle.importKey('raw',encoder.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);
  const signature=[...new Uint8Array(await crypto.subtle.sign('HMAC',key,encoder.encode(timestamp+'\n'+data)))].map(b=>b.toString(16).padStart(2,'0')).join('');
  const timeout=new AbortController(), timer=setTimeout(()=>timeout.abort(),90000);
  try{
    const upstream=await fetch(url,{
      method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({timestamp,data,signature}),
      redirect:'follow',signal:timeout.signal
    });
    if (!upstream.ok || !/application\/json/i.test(upstream.headers.get('Content-Type')||'')) return fail('Google backend unavailable. Verify the deployment and access settings.',502);
    const result=await upstream.json();
    if (!result||typeof result.ok!=='boolean')return fail('Invalid response from Google backend.',502);
    if (!result.ok) return fail(typeof result.error==='string'?result.error:'Unable to complete the request.',400);
    return response({ok:true,data:result.data});
  }catch(_){return fail('Store connection failed. If ordering, check My account before retrying.',502);}
  finally{clearTimeout(timer);}
}
