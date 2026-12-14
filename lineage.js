/* One playback clock drives a task and all of its nested clips. The frames on
   the branches are sampled from that task, so selecting a fragment cannot
   accidentally play a similar motion from a different episode. */
(() => {
  'use strict';
  const q=(s,root=document)=>root.querySelector(s),all=(s,root=document)=>Array.from(root.querySelectorAll(s));
  const figure=q('#lineage'),stage=q('.tree-stage',figure),bank=q('.memory-bank',stage),lines=q('.branches',stage);
  const tabs=all('.memory-node',bank),orbitNodes=all('.satellite',bank),spinButton=q('.spin',bank);
  const reduce=matchMedia('(prefers-reduced-motion:reduce)'),quiet=()=>reduce.matches||navigator.connection?.saveData===true;
  const mobile=matchMedia('(max-width:640px)');
  const group=tabs.map(tab=>{
    const el=document.getElementById(tab.getAttribute('aria-controls'));
    const children=all('.branch',el).map((branch,i)=>{
      const button=q('.piece',branch);
      const leaves=all('.twig',branch);
      return {el:branch,button,leaves,start:Number(button.dataset.time),index:i};
    });
    return {tab,el,children,video:q('video',tab),bar:q('.timebar',tab),clips:all('button[data-time]',el)};
  });
  let scene=group[0],index=0,paused=quiet(),pinned=false,visible=true,dragging=false,clip=null;
  let active=[],paths=[],frame=0,layout=0,pending=0;
  const origin=(r,root)=>[r.left+r.width/2-root.left,r.bottom-root.top+3];
  const destination=(r,root)=>[r.left+r.width/2-root.left,r.top-root.top-3];
  const svg=(tag,attrs)=>{
    const node=document.createElementNS('http://www.w3.org/2000/svg',tag);
    for(const [k,v] of Object.entries(attrs))node.setAttribute(k,v);
    return node;
  };
  function cable(src,dst,branch,side){
    const node=svg('g',{class:'hue-'+branch.index});
    const wires=['wash','wire','pulse'].map(cls=>svg('path',{class:cls}));
    const a=svg('circle',{r:3.5}),b=svg('circle',{r:3.5});
    node.append(...wires,a,b);lines.append(node);
    return {src,dst,node,wires,a,b,side,branch};
  }
  function traceTree(){
    lines.replaceChildren();paths=[];
    for(const leg of scene.children){
      paths.push(cable(scene.tab,leg.button,leg,false));
      for(const leaf of leg.leaves)paths.push(cable(leg.button,leaf,leg,true));
    }
    draw();
  }
  // Positions are measured from the actual task and clip thumbnails, including
  // during rotation. Small screens use a vertical rail for long lists of leaves.
  function draw(){
    const root=stage.getBoundingClientRect();
    const measure=new Map();
    const box=e=>{if(!measure.has(e))measure.set(e,e.getBoundingClientRect());return measure.get(e)};
    const stacked=mobile.matches&&(scene.children.length===3||scene.el.id==='trace-saved');
    const from=box(scene.tab);
    lines.style.opacity=dragging||Math.abs(from.left+from.width/2-root.left-root.width/2)>root.width*.12?'0':'1';
    for(const path of paths){
      const start=box(path.src),end=box(path.dst);
      const [x,y]=origin(start,root);
      let [u,v]=destination(end,root);
      let d;
      if(stacked&&path.side){
        u=end.left-root.left-3;v=end.top-root.top+end.height*.5;
        const rail=box(path.branch.el).left-root.left+1,turn=y+Math.max(10,Math.min(27,(v-y)*.34));
        d='M'+x+' '+y+' C'+x+' '+turn+' '+rail+' '+(turn-5)+' '+rail+' '+(turn+10)+' V'+(v-7)+' Q'+rail+' '+v+' '+u+' '+v;
      }else{
        const bend=(v-y)*.61;
        d='M'+x+' '+y+' C'+x+' '+(y+bend)+' '+u+' '+(v-bend)+' '+u+' '+v;
      }
      path.wires.forEach(w=>w.setAttribute('d',d));
      path.a.setAttribute('cx',x);path.a.setAttribute('cy',y);
      path.b.setAttribute('cx',u);path.b.setAttribute('cy',v);
    }
  }
  const redraw=()=>{if(!layout)layout=requestAnimationFrame(()=>{layout=0;draw()})};
  const orbit=window.createMemoryOrbit(bank,orbitNodes,reduce,choose,on=>{dragging=on;update();redraw()},redraw);
  function range(btn){
    const branch=scene.children.find(t=>t.button===btn||t.leaves.includes(btn));
    const next=branch.leaves.indexOf(btn)+1;
    const sibling=next&&branch.leaves[next];
    return [+btn.dataset.time,sibling?+sibling.dataset.time:scene.children[branch.index+1]?.start??scene.video.duration];
  }
  function clear(){
    for(const btn of active){
      btn.classList.remove('current');
      q('canvas',btn).classList.remove('live');
    }
    active=[];
  }
  function render(){
    const v=scene.video,t=v.currentTime;
    let parent=scene.children[0];
    for(const b of scene.children)if(t+.001>=b.start)parent=b;
    let leaf=parent.leaves[0];
    for(const b of parent.leaves)if(t+.001>=+b.dataset.time)leaf=b;
    if(!active.includes(leaf)){
      clear();
      active=[parent.button,leaf];
      for(const button of active)button.classList.add('current');
      for(const path of paths)path.node.classList.toggle('lit',active.includes(path.dst));
    }
    if(v.readyState<2||v.seeking||!v.videoWidth)return;
    for(const button of active){
      const canvas=q('canvas',button);
      // Keep the other levels at representative stills, so the same video
      // is not duplicated three times during automatic playback.
      if(button!==clip){canvas.classList.remove('live');continue}
      if(canvas.height!==Math.round(canvas.width*v.videoHeight/v.videoWidth))canvas.height=Math.round(canvas.width*v.videoHeight/v.videoWidth);
      const ctx=canvas.getContext('2d');
      if(ctx){ctx.drawImage(v,0,0,canvas.width,canvas.height);canvas.classList.add('live')}
    }
    scene.bar.style.transform='scaleX('+(t/v.duration||0)+')';
  }
  const allowed=()=>!figure.hidden&&visible&&!paused&&!dragging&&!document.hidden&&!q('dialog[open]')&&
    !all('video').some(v=>!figure.contains(v)&&!v.closest('.theatre,dialog:not([open])')&&!v.paused&&!v.ended);
  function tick(){
    frame=0;
    const v=scene.video;
    if(!v.paused&&!v.seeking&&clip){
      const [start,end]=range(clip);
      if(v.currentTime>=end-.016)v.currentTime=start;
    }
    render();
    if(!v.paused&&visible&&!document.hidden)frame=requestAnimationFrame(tick);
  }
  const schedule=()=>{if(!frame)frame=requestAnimationFrame(tick)};
  function update(){
    const v=scene.video,run=allowed();
    if(!run)v.pause();
    else {
      if(!v.hasAttribute('src')){v.muted=true;v.src=v.dataset.src}
      if(v.readyState&&pending!==null){v.currentTime=pending;pending=null}
      if(v.paused){
        if(v.ended)v.currentTime=clip?+clip.dataset.time:0;
        v.play().catch(err=>{
          if(scene.video===v&&err.name==='NotAllowedError'){paused=true;update()}
        });
      }
    }
    orbit.rotate(run&&!pinned);
    figure.dataset.pinned=String(pinned);
    figure.dataset.still=String(!run);
    const state=paused?'paused':pinned?'pinned':'playing';
    const label=paused?'Play':pinned?'Resume tour':'Pause';
    spinButton.dataset.state=state;
    q('span',spinButton).textContent=label;
    spinButton.title=pinned&&!paused?'Resume automatic rotation':label+' playback';
    spinButton.setAttribute('aria-label',spinButton.title);
    schedule();
  }
  function selectClip(button){
    if(clip){clip.setAttribute('aria-pressed','false');q('canvas',clip).classList.remove('live')}
    clip=button;
    if(clip)clip.setAttribute('aria-pressed','true');
    scene.video.playbackRate=clip?.classList.contains('twig') ? .7 : 1;
  }
  function show(i,hold){
    const previous=scene;
    selectClip(null);clear();
    previous.video.pause();previous.bar.style.transform='scaleX(0)';
    index=(i+group.length)%group.length;scene=group[index];
    pinned=hold;paused=false;pending=0;
    for(const row of group){
      row.el.hidden=row!==scene;
      row.tab.setAttribute('aria-pressed',String(row===scene));
    }
    orbit.focus(index);traceTree();update();
  }
  function choose(i){show(i,true)}
  group.forEach((e,i)=>{
    e.tab.addEventListener('click',()=>{
      if(scene===e&&pinned&&!clip){paused=!paused;update()}
      else choose(i);
    });
    for(const button of e.clips)button.addEventListener('click',()=>{
      if(scene!==e)return;
      if(button===clip){paused=!paused;update();return}
      paused=false;pinned=true;selectClip(button);pending=+button.dataset.time;
      update();
    });
    e.video.addEventListener('loadedmetadata',()=>{
      if(scene!==e)return;
      if(pending!==null){e.video.currentTime=pending;pending=null}
      schedule();
    });
    for(const event of ['play','seeked','loadeddata'])e.video.addEventListener(event,()=>{if(e===scene)schedule()});
    e.video.addEventListener('ended',()=>{
      if(scene!==e||!allowed())return;
      if(!pinned)show(i+1,false);
      else{pending=clip?+clip.dataset.time:0;update()}
    });
  });
  spinButton.addEventListener('click',()=>{
    if(!paused&&pinned){
      selectClip(null);pinned=false;
    }else paused=!paused;
    update();
  });
  const notebook=q('#notebook');
  const keys=all('[data-key]',notebook),pages=all('[data-page]',notebook);
  function inspect(key){
    keys.forEach(k=>k.setAttribute('aria-pressed',String(k.dataset.key===key)));
    pages.forEach(p=>p.hidden=p.dataset.page!==key);
    notebook.scrollTop=0;
  }
  keys.forEach(b=>b.addEventListener('click',()=>inspect(b.dataset.key)));
  for(const button of all('.inspect-bank,.open-book',bank))button.addEventListener('click',()=>{
    inspect(scene.tab.dataset.record);notebook.showModal();
    q('[aria-pressed=true]',notebook).focus({preventScroll:true});
  });
  all('[data-composition]',notebook).forEach(btn=>btn.addEventListener('click',()=>{
    notebook.close();choose(tabs.findIndex(t=>t.dataset.example===btn.dataset.composition));
    scene.tab.focus({preventScroll:true});
  }));
  document.addEventListener('visibilitychange',update);
  all('dialog').forEach(d=>d.addEventListener('close',update));
  new MutationObserver(update).observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']});
  for(const name of ['play','pause','ended'])document.addEventListener(name,e=>{
    if(e.target instanceof HTMLVideoElement&&!figure.contains(e.target))update();
  },true);
  if('IntersectionObserver' in window){
    new IntersectionObserver(([e])=>q('.mast').classList.toggle('on-figure',e.isIntersecting),
     {rootMargin:'-54px 0px 0px'}).observe(q('.opening'));
    new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;update()}).observe(figure);
  }
  reduce.addEventListener('change',()=>{paused=quiet();update()});
  if('ResizeObserver' in window){
    const observer=new ResizeObserver(redraw);
    [stage,...all('.branch,.twig,.joint',stage)].forEach(n=>observer.observe(n));
  }
  document.fonts?.ready.then(redraw);
  // The cover and the explorer share recordings but never a running player.
  window.skillExplorer={
    open(task,cue,autotour=false){
      figure.hidden=false;visible=true;orbit.resize();
      const i=Math.max(0,tabs.findIndex(button=>button.dataset.example===task));
      show(i,!autotour);
      if(cue!=null && scene.children[+cue])scene.children[+cue].button.click();
      redraw();
    },
    close(){
      figure.hidden=true;visible=false;update();
    }
  };
  traceTree();update();
})();
