
/* Independent illustrated toy track routes. No real railway data is changed. */
(function(){
'use strict';
const defs={
 country:{name:['Countryside','כפר','Campo'],d:'M90 190H610',loop:false},
 oval:{name:['Oval loop','מסילה מעגלית','Circuito oval'],d:'M190 65H510C675 65 675 315 510 315H190C25 315 25 65 190 65Z',loop:true},
 eight:{name:['Figure eight','מסילת שמונה','Figura de ocho'],d:'M350 190C180 5 40 45 40 190S180 375 350 190S660 5 660 190S520 375 350 190Z',loop:true},
 tunnel:{name:['Mountain tunnel','מנהרה בהר','Túnel de montaña'],d:'M65 300Q145 300 190 210T350 140T510 210T635 100',loop:false},
 bridge:{name:['River bridge','גשר מעל נהר','Puente sobre río'],d:'M65 255Q150 255 230 190H470Q550 190 635 125',loop:false},
 station:{name:['Two stations','שתי תחנות','Dos estaciones'],d:'M65 240H635',loop:false},
 switch:{name:['Switching yard','מסילה מתפצלת','Desvío de vías'],d:'M65 190H280C330 190 370 85 420 85H635',alt:'M65 190H280C330 190 370 295 420 295H635',loop:false}
};
const ROUTE_WIDTH=1120,ROUTE_HEIGHT=380,ROUTE_STRETCH=ROUTE_WIDTH/700;
const YARD_UP='M280 190C330 190 370 85 420 85H635',YARD_DOWN='M280 190C330 190 370 295 420 295H635',YARD_CLEAR=150;
// Shared approach is 215 units long. Allow at least 65 units of clearance for the whole toy train.
function canThrowYardSwitch(d){return d<=YARD_CLEAR}
const $t=id=>document.getElementById(id);
const lang=a=>a[['en','he','es'].indexOf(p.language)]||a[0];
const id=()=>Object.prototype.hasOwnProperty.call(defs,p.littleTrack)?p.littleTrack:'country';
const active=()=>p.littleMode&&p.playMode&&id()!=='country';
let distance=0,branch=false,requestedBranch=false,routeKey='',metric=null,length=0,lastFeature='',gateDown=false,manualGate=false,signalHalted=false;
function route(k=id(),b=branch){return b&&defs[k].alt?defs[k].alt:defs[k].d}
function reset(){distance=0;routeKey='';metric=null;lastFeature='';gateDown=false;manualGate=false;signalHalted=false;branch=requestedBranch=false;play.dir=1;play.atSignal=false;play.gate=false;play.signal=false;stopCrossingBell()}
function rails(d){return '<path d="'+d+'" fill="none" stroke="#ac9475" stroke-width="21" stroke-linecap="round" stroke-linejoin="round"/><path d="'+d+'" fill="none" stroke="#776958" stroke-width="17" stroke-dasharray="3 9"/><path d="'+d+'" fill="none" stroke="#6c6960" stroke-width="11"/><path d="'+d+'" fill="none" stroke="#c4b497" stroke-width="6"/>'}
function tree(x,y){return '<g transform="translate('+x+' '+y+')"><rect x="-4" y="0" width="8" height="24" fill="#876c4d"/><circle cy="-8" r="19" fill="#71955c"/><circle cx="-10" cy="2" r="12" fill="#63844e"/></g>'}
function house(x,y){return '<g transform="translate('+x+' '+y+')"><rect x="-39" y="-23" width="78" height="42" rx="2" fill="#d7b78c" stroke="#947759"/><path d="M-47 -23L0 -54L47 -23Z" fill="#996047"/><rect x="-9" y="-10" width="18" height="29" fill="#785c40"/><rect x="-30" y="-12" width="15" height="15" fill="#ffe8a3"/><rect x="15" y="-12" width="15" height="15" fill="#ffe8a3"/></g>'}
function target(kind,x,y,art,r=45){return '<g role="button" tabindex="0" data-scene="'+kind+'" aria-label="'+kind+'"><circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="transparent"/>'+art+'</g>'}
function scenery(k,preview=false){
 const night=!preview&&p.sceneryNight;
 let s='<rect width="700" height="380" rx="15" fill="'+(night?'#a1b3b5':'#deead1')+'"/><path d="M0 110Q150 10 300 95T700 80V380H0Z" fill="'+(night?'#859f97':'#b9cda3')+'"/>';
 if(k==='tunnel')s+='<path d="M210 195L345 14L480 195Z" fill="#8d9b92"/><path d="M311 60L345 14L378 61L345 48Z" fill="#f6f0df"/>';
 if(k==='bridge')s+='<path d="M310 -20Q420 110 350 210T420 400" fill="none" stroke="#87b9c6" stroke-width="110"/><path d="M315 30l30 7m20 50l35 7m-40 210l30 6" stroke="#d3e8e5" stroke-width="4"/>';
 const sky=night?'<path d="M628 13a24 24 0 1 0 26 34A23 23 0 0 1 628 13Z" fill="#fff0c4"/>':'<circle cx="640" cy="38" r="23" fill="#e9c36e"/>';
 s+=target('sky',640,38,sky,35);
 for(const [x,y] of [[25,46],[90,345],[675,335],[680,80]])s+=target('tree',x,y,tree(x,y),32);
 if(k==='station'){s+=target('boarding',145,165,house(145,165),53)+target('boarding',555,165,house(555,165),53)}
 else if(k==='switch')s+=target('house',145,110,house(145,110),52);
 else if(k!=='tunnel')s+=target('house',350,k==='bridge'?75:115,house(350,k==='bridge'?75:115),52);
 return s;
}
function yardRails(preview){
 const down=preview?false:branch,wanted=preview?false:requestedBranch;
 let s=rails(YARD_UP)+rails(YARD_DOWN)+rails('M65 190H280');
 // Both branches are permanent; only the selected route's green guide changes.
 s+='<path d="'+(down?YARD_DOWN:YARD_UP)+'" fill="none" stroke="#3e8651" stroke-width="3.5" stroke-linecap="round" pointer-events="none"/>';
 // Movable point at the junction.
 s+='<path d="M260 190Q295 190 316 '+(down?206:174)+'" fill="none" stroke="#f2d27d" stroke-width="6" stroke-linecap="round" pointer-events="none"/>';
 for(const [lower,path,y] of [[false,YARD_UP,85],[true,YARD_DOWN,295]]){
  const selected=lower===down,pending=wanted!==down&&lower===wanted,kind=lower?'yardDown':'yardUp';
  const color=selected?'#438a52':pending?'#c68b2f':'#807a6b';
  s+='<g role="button" tabindex="0" data-scene="'+kind+'" aria-label="'+lang(lower?['Choose lower track','בחרו מסילה תחתונה','Elige la vía inferior']:['Choose upper track','בחרו מסילה עליונה','Elige la vía superior'])+'" aria-pressed="'+selected+'"><path d="'+path+'" fill="none" stroke="transparent" stroke-width="40" pointer-events="stroke"/><rect x="540" y="'+(y-51)+'" width="72" height="39" rx="15" fill="'+color+'" stroke="#fff7e4" stroke-width="2"/><path d="M555 '+(y-31)+'H592m-10 -10l10 10 -10 10" fill="none" stroke="#fff7e4" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></g>';
 }
 return s;
}
function yardLever(preview){
 const down=preview?false:branch,wanted=preview?false:requestedBranch,waiting=wanted!==down;
 const tipY=wanted?220:160;
 return target('switchTrack',435,190,'<rect x="396" y="149" width="78" height="83" rx="18" fill="#f8ebcf" stroke="#94632f" stroke-width="2"/><circle cx="415" cy="190" r="13" fill="#806b53"/><path d="M415 190L454 '+tipY+'" stroke="#805933" stroke-width="10" stroke-linecap="round"/><circle cx="454" cy="'+tipY+'" r="12" fill="'+(waiting?'#d59b36':'#be4e3b')+'" stroke="#fff3da" stroke-width="2"/><circle cx="405" cy="159" r="5" fill="'+(down?'#afa58f':'#438a52')+'"/><circle cx="405" cy="222" r="5" fill="'+(down?'#438a52':'#afa58f')+'"/>',55);
}
function art(k,preview=false){
 let s=scenery(k,preview);
 if(k==='switch')s+=yardRails(preview);
 if(k==='bridge')s+='<rect x="224" y="165" width="252" height="50" rx="4" fill="#a87e58" stroke="#846448" stroke-width="4"/>';
 if(k!=='switch')s+=rails(route(k,preview?false:branch));
 if(k==='eight')s+='<path d="M319 155L381 225" stroke="#987650" stroke-width="24"/>'+rails('M319 155L381 225');
 if(k==='bridge')s+='<path d="M229 164H471M229 216H471" stroke="#785e48" stroke-width="5"/>';
 if(k==='switch')s+=yardLever(preview);
 if(k==='station'||k==='oval'){
 const x=k==='station'?350:510,y=k==='station'?240:65;
 s+='<path d="M'+x+' '+(y-45)+'v90" stroke="#aaa89a" stroke-width="34"/>'+rails('M'+(x-25)+' '+y+'H'+(x+25));
 s+=target('gate',x+32,y-35,'<g transform="translate('+(x+32)+' '+(y-30)+')"><path d="M0 5V-25" stroke="#626961" stroke-width="5"/><g transform="rotate('+(gateDown?0:-65)+')"><path d="M0 0H-46" stroke="#fff2d6" stroke-width="7"/><path d="M-7 0h-9m-9 0h-9" stroke="#b84c3b" stroke-width="7"/></g><circle cy="-20" r="7" fill="'+(gateDown?'#bd4b3b':'#689451')+'"/></g>',38);
 }
 s+=target('signal',600,340,'<g transform="translate(600 340)"><rect x="-17" y="-30" width="34" height="49" rx="8" fill="#394740"/><circle cy="-18" r="9" fill="'+(play.signal?'#c34b3b':'#794a40')+'"/><circle cy="5" r="9" fill="'+(play.signal?'#435e49':'#73ac5b')+'"/></g>',32);
 return s;
}
function scene(){
 const k=id();
 // Widen the route scenery; compensate train transforms to preserve its shape.
 return '<svg x="0" y="0" width="'+ROUTE_WIDTH+'" height="'+ROUTE_HEIGHT+'" viewBox="0 0 700 380" preserveAspectRatio="none" id="littleRouteScene">'+art(k)+'<path id="littleRouteMetric" d="'+route()+'" fill="none" stroke="none"/><g id="toyMovingTrain" role="button" tabindex="0" aria-label="Toy train"></g>'+(k==='tunnel'?'<g pointer-events="none"><path d="M285 171L345 65L405 171L399 202H291Z" fill="#839188" stroke="#6b7b73" stroke-width="2"/><path d="M312 191V166A33 33 0 0 1 378 166V191" fill="#3e4a43" stroke="#a3afa5" stroke-width="6"/></g>':'')+'</svg>';
}
function getMetric(){
 const node=$t('littleRouteMetric');if(!node)return false;
 const key=id()+'|'+branch;
 if(metric!==node||key!==routeKey){metric=node;routeKey=key;length=metric.getTotalLength();distance=Math.max(0,Math.min(length,distance))}
 return length>0;
}
function position(g){
 if(!getMetric())return;
 const q=metric.getPointAtLength(distance),a=metric.getPointAtLength(Math.max(0,distance-1)),b=metric.getPointAtLength(Math.min(length,distance+1));
 const angle=Math.atan2(b.y-a.y,(b.x-a.x)*ROUTE_STRETCH)*180/Math.PI;
 // Train art already mirrors its nose according to play.dir.
 g.setAttribute('transform','translate('+q.x+' '+(q.y-4)+') scale('+(1/ROUTE_STRETCH)+' 1) rotate('+angle+') scale(.36)');
 const hidden=id()==='tunnel'&&q.x>300&&q.x<390;
 g.style.opacity=hidden?'0':'1';
}
function feature(){
 if(!getMetric())return '';
 const q=metric.getPointAtLength(distance);
 if(id()==='tunnel'&&q.x>270&&q.x<425)return 'tunnel';
 if(id()==='bridge'&&q.x>230&&q.x<470)return 'bridge';
 return '';
}
function crossing(manual=false){
 if(!active())return false;
 if(!getMetric())return false;
 const k=id(),q=metric.getPointAtLength(distance);
 const near=(k==='station'&&Math.abs(q.x-350)<65)||(k==='oval'&&Math.abs(q.x-510)<65&&q.y<110);
 const down=manualGate||near;
 if(down===gateDown)return false;
 gateDown=down;play.gate=down;
 if(down){if(manual||now()>=autoSoundResume)playPassClip('bell')}else stopCrossingBell();
 return true;
}
function advance(d,dir,delta,len,loop){
 let n=d+dir*delta,flip=false;
 if(loop){n=((n%len)+len)%len}
 else if(n>len){n=Math.max(0,2*len-n);dir=-1;flip=true}
 else if(n<0){n=Math.min(len,-n);dir=1;flip=true}
 return {d:n,dir,flip}
}
function tick(at){
 play.frame=0;if(!active()||!play.running||document.hidden){play.last=0;return}
 if(!getMetric()){play.frame=requestAnimationFrame(playTick);return}
 const dt=play.last?Math.min(.1,(at-play.last)/1000):0;play.last=at;
 if(id()==='switch'&&canThrowYardSwitch(distance)&&branch!==requestedBranch){branch=requestedBranch;play.drawKey='';renderPlay();getMetric()}
 const next=advance(distance,play.dir,dt*(PLAY_SPEEDS[p.playSpeed]||115)*.55,length,defs[id()].loop);
 distance=next.d;play.dir=next.dir;drawToyTrain(next.flip);
 if(crossing())renderPlay();
 const f=feature();if(f!==lastFeature){lastFeature=f;if(f==='bridge')shortSceneSound('clack');if(f==='tunnel')shortSceneSound('chime')}
 if(!play.frame)play.frame=requestAnimationFrame(playTick);
}
function reverse(){play.dir*=-1;drawToyTrain(true)}
function action(k){
 if(k==='boarding'){window.NOAM_LITTLE.openPassengers();return true}
 if(id()==='switch'&&['switchTrack','yardUp','yardDown'].includes(k)){
  requestedBranch=k==='switchTrack'?!requestedBranch:k==='yardDown';
  const waiting=branch!==requestedBranch&&!canThrowYardSwitch(distance);
  if(!waiting&&branch!==requestedBranch){branch=requestedBranch;metric=null}
  play.drawKey='';renderPlay();shortSceneSound('chime');
  if(window.NOAM_LITTLE)window.NOAM_LITTLE.trackStatus(waiting?lang(['Next trip!','בנסיעה הבאה!','¡En el próximo viaje!']):lang(requestedBranch?['Lower track!','מסילה תחתונה!','¡Vía inferior!']:['Upper track!','מסילה עליונה!','¡Vía superior!']));
  return true;
 }
 if(k==='gate'){manualGate=!manualGate;crossing(true);play.drawKey='';renderPlay();return true}
 if(k==='signal'){play.signal=!play.signal;if(play.signal){pauseToy();play.atSignal=true} else play.atSignal=false;play.drawKey='';renderPlay();playMessage(play.signal?'Red means stop.':'Green means go.',play.signal?'אדום פירושו עצור.':'ירוק פירושו סע.',play.signal?'Rojo significa alto.':'Verde significa avanzar.');return true}
 return false;
}
function open(){
 $t('littleTrackTitle').textContent=lang(['Choose a track','בחרו מסילה','Elige una vía']);
 $t('littleTrackGrid').innerHTML=Object.keys(defs).map(k=>'<button type="button" class="little-choice'+(id()===k?' selected':'')+'" data-track="'+k+'"><svg viewBox="0 0 700 380" aria-hidden="true">'+art(k,true)+'</svg><span>'+esc(lang(defs[k].name))+'</span></button>').join('');
 $t('littleTracks').showModal();
}
$t('littleTrackGrid').onclick=e=>{const b=e.target.closest('[data-track]');if(!b)return;const k=b.dataset.track;if(!defs[k])return;
 const running=play.running;
 stopCrossingBell();p.littleTrack=k;reset();play.x=PLAY_MIN;save();play.drawKey='';$t('littleTracks').close();renderPlay();if(running&&!toyMedia)startToyRecording();
};
window.NOAM_TRACKS={viewBox:'0 0 '+ROUTE_WIDTH+' '+ROUTE_HEIGHT,active,scene,position,tick,crossing,reverse,action,open,name:()=>lang(defs[id()].name),advance};
})();
