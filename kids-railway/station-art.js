/* Station artwork copied from Ravinia Railway at 794ce2b584175d2c5c60f9afa49f58e1c07e8df5.
   Original simplified SVG elevations based on supplied reference photographs;
   other stations use a named generic depot, not a claim of architectural accuracy.
   No dependencies on the adult app's UI or weather logic. */
const NOAM_STATION_ART=(()=>{
'use strict';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let stations=[];
function raviniaDepot(x,c,state,y=267,scale=1){
 const dark=state.phase==='night',trim=dark?'#51443c':'#624c3b',roof=dark?'#504b46':state.phase==='day'?'#74645a':c.roof,light=dark?'#665d53':'#998579';
 let a='<g data-building="ravinia" transform="translate('+x+' '+y+') scale('+scale+')"><ellipse cx="0" cy="3" rx="164" ry="10" fill="'+c.rail+'" opacity=".16"/><path d="M-159 -3H147L169 8H-172Z" fill="'+c.tie+'"/><path d="M-172 8H169V13H-172Z" fill="'+trim+'" opacity=".65"/>';
 a+='<path d="M-126 -101H96V-8H-126Z" fill="'+c.house+'" stroke="'+trim+'" stroke-width="1.4"/><path d="M96 -101L132 -113V-19L96 -8Z" fill="'+c.house+'"/><path d="M96 -101L132 -113V-19L96 -8Z" fill="'+trim+'" opacity=".18"/><path d="M-126 -34H96V-8H-126Z M96 -34L132 -45V-19L96 -8Z" fill="'+trim+'"/>';
 for(let y=-94;y<-35;y+=5)a+='<path d="M-126 '+y+'H96 M96 '+y+'l36 -12" stroke="'+trim+'" opacity=".16" stroke-width=".8"/>';
 for(const wx of [-113,-86,-36,40,65])a+='<rect x="'+wx+'" y="-84" width="19" height="46" fill="'+trim+'"/><rect x="'+(wx+3)+'" y="-81" width="13" height="38" fill="'+c.window+'"/><path d="M'+(wx+9.5)+' -81v38 M'+(wx+3)+' -66h13" stroke="'+trim+'" stroke-width="1.7"/>';
 a+='<rect x="-63" y="-91" width="22" height="83" fill="'+trim+'"/><rect x="-59" y="-85" width="14" height="26" fill="'+c.window+'"/><rect x="-58" y="-52" width="12" height="37" fill="'+c.house+'" opacity=".45"/><rect x="1" y="-91" width="30" height="83" fill="'+trim+'"/><rect x="6" y="-85" width="20" height="33" fill="'+c.window+'"/><path d="M16 -85v33 M6 -69h20" stroke="'+trim+'" stroke-width="1.8"/><circle cx="26" cy="-43" r="1.8" fill="'+c.house+'"/><path d="M108 -88l15 -5v45l-15 5Z" fill="'+trim+'"/><path d="M111 -85l9 -3v37l-9 3Z" fill="'+c.window+'"/><path d="M115.5 -86v37" stroke="'+trim+'" stroke-width="1.2"/>';
 a+='<path d="M-159 -101L-91 -161L58 -170L158 -114L111 -101Z" fill="'+roof+'" stroke="'+trim+'" stroke-width="1.8"/><path d="M58 -170L158 -114L111 -101L75 -128Z" fill="'+trim+'" opacity=".28"/><path d="M-159 -101L111 -101L158 -114" fill="none" stroke="'+trim+'" stroke-width="6" stroke-linejoin="round"/><path d="M-91 -161L58 -170" stroke="'+light+'" stroke-width="2.4" stroke-linecap="round"/>';
 for(let y=-153;y<-107;y+=8){const x1=-91-(y+161)*1.08,x2=58+(y+170)*1.30;a+='<path d="M'+x1+' '+y+'L'+x2+' '+(y-3)+'" stroke="'+light+'" opacity=".48" stroke-width="1.2"/>'}
 a+='<path d="M-74 -145H-22V-115H-74Z" fill="'+c.house+'" stroke="'+trim+'"/><path d="M-22 -145L-10 -152V-122L-22 -115Z" fill="'+trim+'" opacity=".75"/><rect x="-58" y="-142" width="17" height="20" fill="'+trim+'"/><rect x="-54" y="-139" width="9" height="14" fill="'+c.window+'"/><path d="M-94 -146L-48 -218L-3 -155L-14 -145Z" fill="'+roof+'" stroke="'+trim+'" stroke-width="1.7"/><path d="M-48 -218L-3 -155L-14 -145L-39 -171Z" fill="'+trim+'" opacity=".28"/><path d="M-94 -146H-14L-3 -155" stroke="'+trim+'" stroke-width="4" fill="none"/>';
 for(let y=-207;y<-151;y+=8){const half=(y+218)*.59;a+='<path d="M'+(-48-half)+' '+y+'H'+(-48+half)+'" stroke="'+light+'" opacity=".55" stroke-width="1"/>'}
 a+='<path d="M-48 -218V-233 M-59 -232H-37 M-56 -235L-48 -232L-56 -229" fill="none" stroke="'+trim+'" stroke-width="1.6" stroke-linecap="round"/>';
 if(state.snow)a+='<path d="M-91 -161L58 -170L74 -161L-80 -154Z M-48 -218L-3 -155L-10 -156L-48 -208L-86 -148L-94 -146Z" fill="'+(dark?'#9ca6a3':'#ede9df')+'" opacity=".9"/>';
 for(const bx of [-121,-72,34,91])a+='<path d="M'+bx+' -101v19l17 -19 M'+bx+' -101v93" fill="none" stroke="'+trim+'" stroke-width="3.5" stroke-linejoin="round"/>';
 a+='<rect x="-20" y="-98" width="49" height="12" rx="1" fill="'+trim+'"/><text x="4.5" y="-89" text-anchor="middle" font-size="8.5" letter-spacing="1" font-family="Georgia,serif" fill="#eee3ca">RAVINIA</text><path d="M150 4V-108Q150 -132 164 -132Q176 -132 176 -117" stroke="'+trim+'" stroke-width="2.7" fill="none"/><path d="M169 -116h14l-3 -5h-8Z" fill="'+trim+'"/><rect x="171" y="-116" width="10" height="6" rx="2" fill="'+(dark||state.phase==='dusk'||state.phase==='dawn'?'#e9c57d':'#b5b0a0')+'"/>';
 return a+'</g>';
}
// Original simplified SVG elevations drawn from Jonathan's supplied reference photographs.
function customDepot(id){return ['ravinia','glencoe','highlandpark','kenilworth'].includes(id)}
function depotCenter(id,focus){const pad=customDepot(id)?180:90;return Math.max(pad,Math.min(1000-pad,focus))}
function namedDepot(id,x,c,state,y=267,scale=.84){
 if(id==='ravinia')return raviniaDepot(x,c,state,y,scale);
 const dark=state.phase==='night',trim=dark?'#51483f':'#655448',roof=dark?'#55595a':'#807b73',stone=dark?'#9e9b86':'#d9c8a7',brick=dark?'#80574b':'#a3624d',glass=c.window,snow=dark?'#aab9b8':'#eeeee5';
 const rect=(x,y,w,h,f)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+f+'" stroke="'+trim+'" stroke-width="1"/>';
 const path=(d,f)=>'<path d="'+d+'" fill="'+f+'" stroke="'+trim+'" stroke-width="1.5" stroke-linejoin="round"/>';
 const win=(x,y,w=21,h=34)=>rect(x,y,w,h,glass)+'<path d="M'+(x+w/2)+' '+y+'v'+h+' M'+x+' '+(y+h/2)+'h'+w+'" stroke="'+trim+'" stroke-width="1.6"/>';
 const sign=(name,x,y,w)=>rect(x-w/2,y-12,w,15,trim)+'<text x="'+x+'" y="'+(y-1)+'" font-family="Georgia,serif" text-anchor="middle" font-size="9" fill="#f3e8cf">'+esc(name)+'</text>';
 const snowcap=d=>state.snow?'<path d="'+d+'" fill="'+snow+'"/>':'';
 let a='<g data-building="'+id+'" transform="translate('+x+' '+y+') scale('+scale+')"><ellipse cx="0" cy="4" rx="170" ry="10" fill="'+c.rail+'" opacity=".15"/>';
 if(id==='glencoe'){
  a+=rect(-128,-82,260,78,brick)+path('M42 -82V-117L87 -167L147 -103V-4H42Z',brick);
  for(let j=-76;j<-7;j+=7)a+='<path d="M-128 '+j+'H132" stroke="'+trim+'" opacity=".22"/>';
  a+=rect(7,-208,19,95,brick)+path('M-70 -79L-48 -141H31L43 -79V-4H-70Z',brick);
  a+=path('M-166 -83L-95 -118L34 -119L87 -169L157 -102L144 -88L87 -153L43 -84Z',roof);
  a+=path('M-78 -141Q-25 -130 47 -141L-17 -222Z',roof)+snowcap('M-17 -222L47 -141L37 -142L-17 -212L-68 -142L-78 -141Z');
  a+=snowcap('M-166 -83L-95 -118L34 -119L87 -169L157 -102L150 -104L87 -161L38 -111L-92 -111Z');
  a+=win(-32,-133,22,25)+win(-31,-65,24,39)+win(60,-64,25,38)+win(105,-64,22,38);
  for(const q of [-141,-107,-74,43])a+=path('M'+q+' -82h13l-4 78h-14Z',stone);
  a+=rect(0,-52,26,48,trim)+sign('GLENCOE',93,-111,67);
 }else if(id==='highlandpark'){
  a+=rect(-150,-72,300,68,stone)+rect(-116,-174,51,170,stone);
  for(let j=-66;j<-5;j+=7)a+='<path d="M-150 '+j+'H150" stroke="'+trim+'" opacity=".23"/>';
  a+=path('M-170 -72L-128 -103L114 -103L170 -72Z',roof)+snowcap('M-170 -72L-128 -103L114 -103L170 -72L112 -96L-125 -96Z');
  a+=rect(-122,-183,63,51,trim)+path('M-129 -184L-90 -201L-52 -184Z',roof)+snowcap('M-129 -184L-90 -201L-52 -184L-90 -194Z');
  a+='<circle cx="-91" cy="-158" r="18" fill="#f1ebd8" stroke="'+trim+'" stroke-width="2"/><path d="M-91 -158v-10 M-91 -158l7 5" stroke="'+trim+'" stroke-width="2" stroke-linecap="round"/>';
  for(let i=0;i<12;i++){const r=i*Math.PI/6;a+='<circle cx="'+(-91+14*Math.sin(r))+'" cy="'+(-158+14*Math.cos(r))+'" r=".8" fill="'+trim+'"/>'}
  a+=path('M-130 -72L-90 -117L-48 -72Z',trim)+path('M-112 -4V-61Q-90 -92 -68 -61V-4Z',c.near);
  a+=sign('HIGHLAND PARK',-90,-79,88);
  for(const q of [-31,12,55,95])a+=win(q,-59,24,39);
  a+=rect(-3,-48,28,44,trim)+rect(-15,-58,65,13,'#426c80')+'<text x="17" y="-48" text-anchor="middle" fill="#fff" font-size="9" font-style="italic">Metra</text>';
  for(const q of [-151,140])a+=rect(q,-70,10,66,stone);
 }else if(id==='kenilworth'){
  a+=rect(-65,-81,119,77,dark?'#77766b':'#a89d86')+rect(38,-122,22,35,stone);
  a+=path('M-172 -82L-130 -120L-87 -107L94 -131L172 -82Z',roof);
  a+=path('M-174 -82L-131 -141L-91 -82Z',roof)+snowcap('M-174 -82L-131 -141L-91 -82L-131 -132Z');
  a+=snowcap('M-87 -107L94 -131L172 -82L94 -123L-87 -99Z');
  for(const q of [-160,-108,-65,42,147]){a+=rect(q,-80,15,76,stone);for(let j=-72;j<-4;j+=9)a+='<path d="M'+q+' '+j+'h15" stroke="'+trim+'" opacity=".4"/>'}
  a+=path('M-160 -77Q-131 -114 -94 -77V-61Q-131 -96 -145 -61V-4H-160Z',stone);
  a+=path('M57 -80H147V-63Q101 -82 57 -63Z',stone)+rect(57,-29,53,25,stone);
  a+=win(-43,-66,25,35)+win(-14,-66,22,35)+rect(17,-64,22,60,trim)+win(20,-61,16,24);
  a+='<path d="M-131 -110H-174L-131 -125M-163 -110v13" fill="none" stroke="'+trim+'" stroke-width="2"/>'+sign('Kenilworth',-151,-88,79);
 }else{
  a+=rect(-63,-81,126,77,c.house)+path('M-76 -80L0 -121L76 -80Z',c.roof)+snowcap('M-76 -80L0 -121L76 -80L0 -112Z')+rect(-13,-44,26,40,trim)+win(-49,-61,22,26)+win(27,-61,22,26);
  const name=stations.find(q=>q.id===id)?.name||id;
  a+=sign(name,0,-80,Math.max(52,Math.min(140,name.length*5.8+14)));
 }
 return a+rect(-170,-4,340,8,c.tie)+'</g>';
}

const palettes={
 day:{house:'#e5d6b9',roof:'#89654f',window:'#8da5a2',rail:'#68746a',tie:'#a0a18f',near:'#aebe9b'},
 night:{house:'#a4967c',roof:'#615046',window:'#f0ce83',rail:'#839187',tie:'#687769',near:'#657f6c'}
};
return Object.freeze({
 isReference:id=>id==='leo-marlon-house'||customDepot(id),
 house(x,y,width,night=false){
 const brick=night?'#8d7161':'#ba8665',side=night?'#765e52':'#a57053',trim=night?'#b9ad92':'#eadcc0',roof=night?'#504f51':'#696864',glass=night?'#e4c27c':'#536e6d',edge='#705947';
 let g='<g transform="translate('+x+' '+y+') scale('+width/320+')" stroke-linejoin="round">';
 const rect=(x,y,w,h,c,stroke='none')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'" stroke="'+stroke+'" stroke-width="1.2"/>';
 const path=(d,c,s=edge,w=1.2)=>'<path d="'+d+'" fill="'+c+'" stroke="'+s+'" stroke-width="'+w+'"/>';
 const win=(x,y,w,h)=>rect(x-2,y-2,w+4,h+4,trim)+rect(x,y,w,h,glass,edge)+path('M'+(x+w/2)+' '+y+'v'+h+'M'+x+' '+(y+h/2)+'h'+w,'none',trim,1.6)+rect(x-3,y+h,w+6,3,trim);
 g+=path('M-151 -4V-81L-119 -112L-82 -83V-4Z',brick)+path('M-95 -4V-104L-61 -143L-24 -106V-4Z',brick)+path('M-22 -4V-122L13 -154L60 -131L86 -121L119 -150L155 -116V-4Z',brick);
 g+=path('M101 -4V-112L132 -147L158 -116V-4Z',side);
 for(let row=-114;row<-4;row+=8){let l=row<-83?-20:-145;g+=path('M'+l+' '+row+'H151','none','#e6c2a0',.6)}
 g+=path('M-156 -80L-119 -120L-77 -81L-85 -76L-119 -111L-148 -76Z',roof)+path('M-105 -105L-61 -150L-17 -107L-25 -101L-61 -140L-97 -100Z',roof);
 g+=path('M-32 -119L13 -161L62 -138L119 -158L163 -117L154 -110L119 -149L62 -129L13 -151L-24 -113Z',roof);
 g+=path('M-99 -100L-61 -142L-26 -100L-38 -97Q-61 -119 -85 -97Z',trim);
 g+=win(-139,-69,21,29)+win(-139,-32,21,25)+win(-110,-32,22,24)+win(-33,-53,20,36)+win(72,-103,25,28)+win(125,-98,22,34);
 g+=path('M-72 -83V-94Q-58 -112 -44 -94V-83Z',glass,trim,3)+rect(-67,-53,25,49,trim)+rect(-64,-49,19,45,'#644a3c')+rect(-60,-43,11,19,glass);
 g+=path('M-105 -4L-105 -23L-90 -39H-68V-4Z',brick,trim,2)+path('M-68 -4h25v-7h-19v-7h13','none',trim,2);
 // Covered upper balcony, cream columns and gabled arch.
 g+=rect(8,-104,57,46,side)+rect(13,-101,42,29,glass)+path('M0 -104L36 -138L74 -104L65 -100Q36 -120 9 -100Z',roof,trim,2);
 g+=rect(4,-103,7,47,trim)+rect(62,-103,7,47,trim)+rect(4,-78,65,4,trim);
 for(let i=9;i<67;i+=7)g+=rect(i,-74,3,17,trim);
 g+=rect(0,-58,73,5,trim)+rect(5,-53,64,49,brick)+win(11,-43,22,32)+win(39,-43,23,32);
 g+=path('M104 -53L159 -53L166 -46H100Z',roof,trim,2)+rect(108,-44,45,40,trim,edge);
 for(let y=-35;y<-5;y+=9)g+=path('M110 '+y+'H151','none','#b5a88c',1);
 // Discrete hedge along the foundation, no separate landscape rectangle.
 for(let i=-140;i<106;i+=15)g+='<ellipse cx="'+i+'" cy="-4" rx="12" ry="6" fill="'+(night?'#596a4d':'#6d8a51')+'"/>';
 return g+'</g>';
 },
 draw(station,x,y,scale,night){
  if(station.id==='leo-marlon-house')return this.house(x,y,Math.min(210,340*scale),night);
  stations=[station];
  return namedDepot(station.id,x,palettes[night?'night':'day'],{phase:night?'night':'day',snow:false},y,scale);
 }
});
})();
