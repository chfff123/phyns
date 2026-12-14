/* The little archive frames are a spatial index. The six named orbits are
   navigable tasks. Only the paths descending from the selected node encode call relationships. */
window.createMemoryOrbit = function (bank,nodes,reduce,pick,dragState,onPlace) {
  'use strict';
  const canvas=bank.querySelector('.archive-sky'),ctx=canvas.getContext('2d');
  const TAU=2*Math.PI,spacing=TAU/nodes.length, wrap=x=>(x%nodes.length+nodes.length)%nodes.length;
  const atlas=new Image(),n=96,bits=Array.from({length:n},(_,i)=>{
    const t=i*2.39996322972865,y=1-2*(i+.5)/n,r=Math.sqrt(1-y*y);
    return {x:r*Math.sin(t),y,z:r*Math.cos(t),i};
  });
  const edges=[];
  for(const a of bits)for(const b of bits)if(b.i>a.i && a.x*b.x+a.y*b.y+a.z*b.z>.916)edges.push([a.i,b.i]);
  let w=0,h=0,dpr=1,rx=0,ry=0,angle=0,goal=0,yaw=0,where=null,enabled=false,frame=0,last=0,post=0;
  let tween=null,gesture=null;
  const orbit=(a)=>({x:rx*Math.sin(a),y:ry*Math.cos(a)-.012*h,z:Math.cos(a)});
  function place() {
    if(where===angle||!w)return;
    const small=w<520;
    nodes.forEach((button,i)=>{
      const {x,y,z}=orbit((i-angle)*spacing);
      const scale=(small ? .9 : .87)+(small ? .1 : .13)*z;
      button.style.transform='translate('+(w*.5+x).toFixed(2)+'px,'+(h*.5+y).toFixed(2)+'px) translate(-50%,-50%) scale('+scale.toFixed(4)+')';
      button.style.zIndex=String(10+Math.round(10*(z+1)));
    });
    where=angle;onPlace();
  }
  const ink='#1b7769',ochre='#be6637';
  function path(r,s,tilt,color,alpha,weight=1,dots=[]) {
    ctx.globalAlpha=alpha;ctx.strokeStyle=color;ctx.lineWidth=weight;ctx.setLineDash(dots);
    ctx.beginPath();ctx.ellipse(0,0,r,s,tilt,0,TAU);ctx.stroke();ctx.setLineDash([]);
  }
  function dot(x,y,r,c,alpha){
    ctx.fillStyle=c;ctx.globalAlpha=alpha;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();
  }
  function haze(x,y,r,colors){
    const g=ctx.createRadialGradient(x,y,0,x,y,r);
    for(const [stop,color] of colors)g.addColorStop(stop,color);
    dot(x,y,r,g,1);
  }
  function draw(){
    if(!ctx||!w||!h)return;
    const cw=canvas.width/dpr,ch=canvas.height/dpr;
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,cw,ch);
    ctx.translate(cw/2,ch/2);
    const radius=Math.min(h*.454,w*.32),q=yaw-angle*spacing;
    const extent=Math.min(w*.348,Math.max(radius,w*.30)), stretch=extent/radius;
    const co=Math.cos(q),si=Math.sin(q),ct=Math.cos(.29),st=Math.sin(.29);
    haze(0,0,radius*1.22,[[0,'#fff5e6'],[.51,'#fff1dc'],[.8,'#6fb1a023'],[1,'#e4c9a900']]);
    // Two planes of engraved ellipses. The innermost ring carries the selectable tasks.
    ctx.save();ctx.translate(0,-h*.012);
    path(rx,ry,0,ink,.63,1.1);
    path(rx*1.033,ry*1.035,0,ink,.46,.85,[1,4]);
    path(rx*1.14,ry*.82,-.26,ochre,.38,.9);
    path(rx*1.18,ry*.87,-.26,ochre,.32,.8,[2,5]);
    path(rx*1.2,ry*.88,.29,ink,.25,.92);
    for(let j=0;j<102;j++){
      const a=j*TAU/102,l=j%17===0?1.06:1.02;
      ctx.beginPath();ctx.moveTo(rx*Math.sin(a),ry*Math.cos(a));
      ctx.lineTo(rx*Math.sin(a)*l,ry*Math.cos(a)*l);
      ctx.globalAlpha=.55;ctx.lineWidth=.7;ctx.strokeStyle=ink;ctx.stroke();
    }
    for(let j=0;j<7;j++){
      const t=q*.57+j*TAU/7;
      dot(rx*Math.sin(t),ry*Math.cos(t),w*.0045,ink,.88);
    }
    ctx.rotate(-.26);
    for(let j=0;j<5;j++){
      const t=-q*.65+TAU*j/5;
      dot(rx*1.14*Math.sin(t),ry*.82*Math.cos(t),w*.004,ochre,.88);
    }
    ctx.restore();
    ctx.save();ctx.scale(stretch,1);
    path(radius,radius,0,ink,.35,.86);
    path(radius*1.05,radius*1.05,0,ink,.41,1,[1.2,4.6]);
    path(radius*1.11,radius*1.11,0,ochre,.21,.8);
    const project=(x,y,z)=>{
      const u=z*si+x*co,v=z*co-x*si,depth=y*st+v*ct;
      return {x:radius*u,y:radius*(y*ct-v*st),z:depth};
    };
    function curve(coords){
      ctx.beginPath();
      for(let k=0;k<=72;k++){
        const pt=project(...coords(TAU*k/72));
        if(k)ctx.lineTo(pt.x,pt.y);else ctx.moveTo(pt.x,pt.y);
      }
      ctx.stroke();
    }
    ctx.lineWidth=.7;ctx.strokeStyle=ink;ctx.globalAlpha=.24;
    for(let k=0;k<8;k++){
      const d=Math.PI*k/8;
      curve(t=>[Math.cos(t)*Math.sin(d),Math.sin(t),Math.cos(t)*Math.cos(d)]);
    }
    for(let k=-4;k<=4;k++){
      const y=Math.sin(Math.PI*k/10),r=Math.sqrt(1-y*y);
      curve(t=>[r*Math.sin(t),y,r*Math.cos(t)]);
    }
    const pts=bits.map(p=>({...project(p.x,p.y,p.z),i:p.i}));
    ctx.lineWidth=.78;
    for(const [i,j] of edges){
      const a=pts[i],b=pts[j];
      ctx.globalAlpha=.19+.13*(a.z+b.z)/2;ctx.strokeStyle=i%3?ink:ochre;
      ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
    }
    ctx.restore();
    const ready=atlas.complete&&atlas.naturalWidth,sz=atlas.naturalWidth/12;
    for(const p of pts.sort((a,b)=>a.z-b.z)){
      const front=(1+p.z)*.5;
      const l=Math.max(6.8,radius*.088)*(.46+.78*front), x=p.x*stretch-l*.5,y=p.y-l*.5;
      if(ready){
        ctx.globalAlpha=.24+front*.65;
        ctx.fillStyle='#fffbef';ctx.fillRect(x-1,y-1,l+2,l+2);
        ctx.drawImage(atlas,(p.i%12)*sz,Math.floor(p.i/12)*sz,sz,sz,x,y,l,l);
      }else dot(p.x,p.y,l*.24,ink,.43);
      if(p.i%4===0)dot(x-2,y-3,l*.12,p.i%8?ink:ochre,.84);
    }
    ctx.save();ctx.scale(stretch*.94,.63);
    haze(0,0,radius*.95,[[0,'#fff4e4'],[.44,'#fff4e4'],[.56,'#fff3e3fa'],[.76,'#fff0deb5'],[1,'#ffeddb00']]);
    ctx.restore();ctx.globalAlpha=1;
  }
  function animate(t){
    frame=0;
    if(!gesture?.dragging && tween){
      const f=Math.min(1,Math.max(0,(t-tween.time)/tween.ms));
      angle=tween.start+(goal-tween.start)*(1-Math.pow(1-f,3));
      if(f===1){angle=goal;tween=null}
    }
    const spin=enabled&&!reduce.matches&&!gesture;
    if(spin)yaw+=Math.min(70,t-last)*.00014;
    if(spin&&!tween)angle=goal+.045*Math.sin(yaw*2.2);
    last=t;if(!spin||tween||t-post>43)place();
    if(t-post>43||!spin||tween){draw();post=t}
    if(tween||spin)wake();
  }
  function wake(){if(!frame)frame=requestAnimationFrame(animate)}
  function resize(){
    w=bank.clientWidth;h=bank.clientHeight;if(!w||!h)return;
    dpr=Math.min(window.devicePixelRatio||1,2);rx=w*(w<515 ? .357 : .373);ry=h*.314;
    canvas.width=Math.round(canvas.clientWidth*dpr);canvas.height=Math.round(canvas.clientHeight*dpr);
    where=null;place();draw();
  }
  function focus(index) {
    goal=angle+wrap(index-angle+nodes.length*.5)-nodes.length*.5;
    if(reduce.matches || Math.abs(angle-goal)<.001){angle=goal;tween=null;place();draw();return}
    tween={start:angle,time:performance.now(),ms:Math.min(790,370+Math.abs(angle-goal)*170)};
    wake();
  }
  bank.addEventListener('pointerdown',ev=>{
    if(!ev.isPrimary||ev.button!==0||ev.target.closest('.core,.node-link'))return;
    until=0;
    gesture={id:ev.pointerId,x:ev.clientX,y:ev.clientY,a:angle,prev:ev.clientX,time:ev.timeStamp,v:0,dragging:false};
  });
  bank.addEventListener('pointermove',ev=>{
    const g=gesture;if(!g||g.id!==ev.pointerId)return;
    const dx=ev.clientX-g.x,dy=ev.clientY-g.y;
    if(!g.dragging){
      if(Math.abs(dx)<6||Math.abs(dx)<Math.abs(dy)*.8)return;
      bank.setPointerCapture(g.id);g.dragging=true;tween=null;
      bank.classList.add('dragging');dragState(true);
    }
    ev.preventDefault();
    const dt=ev.timeStamp-g.time;
    if(dt>0)g.v=(ev.clientX-g.prev)/dt;
    g.prev=ev.clientX;g.time=ev.timeStamp;
    angle=g.a-dx/(w*.31);wake();
  });
  let until=0;
  function release(ev){
    // Touch transfers implicit capture from the thumbnail to the orbit on first drag.
    if(ev.type==='lostpointercapture' && ev.target!==bank)return;
    if(!gesture||gesture.id!==ev.pointerId)return;
    const g=gesture;gesture=null;
    if(!g.dragging){
      // Some mobile browsers suppress the next compatibility click following a flick.
      // Activate a stationary tap once and absorb its synthetic click if one follows.
      if(ev.pointerType==='touch' && ev.type==='pointerup' && Math.hypot(g.x-ev.clientX,g.y-ev.clientY)<7){
        const button=ev.target.closest('.memory-node');
        if(button){until=performance.now()+320;button.click()}
      }
      wake();return;
    }
    if(bank.hasPointerCapture(g.id))bank.releasePointerCapture(g.id);
    bank.classList.remove('dragging');until=performance.now()+240;
    const flick=ev.timeStamp-g.time<80?Math.max(-.35,Math.min(.35,g.v*.17)):0;
    dragState(false);
    pick(wrap(Math.round(angle-flick)),false);
  }
  for(const name of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(name,release);
  bank.addEventListener('click',e=>{if(e.detail&&performance.now()<until){e.preventDefault();e.stopPropagation()}},true);
  bank.addEventListener('keydown',ev=>{
    if(!['ArrowRight','ArrowLeft','Home','End'].includes(ev.key))return;
    ev.preventDefault();
    const idx=ev.key==='Home'?0:ev.key==='End'?nodes.length-1:wrap(Math.round(goal)+(ev.key==='ArrowLeft'?-1:1));
    pick(idx,false);nodes[idx].querySelector('.memory-node').focus({preventScroll:true});
  });
  if('ResizeObserver' in window)new ResizeObserver(resize).observe(bank);
  window.addEventListener('resize',resize,{passive:true});
  atlas.onload=()=>draw();atlas.src='assets/lineage/memory.webp';
  resize();
  return {focus,rotate(on){enabled=on;wake()},resize};
};
