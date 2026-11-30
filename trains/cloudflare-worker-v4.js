// Ravinia Railway Worker v4. Set METRA_API_KEY as a Cloudflare secret.
const BASE="https://gtfspublic.metrarr.com/gtfs/public/";
const SCHEDULE="https://schedules.metrarail.com/gtfs/schedule.zip";
const DEC=new TextDecoder(), ORIGIN="https://chishaw.github.io";
const DISCLAIMER="Independent app; not sponsored or operated by Metra.";
function pb(b){
  let i=0;const o={};
  function v(){let n=0n,s=0n;while(i<b.length&&s<70n){let x=b[i++];n|=BigInt(x&127)<<s;if(!(x&128))return n;s+=7n}throw Error("varint")}
  while(i<b.length){const t=Number(v()),f=t>>>3,w=t&7;let x;if(!f)throw Error("tag");
    if(w===0)x=v();else if(w===2){let l=Number(v());if(l<0||i+l>b.length)throw Error("length");x=b.subarray(i,i+l);i+=l}
    else if(w===5||w===1){let l=w===5?4:8;if(i+l>b.length)throw Error("length");let d=new DataView(b.buffer,b.byteOffset+i,l);x=w===5?d.getFloat32(0,true):d.getFloat64(0,true);i+=l}else throw Error("wire");
    (o[f]||=[]).push(x)
  }return o
}
const val=(o,f)=>o[f]?.[0], msg=(o,f)=>val(o,f) instanceof Uint8Array?pb(val(o,f)):{}, str=(o,f)=>val(o,f) instanceof Uint8Array?DEC.decode(val(o,f)):null, num=(o,f)=>val(o,f)==null?null:Number(val(o,f)), signed=(o,f)=>typeof val(o,f)==="bigint"?Number(BigInt.asIntN(32,val(o,f))):null;
const trip=t=>({tripId:str(t,1),routeId:str(t,5),directionId:num(t,6),startDate:str(t,3),startTime:str(t,2),relationship:num(t,4)||0});
const up=t=>t.routeId==="UP-N"||(!t.routeId&&/^UP-N_/.test(t.tripId||""));
const event=e=>({time:num(e,2),delay:signed(e,1),uncertainty:num(e,3)});
async function feed(name,key){let u=new URL(BASE+name);u.searchParams.set("api_token",key);let r=await fetch(u,{redirect:"manual"});if(!r.ok)throw Error("HTTP "+r.status);let d=pb(new Uint8Array(await r.arrayBuffer())),h=msg(d,1);if(!str(h,1))throw Error("Invalid header");return {timestamp:num(h,3),incrementality:num(h,2)||0,entities:(d[2]||[]).map(pb)}}
function text(t){return (t[1]||[]).map(b=>{let q=pb(b);return {text:str(q,1),language:str(q,2)}}).filter(q=>q.text)}
async function live(key){
  const names=["positions","tripupdates","alerts"], out={version:4,checkedAt:new Date().toISOString(),disclaimer:DISCLAIMER,feeds:{}};
  const results=await Promise.allSettled(names.map(n=>feed(n,key)));
  for(let i=0;i<3;i++){let r=results[i],n=names[i];if(r.status!=="fulfilled"){out.feeds[n]={ok:false};continue}let d=r.value;out.feeds[n]={ok:true,timestamp:d.timestamp,incrementality:d.incrementality};
    if(n==="positions")out.trains=d.entities.filter(e=>e[4]&&!num(e,2)).map(e=>{let v=msg(e,4),p=msg(v,2);return {...trip(msg(v,1)),vehicleId:str(msg(v,8),1),latitude:num(p,1),longitude:num(p,2),bearing:num(p,3),speedMph:p[5]?num(p,5)*2.23694:null,timestamp:num(v,5),stopId:str(v,7),stopSequence:num(v,3),status:num(v,4)}}).filter(up);
    if(n==="tripupdates")out.trips=d.entities.filter(e=>e[3]&&!num(e,2)).map(e=>{let u=msg(e,3);return {...trip(msg(u,1)),timestamp:num(u,4),delay:signed(u,5),stops:(u[2]||[]).map(raw=>{let s=pb(raw);return {stopId:str(s,4),sequence:num(s,1),arrival:event(msg(s,2)),departure:event(msg(s,3)),relationship:num(s,5)||0}})}}).filter(up);
    if(n==="alerts")out.alerts=d.entities.filter(e=>e[5]&&!num(e,2)).map(e=>{let a=msg(e,5);return {id:str(e,1),periods:(a[1]||[]).map(raw=>{let p=pb(raw);return {start:num(p,1),end:num(p,2)}}),selectors:(a[5]||[]).map(raw=>{let s=pb(raw);return {routeId:str(s,2),stopId:str(s,5),trip:trip(msg(s,4)),agencyId:str(s,1)}}),header:text(msg(a,10)),description:text(msg(a,11))}}).filter(a=>a.selectors.some(s=>s.routeId==="UP-N"||up(s.trip)||(!s.routeId&&!s.trip.tripId&&!s.stopId)));
  }out.success=!!(out.feeds.positions?.ok||out.feeds.tripupdates?.ok);return out
}
function csvLine(line){let a=[],s="",q=false;for(let i=0;i<line.length;i++){let c=line[i];if(c==='"'){if(q&&line[i+1]==='"'){s+='"';i++}else q=!q}else if(c===","&&!q){a.push(s.trim());s=""}else s+=c}a.push(s.trim());return a}
function csv(s,accept=()=>true){let lines=s.replace(/^\uFEFF/,"").split(/\r?\n/),h=csvLine(lines[0]);return lines.slice(1).filter(l=>l.trim()&&accept(l)).map(l=>Object.fromEntries(csvLine(l).map((v,i)=>[h[i],v])))}
async function unzip(buf,wanted){let d=new DataView(buf),b=new Uint8Array(buf),e=buf.byteLength-22;while(e>=Math.max(0,buf.byteLength-65557)&&d.getUint32(e,true)!==0x06054b50)e--;if(e<0||d.getUint32(e,true)!==0x06054b50)throw Error("ZIP directory");let n=d.getUint16(e+10,true),i=d.getUint32(e+16,true),out={};for(let j=0;j<n;j++){if(d.getUint32(i,true)!==0x02014b50)throw Error("ZIP entry");let method=d.getUint16(i+10,true),size=d.getUint32(i+20,true),rawSize=d.getUint32(i+24,true),nl=d.getUint16(i+28,true),xl=d.getUint16(i+30,true),cl=d.getUint16(i+32,true),off=d.getUint32(i+42,true),name=DEC.decode(b.subarray(i+46,i+46+nl));i+=46+nl+xl+cl;if(!wanted.includes(name))continue;if(rawSize>20e6)throw Error("ZIP too large");if(d.getUint32(off,true)!==0x04034b50)throw Error("ZIP local header");let start=off+30+d.getUint16(off+26,true)+d.getUint16(off+28,true),bytes=b.subarray(start,start+size);if(method===8){let stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw"));bytes=new Uint8Array(await new Response(stream).arrayBuffer())}else if(method!==0)throw Error("ZIP method");if(bytes.length!==rawSize)throw Error("ZIP size");out[name]=DEC.decode(bytes)}if(wanted.some(n=>out[n]==null))throw Error("Missing GTFS table");return out}
async function schedule(){let r=await fetch(SCHEDULE,{redirect:"follow"});if(!r.ok)throw Error("Schedule HTTP "+r.status);let data=await unzip(await r.arrayBuffer(),["trips.txt","stop_times.txt","stops.txt","calendar.txt","calendar_dates.txt","shapes.txt"]);let trips={},stops={},shapes={},ids=new Set(),services=new Set(),shapeIds=new Set();
  for(let t of csv(data["trips.txt"],l=>/^"?UP-N"?\s*,/.test(l))){if(t.route_id!=="UP-N")continue;trips[t.trip_id]={service:t.service_id,direction:Number(t.direction_id),destination:t.trip_headsign,shape:t.shape_id,stops:[]};services.add(t.service_id);shapeIds.add(t.shape_id)}
  for(let s of csv(data["stop_times.txt"],l=>/^"?UP-N_/.test(l))){let t=trips[s.trip_id];if(!t)continue;t.stops.push([s.stop_id,s.arrival_time,s.departure_time,Number(s.pickup_type||0),Number(s.drop_off_type||0),Number(s.stop_sequence)]);ids.add(s.stop_id)}
  for(let t of Object.values(trips))t.stops.sort((a,b)=>a[5]-b[5]);
  for(let s of csv(data["stops.txt"]))if(ids.has(s.stop_id))stops[s.stop_id]={name:s.stop_name,lat:Number(s.stop_lat),lon:Number(s.stop_lon)};
  for(let s of csv(data["shapes.txt"],l=>/^"?UP-N_/.test(l)))if(shapeIds.has(s.shape_id))(shapes[s.shape_id]||=[]).push([Number(s.shape_pt_lat),Number(s.shape_pt_lon),Number(s.shape_pt_sequence)]);
  for(let k of Object.keys(shapes))shapes[k]=shapes[k].sort((a,b)=>a[2]-b[2]).map(a=>a.slice(0,2));
  let calendar=csv(data["calendar.txt"]).filter(c=>services.has(c.service_id)),exceptions=csv(data["calendar_dates.txt"]).filter(c=>services.has(c.service_id));
  if(!Object.keys(trips).length||!stops.RAVINIA||!stops.OTC||!Object.keys(shapes).length)throw Error("Incomplete UP-N schedule");
  return {version:4,source:SCHEDULE,checkedAt:new Date().toISOString(),sourceModified:r.headers.get("last-modified"),disclaimer:DISCLAIMER,trips,stops,shapes,calendar,exceptions}
}
const pending=new Map();
function json(o,status=200,ttl=0){return new Response(JSON.stringify(o),{status,headers:{"Content-Type":"application/json; charset=utf-8","Access-Control-Allow-Origin":ORIGIN,"Cache-Control":ttl?"public, max-age="+ttl:"no-store","X-Content-Type-Options":"nosniff"}})}
async function cached(request,path,ttl,make){let key=new Request(new URL(path,request.url).href),cache=caches.default,hit=await cache.match(key);if(hit)return hit;if(!pending.has(path))pending.set(path,(async()=>{try{let data=await make(),r=json(data,data.success===false?502:200,data.success===false?0:ttl);if(r.ok)await cache.put(key,r.clone());return r}catch{return json({version:4,success:false,error:"Upstream data unavailable"},502)}finally{pending.delete(path)}})());return (await pending.get(path)).clone()}
export default {async fetch(request,env){let path=new URL(request.url).pathname;if(request.method!=="GET")return json({error:"GET only"},405);if(path==="/schedule")return cached(request,path,21600,schedule);if(path==="/live"||path==="/"){if(!env.METRA_API_KEY)return json({error:"METRA_API_KEY missing"},500);return cached(request,"/live",30,()=>live(env.METRA_API_KEY.trim()))}return json({error:"Not found"},404)}};
