// V9 optional archive viewer; no remote library or HD image loaded during slideshow.
(function installArchiveViewer(){
  "use strict";
  const by=id=>document.getElementById(id);
  const button=by("inspect");
  if(!button)return;
  const style=document.createElement("style");
  style.textContent="#archiveViewer{position:fixed;inset:0;z-index:100;background:#211e1a;color:#f2ebdd;display:flex;flex-direction:column;overscroll-behavior:contain}#archiveViewer[hidden]{display:none}#avBar{display:flex;align-items:center;gap:8px;padding:8px 12px;flex-wrap:wrap;background:#38332d}#avTitle{flex:1;min-width:150px;font-size:clamp(14px,1.8vw,22px);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#avBar button,#avBar a{font:14px Georgia,serif;color:#f2ebdd;border:1px solid #82715e;padding:8px 12px;border-radius:4px;background:transparent;text-decoration:none;white-space:nowrap}#avBar button:disabled{opacity:.4}#avCanvas{flex:1;min-height:0;position:relative;overflow:hidden;touch-action:none;user-select:none;overscroll-behavior:contain;cursor:grab}#avPreview,#avTiles{position:absolute;inset:0;width:100%;height:100%;touch-action:none}#avPreview{object-fit:contain;transform-origin:center;pointer-events:none}#avTiles{visibility:hidden}#avNote{font:12px Arial,sans-serif;text-align:center;background:#38332d;padding:7px;min-height:28px;color:#e6dac6}#avBar [hidden]{display:none}";
  document.head.appendChild(style);
  const overlay=document.createElement("section");
  overlay.id="archiveViewer";overlay.hidden=true;overlay.setAttribute("role","dialog");overlay.setAttribute("aria-modal","true");overlay.setAttribute("aria-label","Archival image viewer");
  overlay.innerHTML='<div id="avBar"><span id="avTitle"></span><button id="avMinus" aria-label="Zoom out">−</button><button id="avPlus" aria-label="Zoom in">+</button><button id="avFit">Fit</button><button id="avHD" hidden>Maximum detail</button><button id="avClose">Close ✕</button></div><div id="avCanvas"><img id="avPreview" alt="" draggable="false"><div id="avTiles"></div></div><div id="avNote" role="status" aria-live="polite"></div>';
  document.body.appendChild(overlay);
  const canvas=by("avCanvas"),preview=by("avPreview"),tiles=by("avTiles"),note=by("avNote");
  const CDN="https://cdn.jsdelivr.net/npm/openseadragon@4.1.1/build/openseadragon/openseadragon.min.js";
  let session=0,active=false,wasPaused=false,viewer=null,tiled=false,watchdog=null,library=null,asset=null,scale=1,x=0,y=0,attempted=false,loader=null,points=new Map(),previous=null,focusBefore=null;
  const message=s=>{note.textContent=s;};
  function sources(row){
    const url=row[7], record=row[9];let hd=null,original=null,iiif=null,full=null;
    const wik=url.match(/^https:\/\/(?:thumb|upload)\.wikimedia\.org\/wikipedia\/commons\/(?:thumb\/)?([0-9a-f]\/[0-9a-f]{2}\/[^/]+)(?:\/[^/]+)?$/i);
    if(wik){
      const path=wik[1],name=path.split("/").pop();original="https://upload.wikimedia.org/wikipedia/commons/"+path;
      if(/\/thumb\//.test(url)){
        hd="https://upload.wikimedia.org/wikipedia/commons/thumb/"+path+"/1920px-"+name+(/\.(tif|tiff|svg)$/i.test(name)?".jpg".replace(".jpg",/\.svg$/i.test(name)?".png":".jpg"):"");
        if(/\.(jpe?g|png|webp|svg)$/i.test(name))full=original;
      }
    }
    const loc=url.match(/^https:\/\/cdn\.loc\.gov\/service\/pnp\/matpc\/(\d+)\/(\d+)r\.jpg$/i);
    if(loc){
      hd=url.replace(/r\.jpg$/,"v.jpg");
      original="https://cdn.loc.gov/master/pnp/matpc/"+loc[1]+"/"+loc[2]+"u.tif";
      iiif="https://tile.loc.gov/image-services/iiif/service:pnp:matpc:"+loc[1]+":"+loc[2]+"/info.json";
    }
    const rumsey=url.match(/^(https:\/\/www\.davidrumsey\.com\/luna\/servlet\/iiif\/[^/]+)\/full\//);
    if(rumsey){iiif=rumsey[1]+"/info.json";hd=rumsey[1]+"/full/!2048,2048/0/default.jpg";original=record;}
    return {url,record,hd:hd===url?null:hd,original:original||record,iiif,full};
  }
  function bounds(){
    const w=canvas.clientWidth,h=canvas.clientHeight,iw=preview.naturalWidth||w,ih=preview.naturalHeight||h;
    const fit=Math.min(w/iw,h/ih);
    return {x:Math.max(0,(iw*fit*scale-w)/2),y:Math.max(0,(ih*fit*scale-h)/2)};
  }
  function paint(){const b=bounds();x=Math.max(-b.x,Math.min(b.x,x));y=Math.max(-b.y,Math.min(b.y,y));preview.style.transform="translate("+x+"px,"+y+"px) scale("+scale+")";}
  function loadSharper(force){
    if(!active||tiled||!asset)return;
    const url=force?asset.full:asset.hd;
    if(!url||(!force&&attempted))return;
    attempted=true;
    if(loader){loader.onload=loader.onerror=null;loader.src="";loader=null;}
    const token=session,im=new Image();loader=im;
    message(force?"Loading maximum detail…":"Loading sharper image…");
    im.onload=()=>{if(!active||token!==session||tiled||loader!==im)return;preview.src=url;loader=null;message(force?"Maximum detail loaded · pinch or drag":"Sharper image loaded · pinch or drag");};
    im.onerror=()=>{if(!active||token!==session||loader!==im)return;loader=null;message("Higher resolution unavailable · continue exploring the available image");};
    im.src=url;
  }
  function zoom(mult,px,py){
    if(!active)return;
    if(tiled&&viewer){viewer.viewport.zoomBy(mult);viewer.viewport.applyConstraints();return;}
    const r=canvas.getBoundingClientRect(),cx=(px==null?r.left+r.width/2:px)-r.left-r.width/2,cy=(py==null?r.top+r.height/2:py)-r.top-r.height/2;
    const next=Math.max(1,Math.min(12,scale*mult)),ratio=next/scale;
    x=cx-(cx-x)*ratio;y=cy-(cy-y)*ratio;scale=next;paint();
    if(scale>1.15)loadSharper(false);
  }
  function fit(){if(tiled&&viewer){viewer.viewport.goHome();return;}scale=1;x=y=0;paint();}
  function loadLibrary(){
    if(window.OpenSeadragon)return Promise.resolve(window.OpenSeadragon);
    if(library)return library;
    library=new Promise((resolve,reject)=>{
      const script=document.createElement("script");let ended=false;
      function finish(ok){if(ended)return;ended=true;clearTimeout(timeout);script.onload=script.onerror=null;if(ok&&window.OpenSeadragon)resolve(window.OpenSeadragon);else{script.remove();reject(Error("Deep zoom unavailable"));}}
      const timeout=setTimeout(()=>finish(false),8000);
      script.src=CDN;script.async=true;script.onload=()=>finish(true);script.onerror=()=>finish(false);document.head.appendChild(script);
    }).catch(e=>{library=null;throw e;});
    return library;
  }
  function stopTiles(){clearTimeout(watchdog);watchdog=null;const old=viewer;viewer=null;tiled=false;if(old){try{old.destroy();}catch(e){}}tiles.style.visibility="hidden";tiles.textContent="";}
  function openTiles(token){
    if(!asset.iiif)return;
    const info=asset.iiif;
    message("Preview ready · connecting to archive deep zoom…");
    loadLibrary().then(OSD=>{
      if(!active||token!==session)return;
      function fail(){if(!active||token!==session)return;stopTiles();preview.style.visibility="visible";by("avHD").hidden=!asset.full;message("Tile service unavailable · preview zoom remains available");if(scale>1.15)loadSharper(false);}
      try{
        const v=OSD({element:tiles,showNavigationControl:false,showNavigator:false,showSequenceControl:false,animationTime:0.2,blendTime:0.08,maxImageCacheCount:60,imageLoaderLimit:3,timeout:10000,visibilityRatio:0.8,constrainDuringPan:true,maxZoomPixelRatio:2,gestureSettingsMouse:{clickToZoom:false,dblClickToZoom:true},gestureSettingsTouch:{pinchToZoom:true,dragToPan:true,clickToZoom:false,dblClickToZoom:true}});
        viewer=v;
        watchdog=setTimeout(fail,12000);
        v.addHandler("open-failed",fail);
        v.addHandler("open",()=>{
          if(!active||token!==session||viewer!==v)return;
          clearTimeout(watchdog);watchdog=null;
          if(loader){loader.onload=loader.onerror=null;loader.src="";loader=null;}
          points.clear();previous=null;tiled=true;tiles.style.visibility="visible";preview.style.visibility="hidden";
          by("avHD").hidden=true;
          if(scale>1)v.viewport.zoomTo(v.viewport.getHomeZoom()*scale,null,true);
          v.viewport.applyConstraints(true);
          message("Deep zoom connected · detail loads as you magnify");
        });
        let failures=0;
        v.addHandler("tile-load-failed",()=>{if(++failures>=6&&viewer===v){preview.style.visibility="visible";fail();}});
        v.open(info);
      }catch(e){fail();}
    }).catch(()=>{if(active&&token===session)message("Deep zoom unavailable · preview zoom remains available");});
  }
  function open(){
    if(active||!current)return;
    const row=current;focusBefore=document.activeElement;
    active=true;const token=++session;wasPaused=paused;paused=true;clearTimeout(timer);++serial;loading=false;by("status").textContent="";close();
    asset=sources(row);attempted=false;scale=1;x=y=0;points.clear();previous=null;
    by("avTitle").textContent=row[2];preview.alt=row[2];preview.style.visibility="visible";preview.src=by("photo").currentSrc||row[7];
    by("avHD").hidden=!asset.full;
    overlay.hidden=false;paint();message("Pinch or use + / − to explore · drag to pan");
    by("avClose").focus();
    if(asset.iiif)openTiles(token);
  }
  function shut(){
    if(!active)return;active=false;++session;
    stopTiles();if(loader){loader.onload=loader.onerror=null;loader.src="";loader=null;}
    points.clear();previous=null;preview.removeAttribute("src");overlay.hidden=true;asset=null;
    paused=wasPaused;by("pause").textContent=paused?"Play":"Pause";if(!paused)schedule();
    if(focusBefore&&focusBefore.isConnected)focusBefore.focus();
  }
  function metrics(){const p=Array.from(points.values());if(p.length<2)return p.length?{x:p[0].x,y:p[0].y,d:0}:null;return {x:(p[0].x+p[1].x)/2,y:(p[0].y+p[1].y)/2,d:Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y)};}
  canvas.addEventListener("pointerdown",e=>{if(tiled||!active)return;e.preventDefault();canvas.setPointerCapture(e.pointerId);points.set(e.pointerId,{x:e.clientX,y:e.clientY});previous=metrics();});
  canvas.addEventListener("pointermove",e=>{if(tiled||!points.has(e.pointerId))return;e.preventDefault();points.set(e.pointerId,{x:e.clientX,y:e.clientY});const m=metrics();if(previous&&m){x+=m.x-previous.x;y+=m.y-previous.y;if(m.d>0&&previous.d>0)zoom(m.d/previous.d,m.x,m.y);else paint();}previous=m;});
  function release(e){points.delete(e.pointerId);previous=metrics();}
  canvas.addEventListener("pointerup",release);canvas.addEventListener("pointercancel",release);canvas.addEventListener("lostpointercapture",release);
  canvas.addEventListener("wheel",e=>{if(tiled||!active)return;e.preventDefault();zoom(Math.exp(-e.deltaY*.002),e.clientX,e.clientY);},{passive:false});
  canvas.addEventListener("dblclick",e=>{if(!tiled&&active)zoom(2,e.clientX,e.clientY);});
  preview.addEventListener("load",paint);
  window.addEventListener("resize",()=>{if(active&&!tiled)paint();});
  by("avPlus").onclick=()=>zoom(1.5);by("avMinus").onclick=()=>zoom(1/1.5);by("avFit").onclick=fit;by("avHD").onclick=()=>loadSharper(true);by("avClose").onclick=shut;button.onclick=open;
  // Tap the image to inspect; do not intercept normal browser swipe gestures.
  const stage=by("stage");let tapStart=null,swiped=false;
  stage.addEventListener("pointerdown",e=>{if(!e.isPrimary){swiped=true;return;}tapStart={x:e.clientX,y:e.clientY};swiped=false;},{passive:true});
  stage.addEventListener("pointermove",e=>{if(tapStart&&Math.hypot(e.clientX-tapStart.x,e.clientY-tapStart.y)>16)swiped=true;},{passive:true});
  stage.addEventListener("pointerup",e=>{if(tapStart&&Math.hypot(e.clientX-tapStart.x,e.clientY-tapStart.y)>16)swiped=true;tapStart=null;},{passive:true});
  stage.addEventListener("pointercancel",()=>{swiped=true;tapStart=null;},{passive:true});
  stage.onclick=e=>{if(swiped&&e.detail!==0){swiped=false;return;}swiped=false;if(current)open();};
  stage.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();if(current)open();}});
  by("caption").addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();toggle();}});

  document.addEventListener("keydown",e=>{if(!active)return;if(e.key==="Escape"){e.preventDefault();e.stopImmediatePropagation();shut();return;}if(["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","+","=","-","0"].includes(e.key)){e.preventDefault();e.stopImmediatePropagation();if(e.key==="+"||e.key==="=")zoom(1.5);else if(e.key==="-")zoom(1/1.5);else if(e.key==="0")fit();else if(tiled&&viewer){const d=.08/viewer.viewport.getZoom();viewer.viewport.panBy(new window.OpenSeadragon.Point(e.key==="ArrowLeft"?-d:e.key==="ArrowRight"?d:0,e.key==="ArrowUp"?-d:e.key==="ArrowDown"?d:0));viewer.viewport.applyConstraints();}else{x+=e.key==="ArrowLeft"?60:e.key==="ArrowRight"?-60:0;y+=e.key==="ArrowUp"?60:e.key==="ArrowDown"?-60:0;paint();}}},true);
})();
