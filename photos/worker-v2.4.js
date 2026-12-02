// Ambient Photos V2.4. Existing ALBUM_URL and ACCESS_TOKEN secrets required.
// Shared-album RPC protocol references: simonmiddleton/download-google-photos
// and vikas5914/google-photos-album-image-url-fetch (unofficial Google interface).
const HOST='https://photos.google.com',RPC='snAcKc',LIMIT=100;
const BASE=/^https:\/\/lh3\.googleusercontent\.com\/pw\/[A-Za-z0-9_-]+$/,SAFE=/^[A-Za-z0-9_-]+$/;
const headers={'Access-Control-Allow-Origin':'https://chishaw.github.io','Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Allow-Headers':'Authorization, Content-Type','Cache-Control':'no-store','Content-Type':'application/json','Vary':'Origin'};
const reply=(data,status=200)=>new Response(JSON.stringify(data),{status,headers});
function readArray(text,start){
  let depth=0,string=false,escape=false;
  for(let i=start;i<text.length;i++){
    const ch=text[i];
    if(string){if(escape)escape=false;else if(ch==='\\')escape=true;else if(ch==='"')string=false;continue}
    if(ch==='"')string=true;else if(ch==='[')depth++;else if(ch===']'&&--depth===0)return JSON.parse(text.slice(start,i+1));
  }
  throw Error('Incomplete JSON');
}
function item(base,w,h,meta,uid){
  if(typeof base!=='string'||!BASE.test(base)||!Number.isFinite(w)||!Number.isFinite(h)||w<=0||h<=0)return null;
  const isVideo=!!meta&&Object.prototype.hasOwnProperty.call(meta,'76647426');
  return {url:base+'=w1920-h1200',width:w,height:h,...(typeof uid==='string'?{uid}:{}),isVideo,videoUrl:isVideo?base+'=dv':null};
}
function pageData(data){
  if(!Array.isArray(data)||!Array.isArray(data[1])||data.length<3)throw Error('Missing media list');
  const items=[];let valid=true;
  for(const e of data[1]){
    const p=Array.isArray(e)&&Array.isArray(e[1])?item(e[1][0],e[1][1],e[1][2],e[9],e[0]):null;
    if(p)items.push(p);else valid=false;
  }
  const raw=data[2];if(raw!=null&&typeof raw!=='string')throw Error('Invalid continuation');
  return {items,cursor:raw||null,valid};
}
function initialData(html){
  const fallback=new Map();let chosen=null;
  for(const m of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)){
    const s=m[1];if(!/AF_initDataCallback\s*\(/.test(s)||!/key\s*:\s*['"]ds:1['"]/.test(s))continue;
    for(const m of s.matchAll(/"(https:\/\/lh3\.googleusercontent\.com\/pw\/[A-Za-z0-9_-]+)"\s*,\s*(\d+)\s*,\s*(\d+)/g)){
      const p=item(m[1],+m[2],+m[3],null,null);
      if(p&&!fallback.has(p.url)){delete p.isVideo;delete p.videoUrl;fallback.set(p.url,p)}
    }
    try{
      const match=/\bdata\s*:\s*(?=\[)/.exec(s);if(!match)continue;
      const page=pageData(readArray(s,match.index+match[0].length));
      if(!chosen||page.items.length>chosen.items.length)chosen=page;
    }catch{}
  }
  if(chosen&&chosen.valid&&chosen.items.length)return chosen;
  if(chosen)for(const p of chosen.items)fallback.set(p.url,p);
  return {items:[...fallback.values()],cursor:chosen?.cursor||null,valid:false};
}
async function fetchText(url,init={}){
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),18000);
  try{const response=await fetch(url,{...init,redirect:'manual',signal:controller.signal});return {response,text:response.ok?await response.text():''}}
  finally{clearTimeout(timer)}
}
async function getAlbum(link){
  let url=new URL(link);
  for(let i=0;i<6;i++){
    if(url.protocol!=='https:'||!['photos.app.goo.gl','photos.google.com'].includes(url.hostname)||url.username||url.password||url.port)throw Error('Invalid album URL');
    const {response,text}=await fetchText(url,{headers:{'User-Agent':'Mozilla/5.0',Accept:'text/html'}});
    if(response.status>=300&&response.status<400){const loc=response.headers.get('location');if(!loc)throw Error('Invalid redirect');url=new URL(loc,url);continue}
    if(!response.ok)throw Error('Album request failed');
    return {html:text,url};
  }
  throw Error('Too many redirects');
}
function sessionFrom(html,url,cursor){
  const match=/snAcKc[^}]*?request:\s*\[\s*"([A-Za-z0-9_-]+)"\s*,\s*null\s*,\s*null\s*,\s*"([A-Za-z0-9_-]+)"/s.exec(html);
  const album=match?.[1]||url.pathname.match(/^\/share\/([A-Za-z0-9_-]+)\/?$/)?.[1],key=match?.[2]||url.searchParams.get('key');
  if(!album||!key||!SAFE.test(album)||!SAFE.test(key))throw Error('Missing paging context');
  return {album,key,cursor,page:1,expires:Date.now()+3600000,sid:html.match(/"FdrFJe":"(-?\d+)"/)?.[1]||'',build:html.match(/boq_photosuiserver_[0-9._a-zA-Z]+/)?.[0]||''};
}
async function cryptoKey(env){
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('ambient-paging-v1\0'+env.ACCESS_TOKEN+'\0'+env.ALBUM_URL));
  return crypto.subtle.importKey('raw',digest,'AES-GCM',false,['encrypt','decrypt']);
}
async function seal(state,env){
  const iv=crypto.getRandomValues(new Uint8Array(12)),cipher=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},await cryptoKey(env),new TextEncoder().encode(JSON.stringify(state))));
  const bytes=new Uint8Array(12+cipher.length);bytes.set(iv);bytes.set(cipher,12);return btoa(String.fromCharCode(...bytes));
}
async function unseal(token,env){
  if(typeof token!=='string'||token.length>24000)throw Error('Invalid paging token');
  const bytes=Uint8Array.from(atob(token),c=>c.charCodeAt(0));
  const s=JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12)},await cryptoKey(env),bytes.slice(12))));
  if(!SAFE.test(s.album)||!SAFE.test(s.key)||typeof s.cursor!=='string'||!s.cursor||s.cursor.length>8000||!Number.isInteger(s.page)||s.page<1||s.page>=LIMIT||s.expires<Date.now())throw Error('Expired paging token');
  return s;
}
function rpcRequest(s){
  const url=new URL(HOST+'/_/PhotosUi/data/batchexecute');
  for(const [k,v] of Object.entries({rpcids:RPC,'source-path':'/share/'+s.album,hl:'en-US','soc-app':'165','soc-platform':'1','soc-device':'1',_reqid:String(100000+s.page),rt:'c'}))url.searchParams.set(k,v);
  if(s.sid)url.searchParams.set('f.sid',s.sid);if(s.build)url.searchParams.set('bl',s.build);
  const body=new URLSearchParams({'f.req':JSON.stringify([[[RPC,JSON.stringify([s.album,s.cursor,null,s.key]),null,'generic']]])});
  return {url,init:{method:'POST',headers:{'User-Agent':'Mozilla/5.0','Content-Type':'application/x-www-form-urlencoded;charset=UTF-8','X-Same-Domain':'1',Origin:HOST,Referer:HOST+'/'},body}};
}
function parseRPC(text){
  const re=/\[\s*\[\s*"wrb\.fr"/g;let m;
  while((m=re.exec(text))){
    try{const rows=readArray(text,m.index),row=rows.find(r=>Array.isArray(r)&&r[0]==='wrb.fr'&&r[1]===RPC&&typeof r[2]==='string');if(row)return pageData(JSON.parse(row[2]))}catch{}
  }
  throw Error('Unrecognized paging response');
}
async function first(env){
  const {html,url}=await getAlbum(env.ALBUM_URL),data=initialData(html);
  if(!data.items.length)throw Error('No matching album items');
  let nextCursor=null,complete=data.valid&&!data.cursor,warning=data.valid?null:'Initial metadata could not be verified';
  if(data.cursor){
    try{nextCursor=await seal({...sessionFrom(html,url,data.cursor),valid:data.valid},env)}catch{warning='Pagination context unavailable'}
    complete=false;
  }
  return {photos:data.items,paginationVersion:1,page:1,nextCursor,complete,warning};
}
async function more(token,env){
  const s=await unseal(token,env),{url,init}=rpcRequest(s),{response,text}=await fetchText(url,init);
  if(!response.ok)throw Error('Continuation request failed');
  const data=parseRPC(text),page=s.page+1;
  if(data.cursor===s.cursor||!data.valid||(!data.items.length&&data.cursor))throw Error('Incomplete continuation page');
  const limited=!!data.cursor&&page>=LIMIT,nextCursor=data.cursor&&!limited?await seal({...s,cursor:data.cursor,page},env):null;
  return {photos:data.items,paginationVersion:1,page,nextCursor,complete:s.valid!==false&&!data.cursor,warning:limited?'100-page safety limit reached':null};
}
export default {
  async fetch(request,env){
    if(request.method==='OPTIONS')return new Response(null,{status:204,headers});
    if(new URL(request.url).pathname!=='/album'||!['GET','POST'].includes(request.method))return reply({error:'Not found'},404);
    if(!env.ALBUM_URL||!env.ACCESS_TOKEN||env.ACCESS_TOKEN.length<24)return reply({error:'Worker not configured'},503);
    if(request.headers.get('Authorization')!=='Bearer '+env.ACCESS_TOKEN)return reply({error:'Unauthorized'},401);
    try{
      let result;
      if(request.method==='GET')result=await first(env);
      else{
        const raw=await request.text();if(raw.length>25000)return reply({error:'Invalid paging request'},400);
        const body=JSON.parse(raw);if(typeof body.cursor!=='string')return reply({error:'Missing paging token'},400);
        result=await more(body.cursor,env);
      }
      return reply({...result,checkedAt:new Date().toISOString()});
    }catch{return reply({error:request.method==='POST'?'Could not retrieve continuation page':'Could not retrieve the album'},502)}
  }
};
