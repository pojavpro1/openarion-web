const {createClient}=require('@supabase/supabase-js');
const crypto=require('node:crypto');
const URL=process.env.SUPABASE_URL, ANON=process.env.SUPABASE_ANON_KEY, SERVICE=process.env.SUPABASE_SERVICE_ROLE_KEY;
function adminDb(){if(!URL||!SERVICE)throw new Error('Server database is not configured');return createClient(URL,SERVICE,{auth:{persistSession:false,autoRefreshToken:false}})}
function anonDb(){if(!URL||!ANON)throw new Error('Authentication is not configured');return createClient(URL,ANON,{auth:{persistSession:false,autoRefreshToken:false}})}
function json(res,status,body){res.status(status).setHeader('Cache-Control','no-store').json(body)}
function cors(req,res){const origin=req.headers.origin;const allowed=(process.env.ALLOWED_ORIGINS||'').split(',').map(x=>x.trim()).filter(Boolean);if(origin&&allowed.includes(origin)){res.setHeader('Access-Control-Allow-Origin',origin);res.setHeader('Vary','Origin')}res.setHeader('Access-Control-Allow-Headers','Authorization, Content-Type');res.setHeader('Access-Control-Allow-Methods','GET, POST, PATCH, DELETE, OPTIONS')}
async function identify(req){
 const auth=String(req.headers.authorization||'');
 if(auth.startsWith('Bearer oa_live_')){
  const raw=auth.slice(7),hash=crypto.createHash('sha256').update(raw).digest('hex');
  const db=adminDb(),{data:key,error}=await db.from('api_keys').select('id,user_id,disabled').eq('key_hash',hash).maybeSingle();
  if(error||!key||key.disabled)return null;
  await db.from('api_keys').update({last_used_at:new Date().toISOString()}).eq('id',key.id);
  const {data:user}=await db.from('profiles').select('*').eq('id',key.user_id).single();
  return user&&!user.disabled?{profile:user,keyId:key.id,db}:null;
 }
 if(auth.startsWith('Bearer ')){
  const token=auth.slice(7),client=anonDb();
  const {data,error}=await client.auth.getUser(token);if(error||!data.user)return null;
  const db=adminDb(),{data:profile}=await db.from('profiles').select('*').eq('id',data.user.id).single();
  return profile&&!profile.disabled?{profile,db,user:data.user}:null;
 }
 return null;
}
async function requireAdmin(req){const who=await identify(req);return who&&who.profile.role==='admin'?who:null}
async function consume(who){const {data,error}=await who.db.rpc('openarion_consume_request',{p_user_id:who.profile.id});return !error&&data===true}
function hashKey(k){return crypto.createHash('sha256').update(k).digest('hex')}
module.exports={adminDb,anonDb,json,cors,identify,requireAdmin,consume,hashKey};
