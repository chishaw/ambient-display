/* Ravinia Railway v20.3. Live with official schedule fallback only. */
(function(){
'use strict';

const API='https://ravinia-railway.cubland.workers.dev';
const mapIds=['KENOSHA','WINTHROP','ZION','WAUKEGAN','NCHICAGO','GRTLAKES','LAKEBLUFF','LKFOREST','FTSHERIDAN','HIGHWOOD','HIGHLANDPK','RAVINIA','BRAESIDE','GLENCOE','HUBARDWOOD','WINNETKA','INDIANHILL','KENILWORTH','WILMETTE','CENTRALST','EVANSTON','MAINST','ROGERPK','PETERSON','RAVENSWOOD','CLYBOURN','OTC'];
const idFor=Object.fromEntries(stations.map((s,i)=>[s.id,mapIds[i]]));
const TZ='America/Chicago';
const dateFmt=new Intl.DateTimeFormat('en-US',{timeZone:TZ,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
const clockDate=new Intl.DateTimeFormat('en-US',{timeZone:TZ,weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});
const dayFmt=new Intl.DateTimeFormat('en-US',{timeZone:TZ,weekday:'short'});
let schedule=null, geometry=null, live=null, lastPollError='', scheduleError='', active=[], liveBusy=false, scheduleBusy=false, lastPoll=0;
const history=new Map(), speedByKey=new Map(), midnightCache=new Map();
function parts(t){return Object.fromEntries(dateFmt.formatToParts(new Date(t)).filter(x=>x.type!=='literal').map(x=>[x.type,Number(x.value)]))}
function dateKey(t){const q=parts(t);return String(q.year)+String(q.month).padStart(2,'0')+String(q.day).padStart(2,'0')}
function utcDay(k){return Date.UTC(+k.slice(0,4),+k.slice(4,6)-1,+k.slice(6,8))}
function addDay(k,n){return new Date(utcDay(k)+n*86400000).toISOString().slice(0,10).replace(/-/g,'')}
function midnight(k){if(midnightCache.has(k))return midnightCache.get(k);const noon=utcDay(k)+18*3600000,q=parts(noon),offset=Date.UTC(q.year,q.month-1,q.day,q.hour,q.minute,q.second)-noon;let result=utcDay(k)-offset;if(midnightCache.size>30)midnightCache.clear();midnightCache.set(k,result);return result}
function stamp(k,s){if(!/^\d{1,3}:\d{2}:\d{2}$/.test(s||''))return null;const [h,m,x]=s.split(':').map(Number);return midnight(k)+(h*3600+m*60+x)*1000}
function validDate(k){return /^\d{8}$/.test(k||'')}
function activeService(service,k){if(!schedule||!validDate(k))return false;const ex=schedule.exceptions.find(e=>e.service_id===service&&e.date===k);if(ex)return String(ex.exception_type)==='1';let weekday=['sunday','monday','tuesday','wednesday','thursday','friday','saturday'][new Date(utcDay(k)).getUTCDay()];return schedule.calendar.some(c=>c.service_id===service&&k>=c.start_date&&k<=c.end_date&&String(c[weekday])==='1')}
function trainNo(id){const m=/^UP-N_UN(\d+)_/.exec(id||'');return m?m[1]:'?'}
function fresh(ts,limit=150){return Number.isFinite(ts)&&ts>0&&now()/1000-ts<=limit&&now()/1000-ts>=-30}
function feedFresh(name){const f=live&&live.feeds&&live.feeds[name];return !!(f&&f.ok&&f.incrementality===0&&fresh(f.timestamp,name==='alerts'?300:150))}
function validLive(){return live&&live.version===4&&live.feeds}
function dateLabel(ts){return ts?clockDate.format(new Date(ts*1000)):'unavailable'}
function validSchedule(s){return s&&s.version===4&&s.trips&&s.stops&&s.stops.RAVINIA&&s.stops.OTC&&s.shapes&&Array.isArray(s.calendar)&&Array.isArray(s.exceptions)}
function xy(lat,lon){return [lon*69.093*Math.cos(42.2*Math.PI/180),lat*69.093]}
function buildGeometry(s){
 let path=s.shapes['UP-N_IB_1']||Object.values(s.shapes)[0];if(!Array.isArray(path)||path.length<2)throw Error('No route shape');
 if(path[0][0]<path[path.length-1][0])path=path.slice().reverse();
 let pts=path.map(q=>xy(q[0],q[1])),dist=[0];
 for(let i=1;i<pts.length;i++)dist.push(dist[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
 function project(lat,lon){if(!Number.isFinite(lat)||!Number.isFinite(lon))return null;let q=xy(lat,lon),best=null;for(let i=1;i<pts.length;i++){let a=pts[i-1],b=pts[i],dx=b[0]-a[0],dy=b[1]-a[1],l=dx*dx+dy*dy;if(!l)continue;let f=Math.max(0,Math.min(1,((q[0]-a[0])*dx+(q[1]-a[1])*dy)/l)),error=Math.hypot(q[0]-a[0]-f*dx,q[1]-a[1]-f*dy);if(!best||error<best.error)best={mile:dist[i-1]+f*(dist[i]-dist[i-1]),error}}return best}
 let stopMiles={};for(let [id,q] of Object.entries(s.stops)){let z=project(q.lat,q.lon);if(z)stopMiles[id]=z.mile}
 let anchors=stations.map((st,i)=>({x:st.x,mile:stopMiles[mapIds[i]]})).filter(a=>Number.isFinite(a.mile));
 if(anchors.length<2||anchors.some((a,i)=>i&&a.mile<=anchors[i-1].mile))throw Error('Station geometry mismatch');
 function interp(v,from,to){if(v<=anchors[0][from])return anchors[0][to];for(let i=1;i<anchors.length;i++){const a=anchors[i-1],b=anchors[i];if(v<=b[from])return a[to]+(b[to]-a[to])*(v-a[from])/(b[from]-a[from])}return anchors[anchors.length-1][to]}
 return {project,stopMiles,toX:m=>interp(m,'mile','x'),toMile:x=>interp(x,'x','mile')};
}
function setSchedule(s){if(!validSchedule(s))throw Error('Worker schedule unavailable');let g=buildGeometry(s);schedule=s;geometry=g;scheduleError='';try{localStorage.setItem('ravinia-live-schedule-v4',JSON.stringify(s))}catch(e){}}
try{let saved=JSON.parse(localStorage.getItem('ravinia-live-schedule-v4')||'null');if(validSchedule(saved))setSchedule(saved)}catch(e){}
if(!schedule&&window.RAVINIA_BUNDLED_SCHEDULE){try{setSchedule(window.RAVINIA_BUNDLED_SCHEDULE)}catch(e){scheduleError='Bundled schedule unavailable'}}
async function get(path){let ctrl=typeof AbortController!=='undefined'?new AbortController():null,timer=ctrl?setTimeout(()=>ctrl.abort(),20000):null;try{let res=await fetch(API+path,{cache:'no-store',...(ctrl?{signal:ctrl.signal}:{})});if(!res.ok)throw Error('HTTP '+res.status);return await res.json()}finally{if(timer)clearTimeout(timer)}}
async function loadSchedule(){if(scheduleBusy)return;scheduleBusy=true;try{setSchedule(await get('/schedule'))}catch(e){scheduleError='Schedule unavailable: '+e.message}finally{scheduleBusy=false;render()}}
async function loadLive(){if(liveBusy)return;liveBusy=true;try{let data=await get('/live');if(!data||data.version!==4||!data.feeds)throw Error('Deploy Worker v4 first');live=data;lastPoll=now();lastPollError='';updateSpeed()}catch(e){lastPollError=e.message;live=null;history.clear();speedByKey.clear()}finally{liveBusy=false;render()}}
function keyFor(t){return (t.tripId||'')+'|'+(t.startDate||'')+'|'+(t.vehicleId||'')}
function updateSpeed(){if(!geometry||!feedFresh('positions'))return;const seen=new Set();for(let t of live.trains||[]){if(!fresh(t.timestamp,150))continue;let z=geometry.project(t.latitude,t.longitude);if(!z||z.error>.5)continue;let key=keyFor(t),old=history.get(key);seen.add(key);if(old&&t.timestamp>old.timestamp){let dt=t.timestamp-old.timestamp,spd=Math.abs(z.mile-old.mile)*3600/dt;if(dt>=8&&dt<=180&&spd<=90)speedByKey.set(key,{speed:spd,ts:t.timestamp});else speedByKey.delete(key)}if(!old||t.timestamp>old.timestamp)history.set(key,{mile:z.mile,timestamp:t.timestamp})}for(let k of history.keys())if(!seen.has(k)){history.delete(k);speedByKey.delete(k)}}
function updateFor(id,k){if(!feedFresh('tripupdates'))return null;let list=(live.trips||[]).filter(t=>t.tripId===id);let found=list.find(t=>t.startDate===k);if(!found&&k===dateKey(now())&&list.length===1&&!list[0].startDate)found=list[0];return found||null}
function cancelled(u){return u&&(u.relationship===3||u.relationship===7)}
function stopUpdate(u,id){return u&&u.stops&&u.stops.find(s=>s.stopId===id)}
function skipped(u,id){let s=stopUpdate(u,id);return !!(s&&s.relationship===1)}
function servesStation(row,u){return !!(row&&!skipped(u,row[0])&&!(Number(row[3])===1&&Number(row[4])===1))}
function scheduled(row,k,kind){return stamp(k,kind==='departure'?(row[2]||row[1]):(row[1]||row[2]))}
function eventTime(u,row,k,kind){let s=stopUpdate(u,row[0]);if(!s||s.relationship===1||s.relationship===2)return null;let ev=s[kind],base=scheduled(row,k,kind);if(ev&&Number.isFinite(ev.time)&&ev.time>0)return ev.time*1000;if(ev&&Number.isFinite(ev.delay)&&base!=null)return base+ev.delay*1000;return null}
function arrTime(u,row,k){let a=eventTime(u,row,k,'arrival');if(a!=null)return {time:a,source:'Live arrival prediction'};let d=eventTime(u,row,k,'departure');return d==null?null:{time:d,source:'Live departure prediction'} }
function direction(t){return t.direction===1?1:t.direction===0?-1:null}
function rowsWithMiles(trip){return trip.stops.map(r=>({row:r,mile:geometry.stopMiles[r[0]]})).filter(q=>Number.isFinite(q.mile))}
function tripSpan(trip,m){let rows=rowsWithMiles(trip);if(rows.length<2)return false;return m>=Math.min(rows[0].mile,rows[rows.length-1].mile)-.015&&m<=Math.max(rows[0].mile,rows[rows.length-1].mile)+.015}
function bracket(trip,m){let r=rowsWithMiles(trip);for(let i=1;i<r.length;i++){let a=r[i-1],b=r[i];if(m>=Math.min(a.mile,b.mile)&&m<=Math.max(a.mile,b.mile)&&Math.abs(b.mile-a.mile)>.0001)return {a,b,f:(m-a.mile)/(b.mile-a.mile)}}return null}
function scheduledPass(trip,k,m){let b=bracket(trip,m);if(!b)return null;let a=scheduled(b.a.row,k,'departure'),z=scheduled(b.b.row,k,'arrival');return a!=null&&z!=null&&z>=a?a+(z-a)*b.f:null}
function locationTarget(s){const sid=idFor[s.id];return {sid,mile:geometry.stopMiles[sid]}}
function trainEstimate(t,target){
 const {trip,k,u,mile,dir}=t;if(cancelled(u)||!tripSpan(trip,target.mile)||(target.mile-mile)*dir<-.10)return null;
 let row=target.sid&&trip.stops.find(r=>r[0]===target.sid),stopsHere=servesStation(row,u);
 let sched=row?scheduled(row,k,'arrival'):scheduledPass(trip,k,target.mile);
 if(stopsHere){let a=arrTime(u,row,k);if(a&&a.time>=now()-60000)return {...a,sched,stopsHere};}
 // For a pass-through or a stop lacking a direct prediction, use actual GPS and a
 // predicted downstream stop. Do not extrapolate beyond the train's route.
 let distance=(target.mile-mile)*dir;
 if(distance>=-.015){
  let candidates=rowsWithMiles(trip).filter(q=>(q.mile-target.mile)*dir>.02&&(q.mile-mile)*dir>.05&&!skipped(u,q.row[0]));
  for(let q of candidates){let a=arrTime(u,q.row,k);if(!a||a.time<=now())continue;let total=(q.mile-mile)*dir;if(total>20)break;let time=t.timestamp*1000+(a.time-t.timestamp*1000)*Math.max(0,distance)/total;if(time>=now()-15000&&time<=a.time)return {time,sched,stopsHere,source:stopsHere?'GPS + downstream estimate':'Estimated pass · GPS + prediction'};break}
  let speed=t.speed;if(Number.isFinite(speed)&&speed>=10&&speed<=85&&distance<=3){let time=t.timestamp*1000+Math.max(0,distance)/speed*3600000;if(time>=now()-15000&&time<=now()+10*60000)return {time,sched,stopsHere,source:stopsHere?'GPS arrival estimate':'Estimated pass · GPS speed'}}
 }
 if(sched!=null&&sched>=now())return {time:sched,sched,stopsHere,source:stopsHere?'Scheduled only':'Scheduled pass estimate'};
 return {time:null,sched,stopsHere,source:'Approaching · ETA unavailable'};
}
function buildActive(){if(!schedule||!geometry||!feedFresh('positions'))return [];let out=[];for(let v of live.trains||[]){let trip=schedule.trips[v.tripId];if(!trip||!fresh(v.timestamp,150))continue;let dir=direction(trip),k=v.startDate;if(!dir||!validDate(k))continue;let u=updateFor(v.tripId,k);if(cancelled(u))continue;let z=geometry.project(v.latitude,v.longitude);if(!z||z.error>.5)continue;let measured=speedByKey.get(keyFor(v)),speed=Number.isFinite(v.speedMph)&&v.speedMph>=0&&v.speedMph<=90?v.speedMph:measured&&fresh(measured.ts)?measured.speed:null;
 out.push({...v,id:trainNo(v.tripId),key:keyFor(v),trip,k,u,dir,mile:z.mile,pos:geometry.toX(z.mile),speed,source:'Live GPS'});}
 return out
}
// Schedule-based positions are display-only; never used as GPS or live ETA inputs.
let timelineCache=null,timelineDay='',timelineSchedule=null;
function scheduledMarkers(at){
 if(!schedule||!geometry)return [];
 const today=dateKey(at);
 if(timelineSchedule!==schedule||timelineDay!==today){
  timelineSchedule=schedule;timelineDay=today;timelineCache=[];
  for(const k of [addDay(today,-1),today])for(const [id,trip] of Object.entries(schedule.trips)){
   const dir=direction(trip);if(!dir||!activeService(trip.service,k))continue;
   const points=rowsWithMiles(trip).map(q=>({mile:q.mile,arr:scheduled(q.row,k,'arrival'),dep:scheduled(q.row,k,'departure')})).filter(q=>q.arr!=null&&q.dep!=null);
   if(points.length<2)continue;
   const start=points[0].dep,end=points[points.length-1].arr;if(end<=start)continue;
   timelineCache.push({id:trainNo(id),tripId:id,k,trip,dir,points,start,end});
  }
 }
 const out=[];
 for(const t of timelineCache){
  if(at<t.start||at>=t.end||cancelled(updateFor(t.tripId,t.k)))continue;
  let mile=null;
  for(let i=1;i<t.points.length;i++){
   const a=t.points[i-1],b=t.points[i];
   if(at>=a.arr&&at<=a.dep){mile=a.mile;break}
   if(at>=a.dep&&at<=b.arr&&b.arr>a.dep){mile=a.mile+(b.mile-a.mile)*(at-a.dep)/(b.arr-a.dep);break}
  }
  if(mile==null)continue;
  out.push({id:t.id,tripId:t.tripId,k:t.k,trip:t.trip,dir:t.dir,mile,pos:geometry.toX(mile),estimated:true,source:'Scheduled position estimate'});
 }
 return out;
}
function nextScheduled(s,dir){if(!schedule||!geometry)return [];let target=locationTarget(s),out=[],today=dateKey(now());for(let k of [-1,0,1,2].map(n=>addDay(today,n)))for(let [id,trip] of Object.entries(schedule.trips)){if(direction(trip)!==dir||!activeService(trip.service,k)||!tripSpan(trip,target.mile))continue;let u=updateFor(id,k);if(cancelled(u)||active.some(t=>t.tripId===id&&t.k===k))continue;let row=target.sid&&trip.stops.find(r=>r[0]===target.sid),stopsHere=servesStation(row,u),sched=row?scheduled(row,k,'arrival'):scheduledPass(trip,k,target.mile);if(sched==null)continue;let pred=stopsHere?arrTime(u,row,k):null,time=pred?pred.time:sched;if(time<now()-10000||time>now()+48*3600000)continue;out.push({id:trainNo(id),tripId:id,k,key:id+'|'+k,dir,time,sched,stopsHere,source:pred?pred.source:stopsHere?'Scheduled only':'Scheduled pass estimate',livePrediction:!!pred})}return out.sort((a,b)=>a.time-b.time)}
// Stopping status is independent of position accuracy, and follows the selected station.
function stationService(t,s){
 if(!t.trip||!Array.isArray(t.trip.stops)||!geometry)return 'unknown';
 const target=locationTarget(s);if(!target.sid||!Number.isFinite(target.mile))return 'unknown';
 const u=updateFor(t.tripId,t.k);
 const row=t.trip.stops.find(r=>r[0]===target.sid);
 if(servesStation(row,u))return 'stop';
 return tripSpan(t.trip,target.mile)?'pass':'other';
}
function approaching(s,dir){if(!geometry)return [];let target=locationTarget(s);let liveRows=active.filter(t=>t.dir===dir).map(t=>{let e=trainEstimate(t,target);return e?{...t,...e,livePrediction:e.time!=null&&!e.source.startsWith('Scheduled')}:null}).filter(Boolean);let list=liveRows.concat(nextScheduled(s,dir)).filter(t=>t.stopsHere===true);return list.sort((a,b)=>(a.time==null?Infinity:a.time)-(b.time==null?Infinity:b.time))}
function label(t){return t.stopsHere?'Stops here':'Passes through'}
function countdown(t){if(t.time==null)return 'ETA unavailable';let n=Math.ceil((t.time-now())/60000);return n<=0?'Due now':n>=60?Math.floor(n/60)+'h '+(n%60)+'m':n+' min'}
// Keep actual button nodes mounted across the two-second refresh loop.
const ambientChoices=new Map(),trackerChoices=new Map();
function ambientNextTrain(north,south){
 const host=$('cards');
 for(const [dir,items] of [[-1,north],[1,south]]){
  const key=String(dir),color=dir===-1?'north':'south',label=dir===-1?'← Northbound':'Southbound →';
  const t=items.filter(t=>t.stopsHere===true&&Number.isFinite(t.time)).sort((a,b)=>a.time-b.time)[0];
  let button=host.querySelector('button[data-ambient-direction="'+key+'"]');
  if(!button){
   if(dir===-1)host.replaceChildren();
   button=document.createElement('button');button.type='button';button.className='ambient-plaque '+color;button.dataset.ambientDirection=key;
   for(const cls of ['plaque-label','plaque-time','plaque-source']){const span=document.createElement('span');span.className=cls;button.appendChild(span)}
   button.onclick=e=>{e.stopPropagation();openAmbientPlaque(key)};
   host.appendChild(button);
  }
  if(t)ambientChoices.set(key,t);else ambientChoices.delete(key);
  const timing=t?Math.max(0,Math.ceil((t.time-now())/60000))+' min':'—';
  const source=t?(String(t.source).startsWith('Scheduled')?'Scheduled':String(t.source).toLowerCase().includes('estimate')?'Estimated':''):'';
  button.disabled=!t;
  button.setAttribute('aria-label',label+' next train '+timing+(source?' '+source:'')+(t?' · Show train details':''));
  for(const [i,value] of [label,timing,source].entries())if(button.children[i].textContent!==value)button.children[i].textContent=value;
 }
}
function arrivalCard(s,dir,a){
 a=a.filter(t=>t.stopsHere===true);
 const t=a[0],title=dir===-1?'← NORTHBOUND':'SOUTHBOUND →',color=dir===-1?'north':'south',ambient=p.mode==='adult'&&p.ambient===true;
 const key=String(dir);if(t)trackerChoices.set(key,t);else trackerChoices.delete(key);
 let html='<article class="panel"'+(t?' role="button" tabindex="0" data-tracker-journey="'+key+'" aria-label="Show '+(dir===-1?'northbound':'southbound')+' train details"':'')+'><div class="meta '+color+'">'+title+'</div>';
 if(!t)return html+'<div class="big '+color+'">—</div><small>No upcoming train in available data</small></article>';
 const source=t.source==='Live arrival prediction'?'Live prediction':t.source==='Live departure prediction'?'Live prediction':t.source==='Scheduled only'?'Scheduled':t.source==='Scheduled pass estimate'?'Scheduled pass estimate':t.source;
 html+='<div class="big '+color+'">'+esc(countdown(t))+'</div><div>Train '+esc(t.id)+' · '+label(t)+'</div><small>'+esc(source)+(t.time!=null?' · '+fmt(t.time):'')+'</small>';
 if(!ambient&&t.sched!=null&&(t.time!==t.sched||!source.startsWith('Scheduled')))html+='<small class="adultonly scheduled-detail" style="display:block">Scheduled '+(t.stopsHere?'':'pass ~')+fmt(t.sched)+'</small>';
 const next=a[1];if(next)trackerChoices.set(key+'-following',next);else trackerChoices.delete(key+'-following');if(!ambient&&next)html+='<div class="secondary-arrival" data-tracker-journey="'+key+'-following"><hr><div>Following: '+esc(next.id)+' · '+label(next)+' · '+esc(countdown(next))+'</div><small>'+esc(next.source)+'</small></div>';
 return html+'</article>';
}
const COMMUTE_STATIONS={RAVINIA:'Ravinia',BRAESIDE:'Braeside',HIGHLANDPK:'Highland Park'};
const departAt=t=>t.pd==null?t.dep:t.pd, arriveAt=t=>t.pa==null?t.arr:t.pa;
function ogilvieTrack(u){
 if(!u||cancelled(u))return null;
 const s=stopUpdate(u,'OTC');
 if(!s||skipped(u,'OTC'))return null;
 // Optional normalized, trip-specific departure assignment from an upstream feed.
 const raw=s.departureTrack??s.trackNumber??s.track;
 if(typeof raw!=='string'&&typeof raw!=='number')return null;
 const match=String(raw).trim().match(/^(?:track\s+)?(\d{1,2})$/i);
 if(!match)return null;
 const n=Number(match[1]);return n>=1&&n<=16?String(n):null;
}
function departureStatus(t){
 if(t.cancel)return {text:t.cancelReason||'Canceled / skipped',cls:'late'};
 if(t.pd==null)return {text:'Scheduled',cls:'muted'};
 const delta=Math.round((t.pd-t.dep)/60000);
 return {text:delta>0?delta+' min late':delta<0?Math.abs(delta)+' min early':'On time',cls:delta>0?'late':delta===0?'ontime':'muted'};
}
function commuterRow(t,when){
 const status=departureStatus(t),dep=esc(when(t.cancel?t.dep:departAt(t))),arr=arriveAt(t),validArrival=arr>=departAt(t);
 const track=t.dir===-1&&!t.cancel&&t.track?'<small class="commute-id commute-track">Track '+esc(t.track)+'</small>':'';
 const original=!t.cancel&&t.pd!=null&&t.pd!==t.dep?'<small class="commute-id">Sched. '+esc(when(t.dep))+'</small>':'';
 const arrivalSource=!t.cancel&&validArrival?(t.pa==null&&t.pd!=null?'Scheduled arrival':t.pa!=null&&t.pd==null?'Predicted arrival':''):'';
 return '<tr'+(t.cancel?' class="canceled-row"':'')+'><td><strong>'+esc(t.id)+'</strong>'+track+'</td><td><strong class="departure-time">'+dep+'</strong><small class="commute-id '+status.cls+'">'+esc(status.text)+'</small>'+original+'</td><td><strong>'+(t.cancel||!validArrival?'—':esc(when(arr)))+'</strong>'+(arrivalSource?'<small class="commute-id muted">'+esc(arrivalSource)+'</small>':'')+'</td></tr>';
}
function commuteTrips(sid,dir){
 if(!schedule)return [];
 const from=dir===-1?'OTC':sid,to=dir===-1?sid:'OTC',today=dateKey(now()),out=[],current=now();
 for(let offset of [-1,0,1,2]){
  let k=addDay(today,offset);
  for(let [id,trip] of Object.entries(schedule.trips)){
   if(direction(trip)!==dir||!activeService(trip.service,k))continue;
   let i=trip.stops.findIndex(r=>r[0]===from),j=trip.stops.findIndex(r=>r[0]===to);
   if(i<0||j<=i)continue;
   let a=trip.stops[i],b=trip.stops[j];if(Number(a[3])===1||Number(b[4])===1)continue;
   let dep=scheduled(a,k,'departure'),arr=scheduled(b,k,'arrival');if(dep==null||arr==null||arr<dep)continue;
   let u=updateFor(id,k),cancel=!!(cancelled(u)||skipped(u,from)||skipped(u,to)),cancelReason=cancelled(u)?'Canceled':skipped(u,from)?'Departure stop skipped':skipped(u,to)?'Arrival stop skipped':null;
   let pd=eventTime(u,a,k,'departure'),pa=eventTime(u,b,k,'arrival');
   if((cancel?dep:(pd==null?dep:pd))<current)continue;
   // Do not show a predicted arrival before the effective departure.
   if(pa!=null&&pa<(pd==null?dep:pd))pa=null;
   out.push({id:trainNo(id),key:id+'|'+k,dep,arr,pd,pa,cancel,cancelReason,track:dir===-1&&!cancel?ogilvieTrack(u):null,sid,dir,served:trip.stops.filter(r=>!skipped(u,r[0])).map(r=>r[0])});
  }
 }
 return out.sort((a,b)=>departAt(a)-departAt(b));
}
function alternativesFor(sid,dir,byStation){
 const base=byStation[sid].filter(t=>!t.cancel),first=base[0],fastest=base.filter(t=>arriveAt(t)>=departAt(t)).reduce((best,t)=>!best||arriveAt(t)<arriveAt(best)?t:best,null);
 const candidates=Object.keys(byStation).filter(k=>k!==sid).flatMap(k=>byStation[k].filter(t=>!t.cancel));
 // Only compare within the next 24 hours; never suggest the same trip as an earlier train.
 const limit=now()+24*3600000;
 const early=candidates.filter(t=>departAt(t)<=limit&&(!first||t.key!==first.key&&departAt(first)-departAt(t)>=600000)).sort((a,b)=>departAt(a)-departAt(b))[0];
 // Northbound alternative arrivals are at different stations, not equivalent destinations.
 // Compare arrival at Ogilvie for southbound only, with the fastest selected-station trip.
 const fast=dir===1&&fastest?candidates.filter(t=>departAt(t)<=limit&&t.key!==fastest.key&&arriveAt(t)>=departAt(t)&&arriveAt(fastest)-arriveAt(t)>=600000).sort((a,b)=>arriveAt(a)-arriveAt(b))[0]:null;
 const result=[];
 if(early)result.push({t:early,depGain:first?Math.floor((departAt(first)-departAt(early))/60000):null,arrGain:dir===1&&fastest&&arriveAt(early)>=departAt(early)?Math.floor((arriveAt(fastest)-arriveAt(early))/60000):null,base:first});
 if(fast){
  const existing=result.find(x=>x.t.key===fast.key&&x.t.sid===fast.sid);
  if(!existing)result.push({t:fast,depGain:first?Math.floor((departAt(first)-departAt(fast))/60000):null,arrGain:Math.floor((arriveAt(fastest)-arriveAt(fast))/60000),base:fastest});
 }
 return result;
}
function commuteLive(){
 let sid=COMMUTE_STATIONS[p.commuteSid]?p.commuteSid:'RAVINIA',name=COMMUTE_STATIONS[sid];
 // Support cached older HTML during an update.
 if(!$('commuteChoices')&&$('alternatives')&&$('alternatives').checked)sid=['RAVINIA','BRAESIDE','HIGHLANDPK'][Number($('commuteStation').value)-2]||sid;
 name=COMMUTE_STATIONS[sid];
 function table(dir){
  const byStation=Object.fromEntries(Object.keys(COMMUTE_STATIONS).map(k=>[k,commuteTrips(k,dir)])),trips=byStation[sid],next=trips.find(t=>!t.cancel),origin=dir===-1?'Ogilvie':name;
  const departure=next?departAt(next):null,minutes=departure==null?null:Math.max(0,Math.ceil((departure-now())/60000)),count=minutes==null?'No upcoming train':minutes===0?'Due now':'Next train in '+minutes+' min';
  const when=t=>fmt(t)+(dateKey(t)!==dateKey(now())?' · '+dayFmt.format(t):'');
  const nextHtml='<div class="commute-next '+(dir===-1?'north':'south')+'"><div class="commute-countdown">'+esc(count)+'</div>'+(next?'<small>Train '+esc(next.id)+' · Leaves '+esc(origin)+' '+esc(when(departure))+' · '+(next.pd==null?'Scheduled':'Live prediction')+'</small>':'<small>Check available service</small>')+'</div>';
  const options=alternativesFor(sid,dir,byStation).map(({t,depGain,arrGain,base})=>{
   const other=COMMUTE_STATIONS[t.sid],route=dir===-1?'Ogilvie → '+other:other+' → Ogilvie',benefits=[];
   if(depGain==null)benefits.push('Alternative service available');
   else if(depGain>=10)benefits.push('Leaves '+depGain+' min earlier');
   if(arrGain!=null&&arrGain>=10)benefits.push('Reaches Ogilvie '+arrGain+' min earlier');
   if(dir===1&&arrGain!=null&&arrGain<0)benefits.push('Reaches Ogilvie '+Math.abs(arrGain)+' min later than fastest '+name+' option');
   if(depGain!=null&&depGain<0)benefits.push('Leaves '+Math.abs(depGain)+' min later');
   const skip=!t.served.includes(sid)?' · Skips '+name:'';
   const allPred=t.pd!=null&&t.pa!=null&&(!base||base.pd!=null&&base.pa!=null),arrivalText=arriveAt(t)>=departAt(t)?when(arriveAt(t)):'Arrival unavailable';
   return '<div class="commute-alternative"><div class="alt-heading">'+esc(benefits[0]||'Alternative train')+'</div><div><strong>'+esc(route)+'</strong> · Train '+esc(t.id)+esc(skip)+'</div><small>'+esc(when(departAt(t)))+' → '+esc(arrivalText)+' · '+(allPred?'Predicted train times':'Includes scheduled times')+'</small>'+benefits.slice(1).map(x=>'<small>'+esc(x)+'</small>').join('')+'<small>'+esc(dir===-1?'Different arrival station; allow time to reach your final destination.':'Allow time to reach '+other+' before departure.')+'</small><button type="button" data-alt-station="'+t.sid+'">View '+esc(other)+'</button></div>';
  }).join('');
  const rows=trips.slice(0,5).map(t=>commuterRow(t,when)).join('');
  return '<article class="commute-panel"><div class="meta '+(dir===-1?'north':'south')+'">'+(dir===-1?'← NORTHBOUND':'SOUTHBOUND →')+'</div><h2>'+(dir===-1?'Ogilvie → '+name:name+' → Ogilvie')+'</h2>'+nextHtml+options+'<table><thead><tr><th>Train</th><th>Departure</th><th>Arrival</th></tr></thead><tbody>'+(rows||'<tr><td colspan="3">No upcoming trips in available schedule.</td></tr>')+'</tbody></table></article>';
 }
 const html='<div class="meta commute-warning">'+(feedFresh('tripupdates')?'Live predictions where available · otherwise scheduled':'Schedule only · live predictions unavailable')+'</div><div class="commute-grid">'+table(-1)+table(1)+'</div>';
 const el=$('departures');if(el.dataset.rendered!==html){el.innerHTML=html;el.dataset.rendered=html;}
}
function alertsHtml(){if(!feedFresh('alerts'))return 'Service alerts unavailable';let t=now()/1000,list=(live.alerts||[]).filter(a=>!a.periods.length||a.periods.some(p=>(p.start==null||p.start<=t)&&(p.end==null||p.end>=t)));if(!list.length)return 'No active UP-N alerts in feed';return list.map(a=>{let h=a.header.find(x=>x.language==='en')||a.header[0],d=a.description.find(x=>x.language==='en')||a.description[0];return [h&&h.text,d&&d.text].filter(Boolean).join(' — ')}).filter(Boolean).join(' • ')}
const alertBox=$('liveAlerts');
const detailClock=new Intl.DateTimeFormat('en-US',{timeZone:TZ,hour:'numeric',minute:'2-digit',hour12:true});
function detailTime(time){return time==null||!Number.isFinite(time)?'—':detailClock.format(new Date(time))+(dateKey(time)!==dateKey(now())?' · '+dayFmt.format(new Date(time)):'')}
function detailStop(id){return id==='OTC'?'Ogilvie':schedule.stops[id]?.name||id}
// Next served station inferred from position; skipped stops are excluded.
function nextServedStop(t,u){
 if(t.notStarted){const row=t.trip.stops[0],prediction=eventTime(u,row,t.k,'departure');return {sid:row[0],mile:geometry.stopMiles[row[0]],name:detailStop(row[0]),time:prediction??scheduled(row,t.k,'departure'),source:prediction!=null?'Predicted departure':'Scheduled departure'}}
 if(!Number.isFinite(t.mile)||![-1,1].includes(t.dir))return {name:'Unavailable',time:null,source:'Position unavailable'};
 const q=rowsWithMiles(t.trip).find(q=>(q.mile-t.mile)*t.dir>.025&&servesStation(q.row,u));
 if(!q)return {name:'No further stop',time:null,source:'At or near destination'};
 const row=q.row,at=now(),pred=arrTime(u,row,t.k),sched=scheduled(row,t.k,'arrival');
 let time=null,source='Arrival time unavailable';
 if(pred&&pred.time>=at-60000){time=pred.time;source='Predicted'}
 else{
  const e=!t.estimated?trainEstimate({...t,u},{sid:row[0],mile:q.mile}):null;
  if(e&&Number.isFinite(e.time)&&e.time>=at-60000){time=e.time;source=e.source.startsWith('Scheduled')?'Scheduled':e.source.toLowerCase().includes('estimate')?'Estimated':'Predicted'}
  else if(Number.isFinite(sched)&&sched>=at-60000){time=sched;source='Scheduled'}
 }
 return {sid:row[0],mile:q.mile,name:detailStop(row[0]),time,source};
}
function orderedJourneyRows(departure,observation,destination,next,dir){
 const onRoute=observation.source!=='Not on this route';
 const rows=[departure];
 if(onRoute&&observation.sid!==departure.sid&&observation.sid!==destination.sid)rows.push(observation);
 if(observation.sid===departure.sid)departure.observation=true;
 if(observation.sid===destination.sid)destination.observation=true;
 rows.push(destination);
 if(next.sid){
  const existing=rows.find(r=>r.sid===next.sid);
  if(existing){if(!existing.past){existing.next=true;if(existing.label!=='Departure')existing.label='Next stop · '+existing.label;existing.time=next.time;existing.source=next.source}}
  else rows.push({...next,label:'Next stop',next:true});
 }
 rows.sort((a,b)=>(a.mile-b.mile)*dir);
 if(!onRoute)rows.push(observation);
 return rows;
}
// GPS and schedule estimates describe progress, not an observed event timestamp.
function journeyProgress(t,sid,mile,kind,at,time){
 if(t.notStarted||!Number.isFinite(mile)||!Number.isFinite(t.mile))return false;
 const ahead=(t.mile-mile)*t.dir;
 if(t.estimated)return !(Number.isFinite(time)&&time>at)&&(ahead>.03||(kind==='arrival'&&ahead>=-.025&&Number.isFinite(time)&&time<=at));
 return ahead>.03||(kind==='arrival'&&t.stopId===sid&&t.status===1&&Math.abs(t.mile-mile)<.15);
}
function journeyEventTime(past,predicted,sched,at){
 if(!past)return {time:predicted??sched,source:predicted!=null?'Predicted':'Scheduled'};
 if(Number.isFinite(predicted)&&predicted<=at)return {time:predicted,source:'Last prediction'};
 if(Number.isFinite(sched)&&sched<=at)return {time:sched,source:'Scheduled time'};
 return {time:null,source:'Time unavailable'};
}
function journeyStageLabel(t,past,future,completed){
 return past?completed+(t.estimated?' (est.)':''):future;
}
function journeyDetails(t,s){
 const rows=t.trip.stops,first=rows[0],last=rows[rows.length-1],u=updateFor(t.tripId,t.k),target=locationTarget(s),at=now();
 const firstMile=geometry.stopMiles[first[0]],lastMile=geometry.stopMiles[last[0]];
 const dep=scheduled(first,t.k,'departure'),dp=eventTime(u,first,t.k,'departure');
 const arr=scheduled(last,t.k,'arrival'),ap=arrTime(u,last,t.k);
 const pastStart=journeyProgress(t,first[0],firstMile,'departure',at,dp??dep);
 const pastEnd=!skipped(u,last[0])&&journeyProgress(t,last[0],lastMile,'arrival',at,ap?.time??arr);
 const departure={sid:first[0],mile:firstMile,label:journeyStageLabel(t,pastStart,'Departure','Departed'),name:detailStop(first[0]),...journeyEventTime(pastStart,dp,dep,at),past:pastStart};
 const destination={sid:last[0],mile:lastMile,label:journeyStageLabel(t,pastEnd,'Arrival','Arrived'),name:detailStop(last[0]),...journeyEventTime(pastEnd,ap?.time,arr,at),past:pastEnd};
 if(skipped(u,last[0])){destination.label='Arrival skipped';destination.time=null;destination.source='Stop skipped'}
 const observation={sid:target.sid,mile:target.mile,observation:true,label:'Observation point',name:s.name,time:null,source:'Not on this route'};
 if(tripSpan(t.trip,target.mile)){
  const row=target.sid&&rows.find(r=>r[0]===target.sid),stopsHere=servesStation(row,u);
  const predicted=stopsHere?arrTime(u,row,t.k):null,sched=stopsHere?scheduled(row,t.k,'arrival'):scheduledPass(t.trip,t.k,target.mile);
  const past=journeyProgress(t,target.sid,target.mile,stopsHere?'arrival':'pass',at,predicted?.time??sched);
  observation.past=past;
  observation.label=stopsHere?journeyStageLabel(t,past,'Arrival','Arrived'):past?'Passed (est. time)':'Expected pass by';
  const estimate=!t.estimated&&!past?trainEstimate({...t,u},target):null;
  if(past)Object.assign(observation,journeyEventTime(true,predicted?.time,sched,at));
  else{observation.time=predicted?.time??estimate?.time??sched;observation.source=predicted?'Predicted':estimate?.time!=null&&!estimate.source.startsWith('Scheduled')?'Estimated':stopsHere?'Scheduled':'Schedule estimate'}
  if(!stopsHere&&past&&observation.time!=null)observation.source='Schedule estimate';
  if(!stopsHere&&past&&t.estimated)observation.label='Passed (est.)';
 }
 if(t.countdownArrival&&!observation.past&&observation.source!=='Not on this route'){
  observation.time=t.countdownArrival.time;
  const source=String(t.countdownArrival.source);
  observation.source=source.startsWith('Scheduled')?'Scheduled':source.toLowerCase().includes('estimate')?'Estimated':'Predicted';
 }
 const next=nextServedStop(t,u);
 return {direction:t.dir===1?'Southbound':'Northbound',destination:destination.name,rows:orderedJourneyRows(departure,observation,destination,next,t.dir),nextUnavailable:!next.sid?next.source:null}
}
function detailLive(id){
 const t=trains.find(t=>t.id===id);if(t)showJourney(t);
}
function showJourney(t){
 const j=journeyDetails(t,point());
 $('detailTitle').textContent='Train '+t.id+' · '+j.direction+' to '+j.destination;
 $('detailBody').innerHTML='<div class="journey-timeline">'+j.rows.map(r=>'<div class="journey-stop'+(r.observation?' journey-observation':'')+(r.next?' journey-next':'')+'"><div class="journey-dot" aria-hidden="true"></div><div class="journey-place"><small>'+esc(r.label)+'</small><strong>'+esc(r.name)+'</strong></div><div class="journey-time"><strong>'+esc(detailTime(r.time))+'</strong><small>'+esc(r.source)+'</small></div></div>').join('')+'</div>'+(j.nextUnavailable?'<small class="muted">'+esc(j.nextUnavailable)+'</small>':'');
 const dialog=$('details');if(!dialog.open)dialog.showModal()
}
// Use the exact trip and service date represented by the plaque, not just the train number.
function plaqueJourney(candidate){
 if(!candidate||!schedule||!geometry)return null;
 const trip=schedule.trips[candidate.tripId],k=candidate.k,u=updateFor(candidate.tripId,k);
 if(!trip||!validDate(k)||cancelled(u))return null;
 const matches=t=>t.tripId===candidate.tripId&&t.k===k;
 const current=trains.find(matches)||active.find(matches)||scheduledMarkers(now()).find(matches);
 if(current)return {...current,countdownArrival:candidate};
 const first=trip.stops[0],departure=eventTime(u,first,k,'departure')??scheduled(first,k,'departure');
 // A future train has not yet started according to the available timetable/prediction.
 // Do not assign a made-up in-progress position when neither GPS nor schedule supports one.
 const notStarted=Number.isFinite(departure)&&now()<departure;
 return {id:candidate.id,tripId:candidate.tripId,k,trip,dir:candidate.dir,mile:notStarted?geometry.stopMiles[first[0]]:null,estimated:true,notStarted,countdownArrival:candidate};
}
function openAmbientPlaque(key){
 if(p.mode!=='adult'||p.ambient!==true)return;
 openCandidateJourney(ambientChoices.get(key));
}
function openCandidateJourney(candidate){
 if(!candidate)return;
 try{
  const t=plaqueJourney(candidate);if(t){showJourney(t);return}
 }catch(error){console.warn('Train details unavailable',error)}
 // Always acknowledge a valid plaque tap, even if its trip changed during a feed refresh.
 $('detailTitle').textContent='Train '+candidate.id+' · '+(candidate.dir===-1?'Northbound':'Southbound');
 $('detailBody').innerHTML='<div class="journey-timeline"><div class="journey-stop journey-observation"><div class="journey-dot"></div><div class="journey-place"><small>Arrival</small><strong>'+esc(point().name)+'</strong></div><div class="journey-time"><strong>'+esc(detailTime(candidate.time))+'</strong><small>'+esc(candidate.source)+'</small></div></div></div><p class="muted">Full journey details are temporarily unavailable.</p>';
 const dialog=$('details');if(!dialog.open)dialog.showModal();
}
$('cards').addEventListener('click',e=>{
 if(p.mode!=='adult'||p.ambient===true)return;
 const hit=e.target.closest('[data-tracker-journey]');if(hit)openCandidateJourney(trackerChoices.get(hit.dataset.trackerJourney));
});
$('cards').addEventListener('keydown',e=>{
 if(p.mode!=='adult'||p.ambient===true||!['Enter',' '].includes(e.key))return;
 const hit=e.target.closest('[data-tracker-journey]');if(hit){e.preventDefault();openCandidateJourney(trackerChoices.get(hit.dataset.trackerJourney))}
});
detail=detailLive;commute=commuteLive;if($('alternatives'))$('alternatives').onchange=commuteLive;if($('commuteStation'))$('commuteStation').onchange=commuteLive;
render=function(){
 applyAppearance();let s=point();$('clock').textContent=fmt(now());$('heading').textContent=p.mode==='commute'?'Commuter departures':s.name;
 let pos=feedFresh('positions'),pred=feedFresh('tripupdates');
 $('status').textContent=(!schedule?'Schedule unavailable':pos&&pred?'Live GPS + predictions':pos?'Live GPS · scheduled times':pred?'Live predictions · estimated positions':liveBusy&&!lastPoll?'Connecting · schedule estimates':'Schedule estimates · GPS unavailable');
 if(p.mode==='adult'&&p.ambient===true)$('status').textContent=!schedule?'Schedule unavailable':pos?(pred?'Live GPS':'Live GPS · scheduled times'):pred?'Estimated positions · live predictions':liveBusy&&!lastPoll?'Connecting · schedule estimates':'Schedule estimates';
 let validThrough=schedule&&schedule.calendar.reduce((a,c)=>c.end_date>a?c.end_date:a,'');let expired=validThrough&&dateKey(now())>validThrough;if(expired)$('status').textContent='Schedule expired · '+$('status').textContent;
 $('note').textContent='Independent app · Not sponsored or operated by Metra · GPS '+dateLabel(live?.feeds?.positions?.timestamp)+' · Predictions '+dateLabel(live?.feeds?.tripupdates?.timestamp)+' · Schedule '+(schedule?(schedule.bundled?schedule.importedDate+' (bundled)':clockDate.format(new Date(schedule.checkedAt))):'unavailable')+(expired?' · SCHEDULE EXPIRED':'')+(lastPollError?' · Live connection: '+lastPollError:'')+(scheduleError?' · '+scheduleError:'');
 const alertText=alertsHtml();if(alertBox.textContent!==alertText)alertBox.textContent=alertText;
 if(!schedule||!geometry){trains=[];if(p.mode==='commute')$('departures').textContent='Official timetable unavailable. Retrying automatically.';else{if(p.mode==='adult'&&p.ambient===true)ambientNextTrain([],[]);else $('cards').innerHTML='<article class="panel"><h2>Train data unavailable</h2><p>Waiting for a valid official timetable.</p></article>';svg()}return}
 active=buildActive();trains=pos?active:scheduledMarkers(now());
 for(const t of trains)t.stationService=stationService(t,s);
 if(p.mode==='commute'){commuteLive();return}
 svg();const north=approaching(s,-1),south=approaching(s,1);
 if(p.mode==='adult'&&p.ambient===true)ambientNextTrain(north,south);
 else{const el=$('cards'),markup=arrivalCard(s,-1,north)+arrivalCard(s,1,south);if(el.dataset.trackerMarkup!==markup||!el.querySelector('.panel')){el.innerHTML=markup;el.dataset.trackerMarkup=markup;}}
};
// Keep the startup view chosen by the page.
mode(p.mode);
loadSchedule();loadLive();setInterval(loadLive,30000);setInterval(loadSchedule,30*60000);function resumeLive(){if(now()-lastPoll>30000||lastPollError)loadLive();if(!schedule||scheduleError)loadSchedule()}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)resumeLive()});window.addEventListener('online',resumeLive);window.addEventListener('pageshow',resumeLive);
})();
