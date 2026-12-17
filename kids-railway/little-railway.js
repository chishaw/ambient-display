
/* Noam's Little Railway. Reuses the real-train engine and toy motion controls. */
(function(){
'use strict';
const L={"go":["Go, little train!","סעי, רכבת קטנה!","¡Vamos, trenecito!"],"stop":["Stop!","עצור!","¡Alto!"],"horn":["Train horn!","צופר הרכבת!","¡Bocina del tren!"],"wheel":["Wheel! Round and round.","גלגל! מסתובב ומסתובב.","¡Rueda! Gira y gira."],"red":["Red.","אדום.","Rojo."],"blue":["Blue.","כחול.","Azul."],"yellow":["Yellow.","צהוב.","Amarillo."],"green":["Green.","ירוק.","Verde."],"redcar":["Red car!","קרון אדום!","¡Vagón rojo!"],"bluecar":["Blue car!","קרון כחול!","¡Vagón azul!"],"yellowcar":["Yellow car!","קרון צהוב!","¡Vagón amarillo!"],"greencar":["Green car!","קרון ירוק!","¡Vagón verde!"],"wood":["A wooden toy train!","רכבת צעצוע מעץ!","¡Un tren de madera!"],"model":["Look! A Metra train. Two floors!","תראו! רכבת מטרה. שתי קומות!","¡Mira! Un tren Metra. ¡Dos pisos!"],"steam":["A steam train. Choo choo!","רכבת קיטור. צ'ו צ'ו!","¡Un tren de vapor! ¡Chu chu!"],"freight":["This train carries big boxes!","הרכבת הזאת מובילה ארגזים גדולים!","¡Este tren lleva cajas grandes!"],"bullet":["A very fast train from Japan!","רכבת מהירה מאוד מיפן!","¡Un tren muy rápido de Japón!"],"tgv":["A fast orange train from France!","רכבת כתומה ומהירה מצרפת!","¡Un tren naranja y rápido de Francia!"],"israel":["A train from Israel. Red doors!","רכבת מישראל. דלתות אדומות!","¡Un tren de Israel! ¡Puertas rojas!"],"findred":["Find the red car.","מצאו את הקרון האדום.","Encuentra el vagón rojo."],"findblue":["Find the blue car.","מצאו את הקרון הכחול.","Encuentra el vagón azul."],"findyellow":["Find the yellow car.","מצאו את הקרון הצהוב.","Encuentra el vagón amarillo."],"findgreen":["Find the green car.","מצאו את הקרון הירוק.","Encuentra el vagón verde."],"found":["You found it!","מצאתם!","¡Lo encontraste!"],"listen":["Listen. Which train is it?","הקשיבו. איזו רכבת זאת?","Escucha. ¿Qué tren es?"],"signal":["Green means go. Red means stop.","ירוק פירושו סע. אדום פירושו עצור.","Verde significa avanzar. Rojo significa alto."],"board":["Tap a person to get on the train.","לחצו על אדם כדי שיעלה לרכבת.","Toca a una persona para subir al tren."],"person1":["One passenger!","נוסע אחד!","¡Un pasajero!"],"person2":["Two passengers!","שני נוסעים!","¡Dos pasajeros!"],"person3":["Three passengers!","שלושה נוסעים!","¡Tres pasajeros!"],"doors":["Open the doors!","פתחו את הדלתות!","¡Abre las puertas!"],"passengers":["People ride in this car.","אנשים נוסעים בקרון הזה.","La gente viaja en este vagón."],"boxes":["Big boxes!","ארגזים גדולים!","¡Cajas grandes!"],"scheduled":["A train is scheduled soon.","רכבת מתוכננת להגיע בקרוב.","Hay un tren programado pronto."],"expected":["A train is expected soon!","רכבת צפויה להגיע בקרוב!","¡Se espera un tren pronto!"],"nearby":["A train is nearby!","רכבת נמצאת בקרבת מקום!","¡Hay un tren cerca!"],"left":["The train goes left!","הרכבת נוסעת שמאלה!","¡El tren va a la izquierda!"],"right":["The train goes right!","הרכבת נוסעת ימינה!","¡El tren va a la derecha!"],"build":["Choose a color. Add a car!","בחרו צבע. הוסיפו קרון!","Elige un color. ¡Añade un vagón!"],"cars0":["No cars.","אין קרונות.","No hay vagones."],"cars1":["One car!","קרון אחד!","¡Un vagón!"],"cars2":["Two cars!","שני קרונות!","¡Dos vagones!"],"cars3":["Three cars!","שלושה קרונות!","¡Tres vagones!"],"cars4":["Four cars!","ארבעה קרונות!","¡Cuatro vagones!"],"cars5":["Five cars!","חמישה קרונות!","¡Cinco vagones!"],"rest":["Time for a little rest.","זמן למנוחה קטנה.","Hora de descansar un poquito."],"aboard":["All aboard!","כולם לעלות!","¡Todos a bordo!"]},langs=['en','he','es'];
const palette=[{id:'red',hex:'#b84c3b'},{id:'blue',hex:'#4e88b4'},{id:'yellow',hex:'#d4ad4d'},{id:'green',hex:'#6e9b5d'}];
const themes=['wood','model','steam','freight','bullet','tgv','israel'];
const themeLabel={wood:['Wooden','עץ','Madera'],model:['Metra','מטרה','Metra'],steam:['Steam','קיטור','Vapor'],freight:['Freight','משא','Carga'],bullet:['Japan','יפן','Japón'],tgv:['France','צרפת','Francia'],israel:['Israel','ישראל','Israel']};
let panel='',question=null,boarded=[],doors=false,departing=false,passengerLoad=[],gameAudio=null,gameGeneration=0,sessionEnded=false,feedbackTimer=0,spokenSequence=0;
let built=Array.isArray(p.littleCars)?p.littleCars.filter(x=>palette.some(c=>c.id===x)).slice(0,5):['yellow','blue','green'];
let customBuild=Array.isArray(p.littleCars);
const local=(a)=>a[langs.indexOf(p.language)]||a[0];
const tr=(en,he,es)=>local([en,he,es]);
const msg=id=>local(L[id]||L.go);
const colorHex=id=>palette.find(c=>c.id===id)?.hex||palette[0].hex;
const isLittle=()=>p.littleMode===true;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
let realFeedbackTimer=0;
function status(text){
 const playMessage=$('littleMessage'),realMessage=$('littleRealFeedback');
 clearTimeout(realFeedbackTimer);
 if(p.playMode){realMessage.hidden=true;playMessage.textContent=text;playMessage.dir=p.language==='he'?'rtl':'ltr'}
 else{playMessage.textContent='';realMessage.textContent=text;realMessage.dir=p.language==='he'?'rtl':'ltr';realMessage.hidden=!text;if(text)realFeedbackTimer=setTimeout(()=>{realMessage.hidden=true;realMessage.textContent=''},3000)}
}
function say(id,also=false){const text=msg(id);status(text);if(!p.kidsAudio||quiet()||document.hidden)return;
 // Bilingual color vocabulary is rendered as a single utterance only when an
 // alternate language is enabled. For natural voices use exact sequential clips.
 speakRailway(text,p.language);
 const alt=p.littleBilingual;
 if(!also||!langs.includes(alt)||alt===p.language)return;
 const token=++spokenSequence,m=lessonMedia,alternate=L[id][langs.indexOf(alt)];
 if(m){const onend=m.onended;m.onended=()=>{if(onend)onend();if(token===spokenSequence&&p.kidsAudio&&!quiet()&&!document.hidden)speakRailway(alternate,alt)}}
 else if('speechSynthesis'in window){const synth=window.speechSynthesis,wait=()=>{if(token!==spokenSequence||!p.kidsAudio||quiet()||document.hidden)return;if(synth.speaking||synth.pending){feedbackTimer=setTimeout(wait,100);return}speakRailway(alternate,alt)};clearTimeout(feedbackTimer);feedbackTimer=setTimeout(wait,200)}
}
function stopGameAudio(){gameGeneration++;if(gameAudio){try{gameAudio.pause();gameAudio.removeAttribute('src');gameAudio.load()}catch(err){}gameAudio=null}}
function cancelExtra(){spokenSequence++;clearTimeout(feedbackTimer);stopGameAudio();cancelDeparture()}
const originalStop=stopAllSound;
stopAllSound=function(...args){cancelExtra();return originalStop(...args)};
const originalCancel=cancelLessonSpeech;
cancelLessonSpeech=function(){spokenSequence++;clearTimeout(feedbackTimer);return originalCancel()};
function button(id,icon,label,cls=''){return '<button type="button" class="little-button '+cls+'" id="'+id+'"><span aria-hidden="true" class="pic">'+icon+'</span><span>'+esc(label)+'</span></button>'}
function trainPicture(theme,width=150,cars=1){return '<svg viewBox="0 0 180 70" aria-hidden="true"><path d="M6 53H174" stroke="#ad9779" stroke-width="12" stroke-dasharray="4 7"/><path d="M6 49H174M6 57H174" stroke="#746a5d" stroke-width="2"/><g transform="translate(90 42) scale(1 1.05)">'+themeArt(theme,width,cars,1,false,'#b84c3b')+'</g></svg>'}
function personArt(color){return '<svg viewBox="0 0 65 90" aria-hidden="true"><circle cx="32" cy="17" r="12" fill="#c99672"/><rect x="15" y="30" width="34" height="32" rx="13" fill="'+color+'"/><path d="M23 60v20m19-20v20" stroke="#655c50" stroke-width="10" stroke-linecap="round"/></svg>'}
function choice(icon,label,attrs=''){return '<button type="button" class="little-choice" '+attrs+'><span class="pic" aria-hidden="true">'+icon+'</span><span>'+esc(label)+'</span></button>'}
function trainChoice(k,attrs=''){return '<button type="button" class="little-choice'+(p.mode===k?' selected':'')+'" '+attrs+'>'+trainPicture(k)+'<span>'+esc(local(themeLabel[k]))+'</span></button>'}
function hideAllDialogs(){for(const id of ['littlePicker','littleStationPicker','littleActivity','littleAdult','littleTracks','trainMuseum','prefs']){const d=$(id);if(d?.open)d.close()}panel=''}
function syncLittleSpeedDial(){
 const dial=$('littleSpeedDial'),key=['slow','normal','fast'].includes(p.playSpeed)?p.playSpeed:'normal';
 dial.hidden=!isLittle()||!p.playMode;
 $('littleSpeedNeedle').style.transform='rotate('+({slow:-60,normal:0,fast:60}[key])+'deg)';
 for(const el of dial.querySelectorAll('[data-little-speed]'))el.setAttribute('aria-pressed',String(el.dataset.littleSpeed===key));
}
function chooseLittleSpeed(key){
 if(!p.playMode||!['slow','normal','fast'].includes(key))return;
 const changed=p.playSpeed!==key;p.playSpeed=key;save();syncLittleSpeedDial();updatePlayControls();
 if(changed&&p.kidsAudio&&!quiet()&&!document.hidden){const phrase=key==='slow'?tr('Slow!','לאט!','¡Despacio!'):key==='fast'?tr('Fast!','מהר!','¡Rápido!'):tr('Normal!','רגיל!','¡Normal!');cancelExtra();speakRailway(phrase,p.language)}
}
function updateUI(){
 const on=isLittle();document.body.classList.toggle('little',on);
 for(const id of ['littleHeader','littleNav'])$(id).hidden=!on;
 $('littleControls').hidden=!on||!p.playMode;$('littleMessage').hidden=!on||!p.playMode;if(p.playMode)$('littleRealFeedback').hidden=true;
 $('littleRealBanner').hidden=!on||p.playMode;syncLittleSpeedDial();
 const clockSlot=$(p.playMode?'littleClockHeaderSlot':'littleClockRealSlot'),railClock=$('littleRailClock');if(railClock.parentElement!==clockSlot)clockSlot.appendChild(railClock);
 $('littleControls').classList.toggle('three',!p.playMode);$('littleControls').classList.toggle('compact-real',on&&!p.playMode);syncKidsAudio();
 if(!on)return;
 $('littlePlace').textContent=p.playMode?NOAM_TRACKS.name():'';
 const key=[p.playMode,p.language].join('|');
 if($('littleControls').dataset.key!==key){
  $('littleControls').dataset.key=key;
  $('littleControls').innerHTML=p.playMode?button('littleGo','▶',tr('Go','סע','Vamos'),'little-go')+button('littleStop','■',tr('Stop','עצור','Alto'),'little-stop')+button('littleHorn','📯',tr('Horn','צופר','Bocina'),'little-horn')+button('littleTurn','↔',tr('Turn','סובב','Gira'),'little-turn'):'';
  $('littleNav').innerHTML=(p.playMode?button('littleTrains','🚂',tr('Trains','רכבות','Trenes')):button('littleBell','🔔',tr('Bell','פעמון','Campana')))+button('littleLearn','🎨',tr('Learn','ללמוד','Aprender'))+(p.playMode?button('littleTrackPick','🛤️',tr('Tracks','מסילות','Vías')):'')+button('littleSwitch',p.playMode?'🚉':'🚂',p.playMode?tr('Real trains','רכבות אמיתיות','Trenes reales'):tr('Play','לשחק','Jugar'));
  if(p.playMode){
   $('littleGo').onclick=go;$('littleStop').onclick=()=>{$('playBrake').click();status(msg('stop'))};
   $('littleHorn').onclick=()=>{themeHorn(p.mode);status(msg('horn'))};
   $('littleTurn').onclick=()=>{if(NOAM_TRACKS.active()){NOAM_TRACKS.reverse();return}$('playReverse').click();say(play.dir===1?'right':'left')};
  }else{
   $('littleBell').onclick=()=>kidsActivity('sound');

  }
  $('littleNav').classList.toggle('four',p.playMode);if($('littleTrackPick'))$('littleTrackPick').onclick=()=>NOAM_TRACKS.open();if($('littleTrains'))$('littleTrains').onclick=openPicker;$('littleLearn').onclick=openActivities;$('littleSwitch').onclick=()=>{cancelExtra();setPlayMode(!p.playMode);updateUI();status('')};
 }

 if(p.playMode&&$('littleGo')){
  $('littleGo').setAttribute('aria-pressed',String(play.running));
  $('littleStop').setAttribute('aria-pressed',String(!play.running));
 }
}
function go(){if(!p.playMode)setPlayMode(true);if(play.running)return;
 if(play.atSignal&&play.signal){playAction('signal')}
 $('playRun').click();status(msg('go'));updateUI()
}
function openPicker(){
 cancelExtra();cancelLessonSpeech();$('littlePickerTitle').textContent=tr('Choose your train','בחרו רכבת','Elige tu tren');
 $('littleTrainGrid').innerHTML=themes.map(k=>trainChoice(k,'data-little-train="'+k+'"')).join('');
 $('littleMoreFacts').textContent='📖 '+tr('More about trains','עוד על רכבות','Más sobre trenes');
 panel='picker';$('littlePicker').showModal();
}
$('littleTrainGrid').onclick=ev=>{const b=ev.target.closest('[data-little-train]');if(!b)return;const k=b.dataset.littleTrain;$('littlePicker').close();panel='';
 // Theme selection preserves the current railway view and observation point.
 if(k!==p.mode)mode(k);
 else if(p.playMode&&play.running&&!toyMedia)startToyRecording();
 say(k);updateUI();
};
$('littleMoreFacts').onclick=()=>{$('littlePicker').close();panel='';$('exploreTrain').click()};
function setActivity(title,html){$('littleActivityTitle').textContent=title;$('littleActivityBody').innerHTML=html;if(!$('littleActivity').open)$('littleActivity').showModal()}
function openActivities(){
 stopAllSound(true);if(p.playMode)pauseToy();panel='menu';
 setActivity(tr('Let’s play and learn','נשחק ונלמד','Vamos a jugar'),'<div class="little-game-grid">'+(!p.playMode?choice('🚉',tr('Station','תחנה','Estación'),'data-game="station"')+choice('🔔',tr('Bell','פעמון','Campana'),'data-game="bell"'):'')+choice('🧩',tr('Build a train','בנו רכבת','Construye un tren'),'data-game="build"')+choice('🎨',tr('Find a color','מצאו צבע','Encuentra un color'),'data-game="color"')+choice('🚦',tr('Red and green','אדום וירוק','Rojo y verde'),'data-game="signal"')+choice('🔊',tr('Guess the sound','נחשו את הצליל','Adivina el sonido'),'data-game="sound"')+choice('🚉',tr('Pick up passengers','העלו נוסעים','Recoge pasajeros'),'data-game="people"')+choice('123',tr('Count cars','ספרו קרונות','Cuenta vagones'),'data-game="count"')+'</div>');
}
function openGame(game){stopGameAudio();cancelLessonSpeech();panel=game;question=null;
 if(game==='station'||game==='bell'){$('littleActivity').close();panel='';if(game==='station')learnStation(point().name);else kidsActivity('sound');return}
 if(game==='build'){customBuild=true;renderBuild();say('build')}
 if(game==='color')newColor();
 if(game==='signal')renderSignal();
 if(game==='sound')newSound();
 if(game==='people'){boarded=[];doors=false;departing=false;renderPeople();say('doors')}
 if(game==='count')renderCount();
}
function buildArt(){
 const cars=built.length,art=woodArt(150,cars,1,false,'#b84c3b',built.map(colorHex));
 return '<svg viewBox="0 0 180 85" aria-label="Your toy train"><path d="M6 63H174" stroke="#ac987a" stroke-width="10" stroke-dasharray="3 6"/><path d="M6 60H174M6 67H174" stroke="#746a5d" stroke-width="2"/><g transform="translate(90 52)">'+art+'</g></svg>';
}
function renderBuild(){
 setActivity(tr('Build your train','בנו רכבת','Construye tu tren'),'<div class="little-build">'+buildArt()+'<div class="little-count">'+built.length+'</div><div class="little-swatches">'+palette.map(c=>'<button class="little-swatch" type="button" style="background:'+c.hex+'" data-add-car="'+c.id+'" aria-label="'+esc(msg(c.id))+'" '+(built.length>=5?'disabled':'')+'>+</button>').join('')+'<button class="little-swatch" type="button" style="background:#81796e" data-remove-car aria-label="Remove a car" '+(!built.length?'disabled':'')+'>−</button></div><button class="little-wide little-go" data-drive-built>▶ '+tr('Drive my train','הסיעו את הרכבת','Conduce mi tren')+'</button></div>');
}
function saveBuilt(){p.littleCars=built.slice();p.playCars=clamp(built.length,1,5);save()}
function driveBuilt(){saveBuilt();$('littleActivity').close();panel='';if(!p.playMode)setPlayMode(true);if(p.mode!=='wood')mode('wood');play.drawKey='';renderPlay();go()}
function renderCount(){setActivity(tr('Count the cars','ספרו את הקרונות','Cuenta los vagones'),'<div class="little-build">'+buildArt()+'<div class="little-count">'+built.length+'</div><button class="little-wide" data-count-again>🔊 '+tr('Count','ספירה','Contar')+'</button><button class="little-wide" data-game="build">'+tr('Add cars','הוסיפו קרונות','Añade vagones')+'</button></div>');say('cars'+built.length)}
function newColor(){
 const target=palette[Math.floor(Math.random()*4)],other=palette.filter(c=>c.id!==target.id)[Math.floor(Math.random()*3)],options=Math.random()<.5?[target,other]:[other,target];
 question={type:'color',answer:target.id,done:false};setActivity(tr('Find the color','מצאו את הצבע','Encuentra el color'),'<p class="little-activity-note">'+esc(msg('find'+target.id))+'</p><div class="little-game-grid" style="grid-template-columns:1fr 1fr">'+options.map(c=>'<button class="little-choice" data-answer="'+c.id+'" aria-label="'+esc(msg(c.id))+'">'+ '<svg viewBox="0 0 100 65"><g transform="translate(50 35)"><rect x="-40" y="-21" width="80" height="36" rx="7" fill="'+c.hex+'"/><rect x="-28" y="-13" width="56" height="10" rx="3" fill="#f7eac7"/><circle cx="-27" cy="17" r="8" fill="#51483e"/><circle cx="27" cy="17" r="8" fill="#51483e"/></g></svg></button>').join('')+'</div><button class="little-wide" data-repeat-question>🔊</button> <button class="little-wide" data-game="color">↻ '+tr('Again','שוב','Otra vez')+'</button>');say('find'+target.id)
}
let soundDeck=[],lastSoundTarget='';
function soundIdentity(k){const s=museumRecordings(k)[0];return s?.originalUrl||s?.url||k}
function shuffleSound(items){const a=items.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function soundRound(){
 const available=themes.filter(k=>museumRecordings(k)[0]?.local);
 if(available.length<2)return null;
 soundDeck=soundDeck.filter(k=>available.includes(k));
 if(!soundDeck.length){soundDeck=shuffleSound(available);if(soundDeck[0]===lastSoundTarget&&soundDeck.length>1)[soundDeck[0],soundDeck[1]]=[soundDeck[1],soundDeck[0]]}
 const target=soundDeck.shift();lastSoundTarget=target;
 const others=available.filter(k=>k!==target&&soundIdentity(k)!==soundIdentity(target));
 if(!others.length)return null;
 const distractor=others[Math.floor(Math.random()*others.length)];
 return {target,choices:shuffleSound([target,distractor])}
}
function newSound(){
 const round=soundRound();
 if(!round){question=null;setActivity(tr('Which train?','איזו רכבת?','¿Qué tren?'),'<p class="little-activity-note">'+esc(tr('Train recordings unavailable.','הקלטות הרכבת אינן זמינות.','Grabaciones no disponibles.'))+'</p>');return}
 question={type:'sound',answer:round.target,done:false};
 setActivity(tr('Which train?','איזו רכבת?','¿Qué tren?'),'<p class="little-activity-note">'+esc(msg('listen'))+'</p><div style="text-align:center"><button class="little-wide little-horn" data-play-guess>🔊 '+tr('Listen','הקשיבו','Escucha')+'</button></div><div class="little-game-grid" style="grid-template-columns:1fr 1fr">'+round.choices.map(k=>trainChoice(k,'data-answer="'+k+'"')).join('')+'</div><button class="little-wide" data-game="sound">↻ '+tr('Next train','רכבת הבאה','Siguiente tren')+'</button>');say('listen')
}
function playGuess(){stopGameAudio();cancelLessonSpeech();if(!question||question.type!=='sound'||!p.kidsAudio||quiet()||document.hidden)return;const s=museumRecordings(question.answer)[0];if(!s?.local)return;const a=new Audio(),gen=gameGeneration;gameAudio=a;a.volume=appVolume(.55);a.src=s.url+'?v=1.5.9';a.onended=()=>{if(gen===gameGeneration)stopGameAudio()};a.onerror=()=>{if(gen===gameGeneration)stopGameAudio()};try{a.play().catch(()=>{if(gen===gameGeneration)stopGameAudio()})}catch(err){stopGameAudio()}}
function answer(b){if(!question||question.done)return;const id=b.dataset.answer;stopGameAudio();
 if(id===question.answer){question.done=true;b.classList.add('good');say(id,question.type==='color');shortSceneSound('chime')}
 else{say(id,question.type==='color')}
}
function renderSignal(){setActivity(tr('Red and green','אדום וירוק','Rojo y verde'),'<div class="little-game-grid" style="grid-template-columns:1fr 1fr">'+choice('●',tr('Go','סע','Avanza'),'style="background:#4c7948;color:white" data-game-signal="go"')+choice('■',tr('Stop','עצור','Alto'),'style="background:#aa4438;color:white" data-game-signal="stop"')+'</div><p class="little-activity-note">'+esc(msg('signal'))+'</p>');say('signal')}
function signalGame(goFlag){$('littleActivity').close();panel='';if(!p.playMode)setPlayMode(true);if(goFlag){if(play.signal)playAction('signal');go();say('green')}else{if(!play.signal)playAction('signal');$('playBrake').click();say('red')}}

const passengerColors=['#b84c3b','#4e88b4','#d4ad4d'];
function addPassenger(list,id,open,leaving=false){
 if(!open||leaving||!Number.isInteger(id)||id<0||id>=passengerColors.length||list.includes(id))return list;
 return [...list,id];
}
function seatedPerson(id,x,y,scale=1){
 const c=passengerColors[id];if(!c)return '';
 return '<g transform="translate('+x+' '+y+') scale('+scale+')" pointer-events="none"><rect x="-8" y="-1" width="16" height="11" rx="4" fill="'+c+'"/><circle cx="0" cy="-6" r="5.5" fill="#d4a17c"/><circle cx="-1.7" cy="-6.4" r=".6" fill="#483a32"/><circle cx="1.7" cy="-6.4" r=".6" fill="#483a32"/></g>';
}
function boardingTrain(){
 // Large dedicated cutaway windows make each seated passenger's shirt visible.
 // The train and boarding platform are an illustration, not live rolling stock.
 const windows=passengerColors.map((_,i)=>'<rect x="'+(24+i*54)+'" y="39" width="43" height="36" rx="6" fill="#dcebf0" stroke="#68838e" stroke-width="1.8"/>').join('');
 const people=boarded.map((id,seat)=>seatedPerson(id,45.5+seat*54,59,1.5)).join('');
 return '<svg class="little-passenger-scene" viewBox="0 0 320 125" aria-label="Toy train with '+boarded.length+' passengers"><rect width="320" height="125" rx="10" fill="#dce9d1"/><path d="M5 106H315" stroke="#ad9779" stroke-width="13" stroke-dasharray="4 9"/><path d="M8 101H312M8 111H312" stroke="#746a5d" stroke-width="3"/><rect x="12" y="29" width="204" height="64" rx="9" fill="#c8cfd0" stroke="#65747b" stroke-width="2"/><path d="M17 33H211" stroke="#edf1ef" stroke-width="5"/>'+windows+people+'<rect x="184" y="37" width="23" height="51" rx="3" fill="'+(doors?'#344b57':'#bcc8c9')+'" stroke="#68777a" stroke-width="1.5"/>'+(doors?'<path d="M187 85V40M204 85V40" stroke="#e9eeea" stroke-width="2"/>':'<path d="M195.5 39V86" stroke="#68777a" stroke-width="2"/>')+'<path d="M15 83H212" stroke="#3c7295" stroke-width="6"/><path d="M220 92V40H274L307 62V92Z" fill="#447b9d" stroke="#485b64" stroke-width="2"/><path d="M272 45L291 59H272Z" fill="#dcebf0"/><rect x="227" y="47" width="33" height="19" rx="3" fill="#dcebf0"/><path d="M223 81H303" stroke="#d48a46" stroke-width="6"/>'+[36,188,237,288].map(x=>'<circle cx="'+x+'" cy="96" r="9" fill="#4f5555" stroke="#8f9592" stroke-width="2"/>').join('')+'</svg>';
}
function renderPeople(){
 setActivity(tr('Pick up passengers','העלו נוסעים','Recoge pasajeros'),'<div class="little-build">'+boardingTrain()+'<div class="little-count">'+boarded.length+' / 3</div><button type="button" class="little-wide" data-open-doors '+(doors||departing?'disabled':'')+'>🚪 '+tr('Open doors','פתחו דלתות','Abre puertas')+'</button><div class="little-game-grid little-people-grid">'+passengerColors.map((c,i)=>{const inTrain=boarded.includes(i);return '<button type="button" class="little-choice'+(inTrain?' good little-boarded':'')+'" data-person="'+i+'" aria-label="'+esc(tr('Passenger','נוסע','Pasajero')+' '+(i+1)+(inTrain?' · '+tr('On board','ברכבת','A bordo'):''))+'" '+(!doors||inTrain||departing?'disabled':'')+'>'+personArt(c)+'<span>'+(inTrain?'✓ '+tr('On board','ברכבת','A bordo'):tr('Board','לעלות','Subir'))+'</span></button>'}).join('')+'</div><button type="button" class="little-wide little-go" data-depart '+(boarded.length<3||departing?'disabled':'')+'>'+(departing?'🔊 ':'▶ ')+esc(msg('aboard'))+'</button></div>');
}
function boardPerson(id){
 const next=addPassenger(boarded,id,doors,departing);
 if(next===boarded)return;
 boarded=next;renderPeople();say('person'+boarded.length);shortSceneSound('chime')
}
let departureTimer=0,departureSerial=0;
function cancelDeparture(){departureSerial++;clearTimeout(departureTimer);departureTimer=0;departing=false}
function departPassengers(){
 if(departing||boarded.length!==3)return;
 departing=true;doors=false;renderPeople();
 cancelLessonSpeech();
 const serial=++departureSerial,load=boarded.slice();
 status(msg('aboard'));
 function depart(){
  if(serial!==departureSerial||!departing||!$('littleActivity').open||panel!=='people'||document.hidden)return;
  clearTimeout(departureTimer);departureTimer=0;departing=false;
  passengerLoad=load;$('littleActivity').close();panel='';
  if(!p.playMode)setPlayMode(true);
  mode('model');play.drawKey='';renderPlay();go();
 }
 // Wait for the actual bundled announcement or system utterance to finish.
 // Timeout also allows departure if the browser fails to report completion.
 if(!p.kidsAudio||quiet()||appVolume(1)===0){depart();return}
 departureTimer=setTimeout(depart,12500);
 speakRailway(msg('aboard'),p.language,depart);
}
$('littleActivityBody').onclick=ev=>{const b=ev.target.closest('button');if(!b||b.disabled)return;
 if(b.dataset.game){openGame(b.dataset.game);return}
 if(b.hasAttribute('data-add-car')){if(built.length<5){built.push(b.dataset.addCar);saveBuilt();renderBuild();say(b.dataset.addCar+'car',true)}return}
 if(b.hasAttribute('data-remove-car')){built.pop();saveBuilt();renderBuild();say('cars'+built.length);return}
 if(b.hasAttribute('data-drive-built')){driveBuilt();return}
 if(b.hasAttribute('data-count-again')){say('cars'+built.length);return}
 if(b.hasAttribute('data-repeat-question')){if(question?.type==='color')say('find'+question.answer);return}
 if(b.hasAttribute('data-play-guess')){playGuess();return}
 if(b.dataset.answer){answer(b);return}
 if(b.dataset.gameSignal){signalGame(b.dataset.gameSignal==='go');return}
 if(b.hasAttribute('data-open-doors')){doors=true;renderPeople();say('board');return}
 if(b.hasAttribute('data-person')){boardPerson(Number(b.dataset.person));return}
 if(b.hasAttribute('data-depart')){departPassengers();return}
};
// Larger carriage touch targets, with color vocabulary and wheel animation.
const baseDraw=drawToyTrain;
drawToyTrain=function(force=false){if(!isLittle()){baseDraw(force);return}const g=$('toyMovingTrain');if(!g)return;
 const custom=p.mode==='wood'&&customBuild,cars=custom?built.length:clamp(Number(p.playCars)||3,1,5),width=260+Math.max(1,cars)*34,unit=width/(cars+1);
 const signature=[p.mode,cars,play.dir,custom?built.join(','):'standard',p.mode==='model'?passengerLoad.join(','):''].join('|');
 if(force||g.dataset.littleArt!==signature||play.artDir!==play.dir){
  play.artDir=play.dir;g.dataset.littleArt=signature;
  const art=themeArt(p.mode,width,cars,play.dir,false,'#b84c3b',custom?built.map(colorHex):undefined);
  let targets='';
  for(let i=0;i<cars+1;i++){const x=play.dir===1?-width/2+i*unit:width/2-(i+1)*unit,engine=i===cars;const idx=custom?built[i]:['yellow','blue','green'][i%3];
   targets+='<rect data-toy-part="'+(engine?'engine':'coach')+'" data-little-color="'+(engine?'red':idx||'blue')+'" x="'+x+'" y="-33" width="'+unit+'" height="43" fill="transparent"/>';
   targets+='<rect data-toy-part="wheel" x="'+x+'" y="10" width="'+unit+'" height="19" fill="transparent"/>';
  }
  const riders=p.mode==='model'&&passengerLoad.length?passengerLoad.map((id,i)=>seatedPerson(id,play.dir*(-width/2+unit*(.23+i*.27)),-4,.47)).join(''):'';
  g.innerHTML='<g transform="scale(.92 1.6675)">'+art+riders+targets+'</g>';
 }
 if(NOAM_TRACKS.active())NOAM_TRACKS.position(g);else g.setAttribute('transform','translate('+play.x+' 245)');
};
function addSceneDecoration(markup,cls,ttl=1600){const d=$('playDiagram');const ns='http://www.w3.org/2000/svg',g=document.createElementNS(ns,'g');g.setAttribute('class',cls);g.setAttribute('pointer-events','none');g.innerHTML=markup;d.appendChild(g);setTimeout(()=>g.remove(),ttl)}
function part(b){if(!isLittle())return false;
 const kind=b.dataset.toyPart;if(kind==='engine')return false;
 if(kind==='wheel'){const g=$('toyMovingTrain');const x=Number(b.getAttribute('x'))+Number(b.getAttribute('width'))*.5;
  const ns='http://www.w3.org/2000/svg',wheel=document.createElementNS(ns,'g');wheel.setAttribute('pointer-events','none');wheel.setAttribute('transform','translate('+(.92*x)+' 17.25)');wheel.innerHTML='<g class="little-wheel" stroke="#efddba" stroke-width="2.5"><circle r="9" fill="#605346"/><path d="M-8 0H8M0 -8V8M-5 -5L5 5M-5 5L5 -5"/></g>';g.appendChild(wheel);setTimeout(()=>wheel.remove(),1700);say('wheel');return true}
 if(kind==='coach'){
  if(p.mode==='wood'){say((b.dataset.littleColor||'blue')+'car',true);shortSceneSound('clack')}
  else{const freight=p.mode==='freight';say(freight?'boxes':'passengers');const g=$('toyMovingTrain'),ns='http://www.w3.org/2000/svg',overlay=document.createElementNS(ns,'g');const x=.8*(Number(b.getAttribute('x'))+Number(b.getAttribute('width'))*.5);overlay.setAttribute('transform','translate('+x+' -46)');overlay.setAttribute('pointer-events','none');overlay.innerHTML=freight?'<rect x="-22" y="-23" width="44" height="30" rx="4" fill="#b68a54" stroke="#76563c" stroke-width="2"/><path d="M0 -23V7M-22 -8H22" stroke="#ecd7b3" stroke-width="4"/>':'<rect x="-25" y="-24" width="50" height="31" rx="6" fill="#e9f1eb" stroke="#60777b"/><circle cx="-10" cy="-12" r="7" fill="#c99672"/><circle cx="10" cy="-12" r="7" fill="#bf8966"/><path d="M-21 5Q-10 -11 1 5M0 5Q10 -11 21 5" fill="#4e88b4"/>';g.appendChild(overlay);setTimeout(()=>overlay.remove(),1800)}
  return true
 }
 return false
}
const oldScene=playScene;
playScene=function(){if(NOAM_TRACKS.active())return NOAM_TRACKS.scene();let svg=oldScene();if(!isLittle())return svg;
// The original physical crossing/signal locations and collision calculations remain unchanged.
svg=svg.replace(/<text x="700" y="336"[^>]*>[^<]*<\/text>/,'');
return svg};
const oldAction=playAction;
playAction=function(kind){if(NOAM_TRACKS.active()&&NOAM_TRACKS.action(kind))return;oldAction(kind);if(!isLittle())return;if(kind==='tree')addSceneDecoration('<path d="M260 94q10 -13 20 0q10 -13 20 0M300 70q10 -13 20 0q10 -13 20 0M345 100q10 -13 20 0q10 -13 20 0" fill="none" stroke="#514e45" stroke-width="5" stroke-linecap="round"/>','little-birds');
 if(kind==='sky'){const night=p.sceneryNight;const text=night?tr('Good night, railway!','לילה טוב, רכבת!','¡Buenas noches, ferrocarril!'):tr('Good morning, railway!','בוקר טוב, רכבת!','¡Buenos días, ferrocarril!');status(text);speakRailway(text)}
 if(kind==='signal'||kind==='gate'||kind==='house'||kind==='tree')status($('kidsMessage').textContent)
};
const oldControls=updatePlayControls;
updatePlayControls=function(){oldControls();updateUI()};
const oldMode=mode;
mode=function(m){oldMode(m);updateUI()};
const oldRender=render;
render=function(){oldRender();updateUI();if(isLittle()&&!p.playMode){for(const g of $('diagram').querySelectorAll('[data-train][data-source="gps"]'))if(nearbyIds.has(g.dataset.train))g.setAttribute('data-little-nearby','')}};
const oldMessage=sceneMessage;
sceneMessage=function(en,he,es){oldMessage(en,he,es);if(isLittle())status($('kidsMessage').textContent)};
const oldKidsSpeak=kidsSpeak;
kidsSpeak=function(text){oldKidsSpeak(text);if(isLittle())status(text)};
const oldLearnTrain=learnTrain;
learnTrain=function(t){if(!isLittle())return oldLearnTrain(t);if(!t)return;const message=(t.estimated?tr('Scheduled train. ','רכבת מתוכננת. ','Tren programado. '):'')+msg(t.dir===1?'right':'left');kidsSpeak(message)};
let nearbyIds=new Set(),lastStation='',lastNearKey='',lastRealTheme='';
function directionCountdown(rows,nearby,at){
 const n=rows.find(t=>Number.isFinite(t.time));
 return nearby.length?{here:true,minutes:0,live:true}:!n?{here:false,minutes:null,live:false}:{here:false,minutes:Math.max(0,Math.ceil((n.time-at)/60000)),live:!!n.livePrediction};
}
const realDirectionState={};
function speakDiscovery(text){status(text);if(!p.kidsAudio||quiet()||document.hidden)return;cancelExtra();speakRailway(text,p.language)}
function syncRealSelectors(s){
 const houseArt=$('littleHouseShortcutArt'),artKey=String(!!p.sceneryNight);
 if(houseArt.dataset.night!==artKey){houseArt.innerHTML=NOAM_STATION_ART.house(55,56,100,p.sceneryNight);houseArt.dataset.night=artKey}
 $('littleRealLocationLabel').textContent=s.name+' ▾';
 $('littleRealThemeLabel').textContent=local(themeLabel[p.mode])+' ▾';
}
function chooseLittleStation(id){
 const q=observationPoints().find(x=>x.id===id);if(!q)return;
 $('littleStationPicker').close();selectObservation(id);updateUI();
 if(id===HOUSE_POINT.id)speakDiscovery(tr('Leo and Marlon’s house!','הבית של ליאו ומרלון!','¡La casa de Leo y Marlon!'));else learnStation(q.name);
}
function openLittleStations(){
 cancelExtra();cancelLessonSpeech();
 const list=observationPoints(),featured=['leo-marlon-house','ravinia','highwood','highlandpark','lakeforest','glencoe','kenilworth','winnetka'];
 if(!featured.includes(point().id))featured.push(point().id);
 $('littleStationPickerTitle').textContent=tr('Choose a station','בחרו תחנה','Elige una estación');
 $('littleStationGrid').innerHTML=featured.map(id=>list.find(q=>q.id===id)).filter(Boolean).map(q=>'<button type="button" class="little-choice'+(q.id===point().id?' selected':'')+'" data-little-station="'+esc(q.id)+'"><svg viewBox="0 0 220 115" aria-hidden="true">'+NOAM_STATION_ART.draw(q,110,100,.55,false)+'</svg><span>'+esc(q.name)+'</span></button>').join('');
 const all=$('littleAllStations');all.innerHTML=list.map(q=>'<option value="'+esc(q.id)+'">'+esc(q.name)+'</option>').join('');all.value=point().id;
 $('littleStationPicker').querySelector('details').open=false;$('littleStationPicker').showModal();
}
$('littleStationPickerButton').onclick=openLittleStations;
$('littleTrainPickerButton').onclick=openPicker;
$('littleStationGrid').onclick=e=>{const btn=e.target.closest('[data-little-station]');if(btn)chooseLittleStation(btn.dataset.littleStation)};
$('littleAllStations').onchange=()=>chooseLittleStation($('littleAllStations').value);
for(const [id,destination] of [['littleNorth','Kenosha'],['littleSouth','Chicago']]){
 $(id+'Speak').onclick=()=>{
 const d=realDirectionState[id];
 const name=destination;
 if(!d||d.minutes===null){speakDiscovery(tr('We are waiting for the next train to '+name+'.','אנחנו מחכים לרכבת הבאה ל'+name+'.','Estamos esperando el próximo tren a '+name+'.'));return}
 if(d.here){speakDiscovery(tr('The train to '+name+' is here!','הרכבת ל'+name+' כאן!','¡El tren a '+name+' está aquí!'));return}
 const n=d.minutes;
 speakDiscovery(n===0?tr('The train to '+name+' is due soon.','הרכבת ל'+name+' צפויה בקרוב.','El tren a '+name+' llegará pronto.'):tr('The train to '+name+' is expected in '+n+(n===1?' minute.':' minutes.'),'הרכבת ל'+name+' צפויה בעוד '+n+' דקות.','Se espera el tren a '+name+' en '+n+(n===1?' minuto.':' minutos.')));
 };
}
function realUpdate(s,north,south,nearby){if(!isLittle()||p.playMode)return;
 const banner=$('littleRealBanner');banner.hidden=false;syncRealSelectors(s);nearbyIds=new Set(nearby.map(t=>String(t.id)));
 const key=s.id+'|'+nearby.map(t=>t.key).join('|');
 if(lastStation!==s.id){lastStation=s.id;lastNearKey='';$('littleRealStation').innerHTML=NOAM_STATION_ART.draw(s,110,79,.48,false)}
 if(lastRealTheme!==p.mode){lastRealTheme=p.mode;$('littleRealTrain').innerHTML='<g transform="translate(90 42)">'+themeArt(p.mode,160,1,1,false,'#447b9d')+'</g>'}
 $('littleNorthLabel').textContent=tr('← Kenosha','← קנושה','← Kenosha');
 $('littleSouthLabel').textContent=tr('Chicago →','שיקגו →','Chicago →');
 for(const [id,dir,rows] of [['littleNorth',-1,north],['littleSouth',1,south]]){
  const d=directionCountdown(rows,nearby.filter(t=>t.dir===dir),now());realDirectionState[id]=d;
  $(id+'Time').textContent=d.here?tr('Here!','כאן!','¡Aquí!'):d.minutes===null?'—':d.minutes===0?tr('Due','צפויה','Ahora'):String(d.minutes);
  $(id+'Source').textContent=d.here?tr('Live GPS','GPS חי','GPS en vivo'):d.minutes===null?tr('No estimate','אין הערכה','Sin estimación'):(d.minutes>0?tr(d.minutes===1?'minute':'minutes','דקות',d.minutes===1?'minuto':'minutos')+' · ':'')+(d.live?tr('Live','חי','En vivo'):tr('Schedule','לוח זמנים','Horario'));
  $(id+'Time').parentElement.classList.toggle('direction-nearby',d.here);
 }
 banner.classList.toggle('nearby',nearby.length>0);
 if(nearby.length&&lastNearKey!==key&&p.passSounds&&now()>=autoSoundResume&&!document.querySelector('dialog[open]'))say('nearby');
 lastNearKey=key;
}
function announceApproach(estimated){if(!sessionEnded&&!document.querySelector('dialog[open]'))say(estimated?'scheduled':'expected')}
function hold(button,fn){let timer=0,x=0,y=0;const clear=()=>{clearTimeout(timer);timer=0;button.classList.remove('holding')};button.addEventListener('pointerdown',ev=>{if(ev.button!==0)return;x=ev.clientX;y=ev.clientY;clear();button.classList.add('holding');timer=setTimeout(()=>{clear();fn()},850)},{passive:true});button.addEventListener('pointermove',ev=>{if(Math.hypot(ev.clientX-x,ev.clientY-y)>18)clear()},{passive:true});['pointerup','pointercancel','pointerleave'].forEach(k=>button.addEventListener(k,clear,{passive:true}));button.addEventListener('keydown',ev=>{if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();fn()}})}
function openAdult(){cancelExtra();cancelLessonSpeech();if(p.playMode)pauseToy();const options=(values,v)=>values.map(([id,label])=>'<option value="'+esc(id)+'" '+(id===v?'selected':'')+'>'+esc(label)+'</option>').join('');
 const voices=Array.from($('kidsVoice').options).map(o=>[o.value,o.textContent]);
 const real=!p.playMode;
 const language='<label>Language <select id="littleLang">'+options([['en','English'],['he','עברית'],['es','Español']],p.language)+'</select></label>';
 const volume='<label class="little-volume-row">Volume <input id="littleVolume" type="range" min="0" max="100" step="5" value="'+clamp(Number(p.littleVolume)||0,0,100)+'"><span id="littleVolumeText">'+clamp(Number(p.littleVolume)||0,0,100)+'%</span></label>';
 const location='<label>Observation location <select id="littleLocation">'+options(Array.from($('location').options).map(o=>[o.value,o.textContent]),p.location)+'</select></label>';
 const coverage='<label>Coverage <select id="littleZoom">'+options([['regional','Regional'],['full','Full line']],p.zoom)+'</select></label>';
 const voice='<label>Voice <select id="littleVoice">'+options(voices,$('kidsVoice').value)+'</select></label>';
 const second='<label>Second language (colors) <select id="littleSecond">'+options([['','Off'],['en','English'],['he','עברית'],['es','Español']],p.littleBilingual||'')+'</select></label>';
 const speed='<label>Speed <select id="littleSpeed">'+options([['slow','Slow'],['normal','Medium'],['fast','Fast']],p.playSpeed)+'</select></label>';
 const alerts='<label class="little-setting-toggle">Arrival bell <input id="littleArrival" type="checkbox" '+(p.approachSounds?'checked':'')+'></label><label class="little-setting-toggle">Passing train sounds <input id="littlePassing" type="checkbox" '+(p.passSounds?'checked':'')+'></label>';
 const quietHours='<label class="little-setting-toggle">Quiet hours <input id="littleQuietHours" type="checkbox" '+(p.quietEnabled?'checked':'')+'></label><div id="littleQuietTimes" class="little-quiet-times" '+(p.quietEnabled?'':'hidden')+'><label>From <input id="littleQuietStart" aria-label="Quiet hours start" type="time" value="'+esc(p.quietStart)+'"></label><label>To <input id="littleQuietEnd" aria-label="Quiet hours end" type="time" value="'+esc(p.quietEnd)+'"></label><small>Chicago time</small></div>';
 const advanced='<button id="littleAdvancedPrefs" type="button">Custom locations, credits &amp; refresh</button><button id="littleEnd" type="button">End session</button>';
 $('littleAdultBody').innerHTML=real?location+language+volume+alerts+quietHours+'<details class="little-more-settings"><summary>More settings</summary><div>'+coverage+voice+second+advanced+'</div></details>':language+volume+speed+'<details class="little-more-settings"><summary>More settings</summary><div>'+voice+second+location+coverage+quietHours+advanced+'</div></details>';

 $('littleLang').onchange=()=>{$('kidsLanguage').value=$('littleLang').value;$('kidsLanguage').onchange();openAdultBodyRefresh()};
 function openAdultBodyRefresh(){const v=$('littleVoice');v.innerHTML=options(Array.from($('kidsVoice').options).map(o=>[o.value,o.textContent]),$('kidsVoice').value);$('littleControls').dataset.key='';updateUI()}
 $('littleVoice').onchange=()=>{$('kidsVoice').value=$('littleVoice').value;$('kidsVoice').onchange()};
 $('littleSecond').onchange=()=>{p.littleBilingual=$('littleSecond').value;save()};
 $('littleVolume').oninput=()=>{p.littleVolume=Number($('littleVolume').value);$('littleVolumeText').textContent=p.littleVolume+'%';save();if(toyMedia)toyMedia.volume=appVolume(lessonMedia?.20:toyMediaBaseVolume)};

 $('littleLocation').onchange=()=>{$('location').value=$('littleLocation').value;$('location').onchange();updateUI()};
 $('littleZoom').onchange=()=>changeZoom($('littleZoom').value);
 if($('littleSpeed'))$('littleSpeed').onchange=()=>{p.playSpeed=$('littleSpeed').value;save();render()};
 for(const [id,key] of [['littleArrival','approachSounds'],['littlePassing','passSounds']]){const el=$(id);if(el)el.onchange=()=>{p[key]=el.checked;save();if(!el.checked)stopAllSound();render()}}
 $('littleQuietHours').onchange=()=>{p.quietEnabled=$('littleQuietHours').checked;$('littleQuietTimes').hidden=!p.quietEnabled;save();if(quiet())stopAllSound();render()};
 for(const [id,key] of [['littleQuietStart','quietStart'],['littleQuietEnd','quietEnd']])$(id).onchange=()=>{if($(id).value)p[key]=$(id).value;save();if(quiet())stopAllSound();render()};
 $('littleAdvancedPrefs').onclick=()=>{$('littleAdult').close();$('settings').click()};
 $('littleEnd').onclick=()=>{hideAllDialogs();endSession()};
 if(!$('littleAdult').open)$('littleAdult').showModal()
}
function endSession(){sessionEnded=true;if(p.playMode)pauseToy();stopAllSound(true);$('littleRest').showModal()}
$('littleGrown').onclick=openAdult;hold($('littleResume'),()=>{sessionEnded=false;$('littleRest').close();status('')});
$('littleRest').addEventListener('cancel',ev=>ev.preventDefault());
for(const id of ['littlePicker','littleStationPicker','littleActivity','littleAdult','littleTracks']){
 const d=$(id);let down=null;d.addEventListener('pointerdown',ev=>{down={x:ev.clientX,y:ev.clientY,target:ev.target}},{passive:true});
 d.addEventListener('pointercancel',()=>{down=null},{passive:true});
 d.addEventListener('click',ev=>{const r=d.getBoundingClientRect(),out=ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom;if(ev.target===d&&out&&(!down||down.target===d&&Math.hypot(ev.clientX-down.x,ev.clientY-down.y)<16))d.close();down=null});
 d.addEventListener('close',()=>{if(id==='littleActivity'){cancelDeparture();stopGameAudio();cancelLessonSpeech();panel=''}});
}
document.querySelectorAll('[data-little-close]').forEach(b=>b.onclick=()=>$(b.dataset.littleClose).close());
document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelExtra()});
window.NOAM_LITTLE={part,realUpdate,announceApproach,muteExtra:()=>{spokenSequence++;clearTimeout(feedbackTimer);stopGameAudio()},openPassengers:()=>{openActivities();openGame('people')},trackStatus:status};
if(isLittle()&&p.playMode&&customBuild){p.playCars=clamp(built.length,1,5);save()}

const railroadClockFormat=new Intl.DateTimeFormat('en-US',{timeZone:'America/Chicago',hour:'numeric',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
function railroadAngles(date){
 const t={};for(const part of railroadClockFormat.formatToParts(date))if(part.type!=='literal')t[part.type]=Number(part.value);
 return {hour:(t.hour%12)*30+t.minute*.5+t.second/120,minute:t.minute*6+t.second*.1,second:t.second*6};
}
function updateRailroadClock(){
 if(document.hidden)return;
 const date=new Date(),a=railroadAngles(date);
 $('littleHourHand').setAttribute('transform','rotate('+a.hour+' 50 50)');
 $('littleMinuteHand').setAttribute('transform','rotate('+a.minute+' 50 50)');
 $('littleSecondHand').setAttribute('transform','rotate('+a.second+' 50 50)');
 $('littleRailClock').setAttribute('aria-label','Tap to hear Chicago time · '+fmt(date));
}
function spokenRailroadTime(date,lang){
 const locale=lang==='he'?'he-IL':lang==='es'?'es-US':'en-US';
 const time=new Intl.DateTimeFormat(locale,{timeZone:'America/Chicago',hour:'numeric',minute:'2-digit',hour12:lang==='en'}).format(date);
 return lang==='he'?'השעה '+time:lang==='es'?'Son las '+time:'It is '+time;
}
$('littleRailClock').onclick=()=>{
 const date=new Date(),phrase=spokenRailroadTime(date,p.language);
 status(phrase);
 if(!p.kidsAudio||quiet()||document.hidden)return;
 cancelExtra();speakRailway(phrase,p.language);
};
const speedDial=$('littleSpeedDial');let speedDown=null;
speedDial.addEventListener('pointerdown',e=>{speedDown={x:e.clientX,y:e.clientY}},{passive:true});
speedDial.addEventListener('pointercancel',()=>{speedDown=null},{passive:true});
speedDial.addEventListener('click',e=>{const zone=e.target.closest('[data-little-speed]');if(zone&&(!speedDown||Math.hypot(e.clientX-speedDown.x,e.clientY-speedDown.y)<16))chooseLittleSpeed(zone.dataset.littleSpeed);speedDown=null});
speedDial.addEventListener('keydown',e=>{const zone=e.target.closest('[data-little-speed]');if(zone&&(e.key==='Enter'||e.key===' ')){e.preventDefault();chooseLittleSpeed(zone.dataset.littleSpeed)}});
updateRailroadClock();setInterval(updateRailroadClock,1000);
document.addEventListener('visibilitychange',updateRailroadClock);
updateUI();if(p.playMode){play.drawKey='';renderPlay()}else render();
})();
