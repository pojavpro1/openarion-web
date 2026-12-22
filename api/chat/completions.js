const {adminDb,json,identify,consume,cors}=require('../../lib/server.js');
module.exports=async(req,res)=>{cors(req,res);if(req.method==='OPTIONS')return res.status(204).end();if(req.method!=='POST')return json(res,405,{error:{message:'Method not allowed'}});try{
 const who=await identify(req);if(!who)return json(res,401,{error:{message:'Invalid API key or session'}});
 const body=req.body||{};if(Buffer.byteLength(JSON.stringify(body))>100000)return json(res,413,{error:{message:'Request body is too large'}});if(!Array.isArray(body.messages)||body.messages.length<1||body.messages.length>60)return json(res,400,{error:{message:'messages must be an array containing 1–60 messages'}});
 for(const message of body.messages){if(!message||!['system','user','assistant'].includes(message.role)||typeof message.content!=='string'||message.content.length>20000)return json(res,400,{error:{message:'Invalid message format or message too large'}})}const modelId=String(body.model||'');if(modelId.length>100)return json(res,400,{error:{message:'Invalid model id'}});if(!modelId)return json(res,400,{error:{message:'model is required'}});
 const {data:model,error}=await who.db.from('models').select('id,provider,upstream_model,enabled,modality,access_tier').eq('id',modelId).eq('enabled',true).single();
 if(error||!model)return json(res,404,{error:{message:'Model not found or unavailable'}});if(model.access_tier==='premium'&&who.profile.plan!=='premium'&&who.profile.role!=='admin')return json(res,403,{error:{message:'This model requires a Premium account'}});
 if(model.modality!=='text')return json(res,400,{error:{message:'Use the corresponding media endpoint for this model'}});
 if(!await consume(who))return json(res,429,{error:{message:'Free tier usage limit or rate limit reached'}});
 const {data:provider}=await who.db.from('providers').select('base_url,api_key_env,enabled').eq('id',model.provider).single();
 if(!provider||!provider.enabled)return json(res,503,{error:{message:'Provider is unavailable'}});
 const secret=process.env[provider.api_key_env];if(!secret)return json(res,503,{error:{message:'Provider credentials are not configured'}});
 const base=String(provider.base_url).replace(/\/+$/,'');const providerUrl=new URL(base);const allowed=(process.env.PROVIDER_HOST_ALLOWLIST||'').split(',').map(x=>x.trim().toLowerCase());if(providerUrl.protocol!=='https:'||!allowed.includes(providerUrl.hostname.toLowerCase()))return json(res,503,{error:{message:'Provider endpoint is not allowlisted'}});const upstream=await fetch(base+'/chat/completions',{method:'POST',headers:{Authorization:'Bearer '+secret,'Content-Type':'application/json'},body:JSON.stringify({model:model.upstream_model||model.id,messages:body.messages,temperature:typeof body.temperature==='number'?Math.min(2,Math.max(0,body.temperature)):0.7,max_tokens:Math.min(Number(body.max_tokens)||1024,4096),stream:false}),signal:AbortSignal.timeout(55000)});
 const data=await upstream.json().catch(()=>({}));if(!upstream.ok)return json(res,502,{error:{message:'Upstream provider request failed',status:upstream.status}});
 if(who.keyId)await who.db.from('api_keys').update({last_used_at:new Date().toISOString()}).eq('id',who.keyId);
 json(res,200,data);
 }catch(e){json(res,500,{error:{message:'Inference request failed'}})}};
