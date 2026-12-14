(() => {
 "use strict";
 const $=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s));
 const listen=(el,event,fn)=>el.addEventListener(event,fn);
 const modified=e=>e.button!==0||e.metaKey||e.shiftKey||e.altKey||e.ctrlKey;
 const reduce=matchMedia("(prefers-reduced-motion: reduce)");
 const hero=$("#robot-gallery"), motion=$(".motion"), wallMode=$(".unobstruct"), takes=all(".take"), loops=all(".loop");
 const film=$("#project-film"), filmModal=$("#film"), trial=$("#trial-video"), trialModal=$("#trial");
 const fullPlayers=all(".stage video, #trial-video"), dialogs=all("dialog");
 const play=video=>{if(video){const result=video.play();if(result)result.catch(()=>{if(!video.classList.contains("loop"))video.controls=true;});}};
 const pauseOthers=(keep=[])=>fullPlayers.forEach(v=>{if(!keep.includes(v)&&!v.paused)v.pause();});
 const showControls=v=>{const overlay=v.closest(".stage")?.querySelector(".cover-action");if(overlay)overlay.hidden=true;v.controls=true;};
 const pending=new WeakMap();
 function start(v,point){
   showControls(v);
   if(typeof point==="number"){
     if(v.readyState>0){v.currentTime=point;pending.delete(v);}
     else pending.set(v,point);
   }
   play(v);
 }
 let stopped=reduce.matches || !!navigator.connection?.saveData, visible=false, playingSet=null, wallPlaying=false;
 const motionLabel=()=>{
   const label=stopped?"Play":"Pause";motion.setAttribute("aria-pressed",String(stopped));motion.setAttribute("aria-label",label+" hardware previews");
   motion.querySelector("span").textContent=label;
 };
 function syncWall(){
   const shouldPlay=!stopped&&visible&&!document.hidden&&!dialogs.some(d=>d.open)&&!fullPlayers.some(v=>!v.paused);
   motionLabel();
   if(!shouldPlay){
     wallPlaying=false;loops.forEach(v=>{if(!v.paused)v.pause();});return;
   }
   if(wallPlaying&&loops.every(v=>!v.paused))return;
   wallPlaying=true;
   for(const v of loops){
     if(!v.getAttribute("src"))v.src=v.dataset.src;
     v.muted=true;
     const response=v.play();if(response)response.catch(err=>{
        if(err.name==="NotAllowedError"&&wallPlaying){stopped=true;syncWall();}
     });
   }
 }
 if("IntersectionObserver" in window)new IntersectionObserver(e=>{visible=e[0].isIntersecting;syncWall();},{threshold:0}).observe($(".screens"));else visible=true;
 listen(document,"visibilitychange",syncWall);listen(reduce,"change",()=>{stopped=reduce.matches;syncWall();});
 listen(motion,"click",()=>{stopped=!stopped;if(!stopped)pauseOthers();syncWall();});motion.hidden=false;
 function setWall(on){
   hero.classList.toggle("open-wall",on);hero.scrollIntoView({block:"start",behavior:"instant"});wallMode.setAttribute("aria-pressed",String(on));wallMode.querySelector("span").textContent=on?"Exit focus":"Focus view";
 }
 wallMode.hidden=false;listen(wallMode,"click",()=>setWall(!hero.classList.contains("open-wall")));
 listen(document,"keydown",e=>{if(e.key==="Escape"&&!dialogs.some(d=>d.open)&&hero.classList.contains("open-wall"))setWall(false);});
 const groupPlayers=g=>Array.from(g.querySelectorAll(".stage video"));
 function updateGroup(g,active){
   const b=g.querySelector(".play-set");b.setAttribute("aria-pressed",String(active));b.querySelector("span").textContent=active?"Pause all":"Play all three";
   g.classList.toggle("playing-together",active);
   if(active&&matchMedia("(max-width:680px)").matches)g.scrollIntoView({block:"start",behavior:"instant"});
 }
 function releaseGroup(){
   if(!playingSet)return;
   const old=playingSet;playingSet=null;updateGroup(old,false);
   for(const v of groupPlayers(old)){v.loop=false;v.pause();}
 }
 for(const stage of all(".stage")){
   const video=stage.querySelector("video"),overlay=stage.querySelector(".cover-action"),key=stage.dataset.key;
   if(location.protocol==="file:"&&window.phynsFileTracks?.[key]&&"VTTCue" in window){
     video.querySelectorAll("track").forEach(t=>t.remove());
     const t=video.addTextTrack("captions","English","en");
     t.mode="hidden";for(const [a,b,text] of window.phynsFileTracks[key])t.addCue(new VTTCue(a,b,text));t.mode="disabled";
   }
   listen(video,"loadedmetadata",()=>{if(pending.has(video)){video.currentTime=pending.get(video);pending.delete(video);}});
   video.controls=false;overlay.hidden=false;
   listen(overlay,"click",()=>{releaseGroup();start(video);video.focus({preventScroll:true});});
   listen(video,"play",()=>{
     showControls(video);
     if(playingSet&&!playingSet.contains(video))releaseGroup();
     pauseOthers(playingSet?groupPlayers(playingSet):[video]);syncWall();
   });
   listen(video,"pause",()=>{
     if(playingSet&&playingSet.contains(video)&&groupPlayers(playingSet).every(x=>x.paused))releaseGroup();
     syncWall();
   });
   listen(video,"ended",()=>{if(video!==film){video.controls=false;overlay.hidden=false;}syncWall();});
   listen(video,"error",()=>{showControls(video);});
 }
 all(".collection").forEach(g=>{
   const b=g.querySelector(".play-set");b.hidden=false;
   listen(b,"click",()=>{
     if(playingSet===g){releaseGroup();return;}
     releaseGroup();pauseOthers();playingSet=g;updateGroup(g,true);
     for(const v of groupPlayers(g)){v.loop=true;v.muted=true;start(v,0);}
   });
 });
 if("IntersectionObserver" in window){
   const guard=new IntersectionObserver(entries=>{
     for(const e of entries){
       if(e.isIntersecting||e.target.getBoundingClientRect().height===0)continue;
       if(e.target.classList.contains("collection")){
         if(playingSet===e.target)releaseGroup();
       }else if(!playingSet?.contains(e.target)&&!e.target.paused)e.target.pause();
     }
   });
   all(".collection, .module .stage video").forEach(v=>guard.observe(v));
 }
 function openDialog(d){
   releaseGroup();pauseOthers();
   if(!d.open)d.showModal();
   syncWall();
 }
 for(const d of dialogs){
   listen(d.querySelector(".close"),"click",()=>d.close());
   listen(d,"click",e=>{const r=d.getBoundingClientRect();if(e.target===d&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))d.close();});
   listen(d,"close",()=>{
     d.querySelectorAll("video").forEach(v=>v.pause());
     if(d===trialModal){trial.removeAttribute("src");trial.load();}
     if(d.id==="framework-dialog")zoom(false);
     syncWall();
   });
 }
 const chapter=$("#film-chapter");
 all("[data-film]").forEach(a=>listen(a,"click",e=>{
   if(modified(e)||typeof filmModal.showModal!=="function")return;
   e.preventDefault();openDialog(filmModal);start(film,Number(a.dataset.film));
 }));
 listen(chapter,"change",()=>start(film,Number(chapter.value)));
 listen(film,"timeupdate",()=>{
   if(document.activeElement===chapter)return;
   const option=Array.from(chapter.options).reverse().find(o=>Number(o.value)<=film.currentTime+.04);
   if(option)chapter.value=option.value;
 });
 let currentTake=0,activeTakes=takes;
 function chooseTake(index){
   currentTake=(index+activeTakes.length)%activeTakes.length;const a=activeTakes[currentTake];
   $("#trial-title").textContent=a.dataset.name;
   $("#trial-open").href=a.href;
   $("#trial-open").textContent=a.getAttribute("href").endsWith(".mp4")?"Open MP4":"View in library";
   $("#trial-position").textContent=(currentTake+1)+" / "+activeTakes.length;
   trial.pause();trial.src=a.dataset.full+"#t="+a.dataset.offset;trial.poster=a.dataset.poster||a.querySelector("video").poster;trial.setAttribute("aria-label",a.dataset.name);trial.load();play(trial);
 }
 function registerTakeGroup(group){
   group.forEach((a,i)=>listen(a,"click",e=>{
     if(modified(e)||!trialModal.showModal)return;
     e.preventDefault();activeTakes=group;openDialog(trialModal);chooseTake(i);
   }));
 }
 registerTakeGroup(takes);
 for(const scene of all(".example"))registerTakeGroup(Array.from(scene.querySelectorAll(".node-link")));
 registerTakeGroup(all(".memory-bank .node-link"));
 listen($("#previous-trial"),"click",()=>chooseTake(currentTake-1));listen($("#next-trial"),"click",()=>chooseTake(currentTake+1));
 const tabs=all(".tab"),panels=all(".demo-panel"),tabbar=$(".tabs");
 tabbar.setAttribute("role","tablist");
 function select(key,update=false){
   if(!tabs.some(a=>a.dataset.choice===key))return;
   for(const a of tabs){
     const active=a.dataset.choice===key;a.setAttribute("aria-selected",String(active));a.tabIndex=active?0:-1;
   }
   for(const p of panels){
     const active=p.dataset.panel===key;
     if(!active)p.querySelector("video").pause();
     p.hidden=!active;
   }
   if(update)try{history.replaceState(null,"","#"+key+"-card");}catch{}
 }
 for(const [idx,a] of tabs.entries()){
   a.setAttribute("role","tab");a.setAttribute("aria-controls",a.dataset.choice+"-card");
   listen(a,"click",e=>{if(modified(e))return;e.preventDefault();select(a.dataset.choice,true);});
   listen(a,"keydown",e=>{
     let target;if(e.key==="ArrowRight")target=(idx+1)%tabs.length;
     if(e.key==="ArrowLeft")target=(idx+tabs.length-1)%tabs.length;
     if(e.key==="Home")target=0;if(e.key==="End")target=tabs.length-1;
     if(target!==undefined){e.preventDefault();select(tabs[target].dataset.choice,true);tabs[target].focus();}
   });
 }
 for(const p of panels){
   const v=p.querySelector("video");p.setAttribute("role","tabpanel");p.setAttribute("aria-labelledby","tab-"+p.dataset.panel);
   const cues=Array.from(p.querySelectorAll(".timed"));
   for(const a of cues)listen(a,"click",e=>{
      if(modified(e))return;e.preventDefault();releaseGroup();start(v,Number(a.dataset.time));
      const box=v.getBoundingClientRect();
      if(box.top<0||box.bottom>innerHeight+12)v.scrollIntoView({block:"center",behavior:reduce.matches?"auto":"smooth"});
   });
   listen(v,"timeupdate",()=>{let current=cues.filter(a=>Number(a.dataset.time)<=v.currentTime+.06).at(-1);cues.forEach(a=>a.classList.toggle("on",a===current));});
 }
 const hashPanel=()=>panels.find(p=>"#"+p.id===location.hash);
 select(hashPanel()?.dataset.panel||"transfer");document.documentElement.classList.add("js");
 function route(){
   const panel=hashPanel();if(panel){select(panel.dataset.panel);panel.scrollIntoView({block:"center",behavior:"instant"});}
   if(location.hash==="#film"&&filmModal.showModal){openDialog(filmModal);showControls(film);film.load();}
 }
 listen(window,"hashchange",route);if(location.hash)requestAnimationFrame(route);
 listen($(".case-target"),"click",e=>{
   if(modified(e))return;e.preventDefault();select("drawer",true);
   const p=$("#drawer-card");p.scrollIntoView({block:"center",behavior:reduce.matches?"auto":"smooth"});releaseGroup();start(p.querySelector("video"),0);
 });
 listen($("#restart-trial"),"click",()=>{trial.currentTime=0;play(trial);});
 const chart=$("#framework-dialog"), zoomButton=$("#zoom"), viewport=$(".figure-viewport");
 function zoom(on){viewport.classList.toggle("zoomed",on);zoomButton.textContent=on?"Fit to view":"Zoom in";zoomButton.setAttribute("aria-pressed",String(on));if(!on){viewport.scrollTop=0;viewport.scrollLeft=0;}}
 if(chart.showModal){
   for(const a of all("[data-diagram]")){
     a.hidden=false;
     listen(a,"click",e=>{
       if(modified(e))return;
       e.preventDefault();
       const link=a.closest("figure")?.querySelector(".graphic")||a;
       const img=$("#big-chart");img.src=link.href;img.alt=link.querySelector("img")?.alt||a.dataset.diagram;
       img.style.setProperty("--zoom-size",link.href.includes("architecture")?"1620px":link.href.includes("framework")?"2480px":"1850px");
       $("#figure-title").textContent=a.dataset.diagram;zoom(false);openDialog(chart);
     });
   }
   listen(zoomButton,"click",()=>zoom(!viewport.classList.contains("zoomed")));
 }
 const copy=$(".copy");copy.hidden=false;
 listen(copy,"click",async()=>{const source=$("#bibtext");await window.phyCopy(copy,source.textContent,source);$("#copy-status").textContent=copy.querySelector("span").textContent;});
 listen($(".under-plan a"),"click",e=>{
   if(modified(e))return;
   e.preventDefault();
   const clip=$("#player-w");
   releaseGroup();start(clip,0);clip.scrollIntoView({block:"center",behavior:reduce.matches?"instant":"smooth"});
 });
 listen(trialModal,"keydown",e=>{
   if(e.target===trial)return;
   if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();chooseTake(currentTake+(e.key==="ArrowRight"?1:-1));}
 });
 const links=all(".desktop-nav a"),targets=links.map(a=>document.querySelector(a.hash));let frame=0;
 function currentSection(){
   let index=-1;targets.forEach((section,i)=>{if(section.getBoundingClientRect().top<=Math.min(innerHeight*.36,280))index=i;});
   if(window.scrollY+innerHeight>=document.documentElement.scrollHeight-6)index=targets.length-1;
   links.forEach((link,i)=>{if(index===i)link.setAttribute("aria-current","location");else link.removeAttribute("aria-current");});
   frame=0;
 }
 listen(window,"scroll",()=>{if(!frame)frame=requestAnimationFrame(currentSection);},{passive:true});currentSection();syncWall();
})();
