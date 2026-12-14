/* E7: play the verified X execution, write it to memory, then invoke it in Y.
   The controller's actual boundaries, in seconds of the two excerpts, drive the highlights. */
(() => {
 'use strict';
 const q=(s,el=document)=>el.querySelector(s),all=(s,el=document)=>Array.from(el.querySelectorAll(s));
 const root=q('#growth-film'),stage=q('.growth-space',root),reduce=matchMedia('(prefers-reduced-motion:reduce)');
 const quiet=()=>reduce.matches||navigator.connection?.saveData===true;
 const films=all('.growth-film',root),intervals=films.map(v=>v.dataset.marks.split(',').map(Number));
 const sets=all('.input-set',root),inputs=sets.map(el=>all('.source-moment',el)),lines=all('.scene-caption span',root);
 const phases=all('.scene-link',root),switcher=q('.story-toggle'),hub=q('.objective'),badge=q('.skill-id'),back=q('.return-story');
 const hold=3180,finishHold=2720;
 let phase=0,index=0,paused=quiet(),inside=true,open=false,playing=false,stillTime=0,stamp=null,frame=0,lastMotion=0;
 let end=null,line=-1,field=null,returnTarget=null,willResize=0,keyboardSelection=false;
 const words=['compose','store','reuse'];
 const canPlay=()=>!paused&&inside&&!open&&!document.hidden&&!q('dialog[open]')&&
    !all('video').some(v=>!v.closest('#growth-film,.lineage,.theatre,dialog:not([open])')&&!v.paused&&!v.ended);
 function caption(k){
   if(k===line)return;
   line=k;lines.forEach((el,n)=>el.hidden=n!==k);
   root.dataset.rebound=String(k===3||k===4);
   root.dataset.complete=String(k===4);
   q('.moment-name',inputs[1][1]).textContent=k===3||k===4?'Pot on stove':'Butter on plate';
 }
 function paint(time,force=false){
   if(open)return;
   const j=phase===2?1:0,film=films[j];
   const progress=phase===1?Math.min(1,stillTime/hold):Math.min(1,film.currentTime/(film.duration||1));
   const step=phase===1?-1:intervals[j].reduce((a,t,i)=>film.currentTime>=t?i:a,0);
   if(index!==step||force){
     caption(end!==null?4:phase===2&&step===1?3:phase);
     index=step;root.dataset.active=String(index);
     inputs[j].forEach((b,i)=>b.classList.toggle('playing',i===index));
   }
   if(phase!==1)film.playbackRate=phase===0?1.5:step===0?1.8:1;
   phases[phase].style.setProperty('--fill',progress.toFixed(4));
   field?.draw(lastMotion,words[phase],progress,index,playing,force,end==null?null:end/finishHold);
 }
 function tick(time){
   frame=0;if(!playing)return;
   const dt=stamp==null?0:Math.min(120,Math.max(0,time-stamp));
   stamp=time;if(!reduce.matches)lastMotion+=dt;
   if(end!==null){
     end+=dt;if(end>=finishHold){go(0);return}
   }else if(phase===1){
     stillTime+=dt;
     if(stillTime>=hold){go(2);return}
   }
   paint(time);if(!frame)frame=requestAnimationFrame(tick);
 }
 function reflect(){
   const active=canPlay();
   playing=active;
   if(!active){cancelAnimationFrame(frame);frame=0;stamp=null}
   root.dataset.playing=String(playing);
   switcher.setAttribute('aria-label',paused?'Play animation':'Pause animation');
   switcher.title=paused?'Play':'Pause';
   for(const [i,v] of films.entries()){
     if(!active||phase!==2*i||end!==null){if(!v.paused)v.pause();continue}
     if(!v.hasAttribute('src')){v.muted=true;v.src=v.dataset.src}
     if(v.paused)v.play().catch(err=>{
       if(err.name==='AbortError'||phase!==i*2||!canPlay())return;
       paused=true;reflect();
     });
   }
   if(active&&!frame)frame=requestAnimationFrame(tick);
   if(!active)paint(lastMotion,true);
 }
 function go(i,interacted=false){
   phase=i;end=null;
   if(interacted)paused=false;
   stamp=null;stillTime=0;
   root.dataset.act=words[phase];
   const center=i===2?'Y':'X';
   hub.dataset.jump=i===2?'saved':'store';
   hub.setAttribute('aria-label','Explore the steps of skill '+center);
   hub.title='Explore skill '+center;
   badge.textContent=center;
   sets.forEach((s,k)=>s.hidden=k!==Number(i===2));
   caption(i);
   for(const [k,btn] of phases.entries()){
     if(k===i)btn.setAttribute('aria-current','step');else btn.removeAttribute('aria-current');
     btn.style.setProperty('--fill',k<i?'1':'0');
   }
   if(i!==1){
     const v=films[i/2];if(v.readyState&&v.currentTime)v.currentTime=0;
   }else{
     const v=films[0];
     if(!v.hasAttribute('src')){v.muted=true;v.src=v.dataset.src;v.preload='auto'}
     if(v.readyState&&v.currentTime<v.duration-.1)v.currentTime=Math.max(0,v.duration-.09);
   }
   paint(lastMotion,true);reflect();
 }
 function refresh(size){
   if(open||!field)return;
   if(size)field.resize();
   paint(lastMotion,true);
 }
 field=window.createSkillField(stage,reduce,refresh);
 for(const [i,f] of films.entries()){
   f.addEventListener('ended',()=>{if(phase===2*i&&playing){if(i===0)go(1);else {end=0;paint(lastMotion,true)}}});
   f.addEventListener('loadedmetadata',()=>{
     if(phase===1&&i===0)f.currentTime=Math.max(0,f.duration-.09);
   });
   f.addEventListener('error',()=>{if(phase===2*i){paused=true;reflect()}});
 }
 phases.forEach((btn,i)=>btn.addEventListener('click',()=>go(i,true)));
 switcher.addEventListener('click',()=>{paused=!paused;reflect()});
 function returnToFilm(){
   if(!open)return;
   window.skillExplorer.close();root.hidden=false;open=false;inside=true;refresh(true);reflect();
   if(keyboardSelection&&returnTarget)returnTarget.focus({preventScroll:true});
 }
 back.addEventListener('click',returnToFilm);
 document.addEventListener('keydown',event=>{
   if(event.key==='Escape'&&open&&!q('dialog[open]')&&!q('.menu[open]'))returnToFilm();
 });
 for(const btn of all('[data-jump]',root)){
   btn.addEventListener('click',event=>{
     const id=btn.dataset.jump,auto=id==='bank';
     returnTarget=btn;keyboardSelection=!event.detail;
     open=true;reflect();root.hidden=true;
     window.skillExplorer.open(auto?(phase===2?'saved':'store'):id,btn.dataset.cue,auto);
     if(keyboardSelection)back.focus({preventScroll:true});
   });
 }
 document.addEventListener('visibilitychange',reflect);
 document.addEventListener('play',e=>{if(!root.contains(e.target))reflect()},true);
 document.addEventListener('pause',e=>{if(!root.contains(e.target))reflect()},true);
 new MutationObserver(reflect).observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']});
 if('IntersectionObserver' in window)new IntersectionObserver(([entry])=>{
   inside=entry.isIntersecting;reflect();
 }).observe(root);
 function resize(){
   if(!willResize)willResize=requestAnimationFrame(()=>{willResize=0;refresh(true)});
 }
 if('ResizeObserver' in window)new ResizeObserver(resize).observe(stage);
 addEventListener('resize',resize,{passive:true});
 document.fonts?.ready.then(resize);
 reduce.addEventListener('change',()=>{paused=quiet();reflect()});
 go(0);
})();
