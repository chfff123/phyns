/* Animation for the E7 cover. Static ink is drawn once. The foreground projects
   a moving memory field and tracks the actual video time, without synthetic frames. */
window.createSkillField=function(space,reduce,select){
 'use strict';
 const q=(s,c=space)=>c.querySelector(s),all=(s,c=space)=>Array.from(c.querySelectorAll(s));
 const fg=q('.nerves'),back=document.createElement('canvas'),bank=q('.bank-volume'),chips=all('.archive-bit',bank),fly=q('.flying-skill');
 back.className='nerves';back.setAttribute('aria-hidden','true');fg.before(back);
 const ctx=fg.getContext('2d'),pen=back.getContext('2d'),atlas=new Image();
 const tau=2*Math.PI,teal='#126957',jade='#187365',rust='#b34d24',honey='#d49854',cream='#fff8e9';
 const mix=(a,b,t)=>a+(b-a)*t,clamp=(a,l=0,h=1)=>Math.min(h,Math.max(l,a)),ease=t=>t*t*(3-2*t);
 const pts=Array.from({length:96},(_,i)=>{
   const a=i*2.39996323, y=1-(i+.5)/48, r=Math.sqrt(1-y*y);
   return {x:r*Math.sin(a),y,z:r*Math.cos(a),i};
 });
 const links=[];
 for(const p of pts)for(const v of pts)if(p.i<v.i&&p.x*v.x+p.y*v.y+p.z*v.z>.915)links.push([p.i,v.i]);
 let w,h,dpr,portrait,eye,ball,slots=[],routes=[],tail=[],seed,angle=.7,last,gesture=null,ignore=0,hover=false,focus=null;
 const live=(p,t)=>{
   const a=1-t,b=a*a,c=t*t;
   return [0,1].map(i=>p[0][i]*b*a+3*p[1][i]*b*t+3*p[2][i]*a*c+p[3][i]*c*t);
 };
 function rand(){seed=Math.imul(seed,1664525)+1013904223|0;return (seed>>>0)/4294967296}
 const noise=()=>rand()*2-1;
 function ink(c,x,y,r,color,alpha){
   if(r<=0||alpha<=0)return;
   c.fillStyle=color;c.globalAlpha=alpha;c.beginPath();c.arc(x,y,r,0,tau);c.fill();
 }
 function bloom(c,x,y,r,color,alpha){
   const g=c.createRadialGradient(x,y,0,x,y,r);
   g.addColorStop(0,color);g.addColorStop(1,color+'00');ink(c,x,y,r,g,alpha);
 }
 function path(c,p,col,a,l,dots=[]){
   c.beginPath();c.moveTo(...p[0]);c.bezierCurveTo(...p[1],...p[2],...p[3]);
   c.setLineDash(dots);c.globalAlpha=a;c.strokeStyle=col;c.lineWidth=l;c.stroke();c.setLineDash([]);
 }
 function arc(c,x,y,rx,ry,a,alpha,col,l,start=0,end=tau){
   c.beginPath();c.ellipse(x,y,rx,ry,a,start,end);c.globalAlpha=alpha;c.lineWidth=l;c.strokeStyle=col;c.stroke();
 }
 const axis=(a,b)=>portrait?[b,a]:[a,b];
 const A=p=>portrait?p[1]:p[0],B=p=>portrait?p[0]:p[1];
 const offset=(p,a,b)=>axis(A(p)+a,B(p)+b);
 const pos=(a,b,t,v=0)=>axis(mix(A(a),A(b),t),mix(B(a),B(b),t)+v);
 const route=(a,b)=>[a,axis(mix(A(a),A(b),.48),B(a)),axis(mix(A(a),A(b),.57),B(b)),b];
 const at=(origin,r,a)=>[origin.x+r*Math.cos(a),origin.y+r*Math.sin(a)];
 const rect=el=>{const a=el.getBoundingClientRect(),r=fg.getBoundingClientRect();return {x:a.x-r.x+a.width/2,y:a.y-r.y+a.height/2,width:a.width,height:a.height}};
 function frame(c,i,x,y,sz,op){
   if(!atlas.naturalWidth||sz<2.5){ink(c,x,y,sz*.27,teal,op);return}
   const side=atlas.naturalWidth/12;
   c.globalAlpha=op;c.fillStyle='#fff9ef';c.fillRect(x-sz/2-.75,y-sz/2-.75,sz+1.5,sz+1.5);
   c.drawImage(atlas,(i%12)*side,Math.floor(i/12)*side,side,side,x-sz/2,y-sz/2,sz,sz);
 }
 function fiber(c,p,col,amp,n,alpha,pin=false){
   // Vary tangents around a common stem. The paths converge at their synapses.
   for(let j=0;j<n;j++){
     const side=noise(),spread=side*amp;
     const one=[offset(p[0],0,pin?noise()*amp*.035:noise()*amp*.75),offset(p[1],noise()*amp*.27,spread),offset(p[2],noise()*amp*.15,spread*(rand()-.27)),offset(p[3],0,noise()*amp*.036)];
     path(c,one,col,alpha*(.35+.7*rand()),rand()*.53+.25,j%8?[]:[1.4,3]);
     for(let k=0;k<3;k++){
       const b=live(one,rand());
       ink(c,...b,(.4+rand()**3*1.55)*Math.min(1.2,h/670),col,.21+rand()*.36);
     }
   }
 }
 function fan(pole,incoming,col,spread){
   const c=pen,dist=incoming?-1:1;
   const bound=portrait?(incoming?0:h):(incoming?0:w);
   const len=Math.abs(bound-A(pole)),before=dist*len;
   for(let l=0;l<5;l++){
     const a=noise(),dy=spread*(a*1.1+(l-2)*.54);
     const line=[offset(pole,before,dy),offset(pole,before*.62,dy+noise()*spread*.5),offset(pole,before*.49,noise()*spread*.12),pole];
     fiber(c,line,col,spread*.32,9,.23);
     for(let j=0;j<3;j++){
       const p=live(line,.06+rand()*.74);
       ink(c,...p,rand()**2*2.2+.65,col,.47);
       if(!portrait&&Math.abs(A(p)-A(pole))>48&&j===1)frame(c,Math.floor(rand()*96),...p,Math.max(4,eye.r*(.024+.067*rand())),.37+rand()*.35);
     }
   }
 }
 let printed=0,topLimit=0,lowLimit=0;
 const xIdx=chips.findIndex(e=>e.dataset.jump==='store'),yIdx=chips.findIndex(e=>e.dataset.jump==='saved');
 function protect(p,size,margin){
   const pad=size*.5+margin;
   return [clamp(p[0],pad,w-pad),clamp(p[1],topLimit+size*.35+margin,lowLimit-size*.35-margin)];
 }
 const thumbnails=all('[data-set=x] .moment-picture img');
 function drawInk(stepSet=printed){
   printed=stepSet;
   if(!w||!eye.r)return;
   seed=8479;const c=pen;
   c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h);
   const r=eye.r,rr=ball.rx;
   bloom(c,eye.x,eye.y,r*1.37,'#ffc786',.24);
   bloom(c,ball.x,ball.y,Math.min(rr*1.55,ball.ry*1.8),'#64b9a3',.27);
   if(!portrait){
     for(let i=0;i<slots[printed].length;i++){
       const f=slots[printed][i];
       fan([f.x-f.width*.16,f.y],true,i===1?rust:jade,h*.097);
     }
     fan([ball.x+rr*.38,ball.y+ball.ry*.08],false,teal,h*.157);
     fan([ball.x+rr*.07,ball.y+ball.ry*.25],false,rust,h*.096);
   }else{
     for(let j of [-1,1]){
       const pole=[eye.x+j*r*.94,eye.y+r*.07];
       for(let k=0;k<4;k++){
         const line=[[eye.x+j*w*.6,eye.y+r*(k-1.62)*.75],[eye.x+j*w*.36,eye.y+r*(k-1.8)],[eye.x+j*r*1.27,eye.y+.18*r],pole];
         fiber(c,line,k===1?rust:jade,.44*r,13,.31);
         for(let f=0;f<3;f++){
           const loc=live(line,rand()*.62+.17);
           frame(c,(k*7+f*2+(j+1)*17)%96,...loc,eye.r*(.052+rand()*.048),.44+rand()*.21);
         }
       }
     }
   }
   for(const [j,p] of routes[printed].entries()){
     

     fiber(c,p,j===1?rust:teal,r*(portrait?.14:.24),18,.36,true);
     path(c,p,teal,.4,.95);
   }
   fiber(c,tail,jade,portrait?r*.24:Math.min(rr*.52,r*.45),29,.29,true);
   path(c,tail,teal,.58,1.05);
   // Ink on the edge of the recording. The cuts around it are a timing scale.
   const thick=Math.min(1,r/190);
   arc(c,eye.x,eye.y,r+8,r+8,0,.45,teal,.83);
   arc(c,eye.x,eye.y,r*1.12,r*1.12,0,.24,rust,.67,.15,2.91);
   arc(c,eye.x,eye.y,r*1.12,r*1.12,0,.29,teal,.69,3.36,6.1);
   for(let i=0;i<144;i++){
     const a=i*tau/144,l=(i%12?i%3?2:4:7)*thick;
     c.globalAlpha=i%12?.35:.68;c.lineWidth=i%12?.72:1.1;c.strokeStyle=teal;
     c.beginPath();c.moveTo(...at(eye,r+11,a));c.lineTo(...at(eye,r+11+l,a));c.stroke();
   }
   for(const i of [1,4,7,10]){
     const t=at(eye,r*1.12,i*tau/12);
     ink(c,...t,3*thick,i===7?rust:teal,.7);
   }
   c.save();c.translate(ball.x,ball.y);c.scale(1,ball.ry/ball.rx);
   arc(c,0,0,rr*1.02,rr*1.02,0,.37,teal,.82);
   arc(c,0,0,rr*1.14,rr*1.14,0,.29,rust,.9,-2.12,1.47);
   for(let j=0;j<156;j++){
     const t=j*tau/156;ink(c,1.086*rr*Math.cos(t),1.086*rr*Math.sin(t),j%13?.76:1.95,teal,.55);
   }
   for(let k=0;k<3;k++)arc(c,0,0,(1.28-.054*k)*rr,.27*rr+.045*k*rr,-.36+k*.29,.47,k?teal:rust,.83);
   c.restore();c.globalAlpha=1;
 }
 function resize(){
   const box=fg.getBoundingClientRect();w=box.width;h=box.height;if(!w||!h)return;
   dpr=Math.min(2,devicePixelRatio||1);
   for(const canvas of [fg,back]){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)}
   eye=rect(q('.objective'));eye.r=eye.width*.5;
   const anchor=fg.getBoundingClientRect();
   topLimit=q('.story-heading').getBoundingClientRect().bottom-anchor.y+3;
   lowLimit=q('.story-notes').getBoundingClientRect().top-anchor.y-4;
   ball=rect(bank);ball.rx=ball.width*.47;ball.ry=ball.height*.47;
   portrait=ball.y>eye.y+eye.r;
   const sets=all('.input-set');
   slots=sets.map(s=>{
     const was=s.hidden;s.hidden=false;
     const boxes=all('.moment-picture',s).map(el=>rect(el.parentElement)).map(a=>{
       const height=a.width/(portrait?1.87:1.67);
       return {...a,y:a.y-(a.height-height)*.5,height};
     });
     s.hidden=was;return boxes;
   });
   routes=slots.map(row=>row.map((a,i)=>{
     const off=i-(row.length-1)*.5;
     const anchor=at(eye,eye.r+8,portrait?-Math.PI/2+off*.7:Math.PI-off*.61);
     return route(offset([a.x,a.y],portrait?a.height*.5+Math.min(h*.026,26):a.width*.45,0),anchor);
   }));
   tail=route(at(eye,eye.r+8,portrait?Math.PI/2:0),[ball.x,ball.y]);
   drawInk();last=null;
 }
 // Three small copies leave the archive along the outside of the lens.
 // They are views of the same moments shown at the input nodes.
 function retrieve(t){
   if(t>=1||reduce.matches)return;
   const r=eye.r,c=ctx;
   slots[0].forEach((a,j)=>{
     const fraction=(t-.088*j)/.816;
     if(fraction<=0||fraction>=1)return;
     const k=ease(fraction),tx=a.x,ty=a.y;
     const start=[ball.x,ball.y],dest=[tx,ty];
     const sign=j===2?1:-1,arch=sign*(j===1?1.32:1.435);
     const curve=portrait?[start,[eye.x+r*arch,eye.y+r*1.34],[eye.x+r*arch,eye.y-r*1.34],dest]:
        [start,[eye.x+r*1.18,eye.y+r*arch],[eye.x-r*1.06,eye.y+r*arch],dest];
     const opacity=clamp(Math.min(fraction*6,(1-fraction)*6));
     const l=Math.min(r*.317,a.width*.56)*(.43+k*.57),img=thumbnails[j];
     const color=j===1?rust:teal;
     c.beginPath();
     for(let n=0;n<=26;n++){
       const v=protect(live(curve,Math.max(0,k-(26-n)*.006)),l,4);
       if(n)c.lineTo(...v);else c.moveTo(...v);
     }
     c.strokeStyle=color;c.globalAlpha=opacity*.56;c.lineWidth=1.7;c.stroke();
     const [x,y]=protect(live(curve,k),l,4);
     if(!img.naturalWidth)return;
     c.globalAlpha=opacity;
     c.fillStyle=cream;c.fillRect(x-l/2-2,y-l*.31-2,l+4,l*.62+4);
     c.strokeStyle=color;c.lineWidth=1;c.strokeRect(x-l/2-2,y-l*.31-2,l+4,l*.62+4);
     const width=img.naturalWidth*.52;
     c.drawImage(img,([.48,.3,.21][j])*img.naturalWidth,[.25,.24,.37][j]*img.naturalHeight,width,width*.62,x-l/2,y-l*.31,l,l*.62);
   });
 }
 const pulse=(p,t,col,strength=1)=>{
   const a=live(p,t);
   bloom(ctx,...a,10,col,.45*strength);ink(ctx,...a,3.2,col,strength);
   ink(ctx,...a,1.6,cream,strength);
 };
 function rotate(x,y,z,a){
   const sa=Math.sin(a),ca=Math.cos(a),u=x*ca+z*sa,v=z*ca-x*sa;
   const s=.217,c=.976;
   return {x:u,y:y*c-v*s,z:v*c+y*s};
 }
 function globe(t){
   const c=ctx,r=ball.rx,rz=ball.ry,cx=ball.x,cy=ball.y;
   const projected=pts.map(p=>{
     const q=rotate(p.x,p.y,p.z,angle*.83),k=1/(1-.17*q.z);
     return {x:cx+r*q.x*k,y:cy+rz*q.y*k,z:q.z,i:p.i};
   });
   c.lineWidth=.69;
   for(const [u,v] of links){
     const a=projected[u],b=projected[v];c.strokeStyle=(u+v)%5?teal:rust;
     c.globalAlpha=.24+.16*(a.z+b.z)*.5;
     c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke();
   }
   for(const p of projected.sort((a,b)=>a.z-b.z)){
     const z=(p.z+1)*.5;
     const l=(portrait?.079:.13)*r*(.5+z*.76)*(p.i%5===2?1.23:.88);
     frame(c,p.i,p.x,p.y,l,.16+.73*z*z);
     if(!(p.i%3))ink(c,p.x-l*.58,p.y-l*.57,1+z*.75,p.i%2?teal:rust,.77);
   }
   for(let k=0;k<6;k++){
     const a=t*.00027+(k/6)*tau;
     const tilt=-.36+(k%3)*.29,x=(1.28-.054*(k%3))*r*Math.cos(a),y=(.27+.045*(k%3))*r*Math.sin(a);
     ink(c,cx+x*Math.cos(tilt)-y*Math.sin(tilt),cy+rz/r*(x*Math.sin(tilt)+y*Math.cos(tilt)),r*.017,k%2?rust:teal,.8);
   }
   const anchors=[];
   for(const [i,item] of chips.entries()){
     const phase=angle+i*tau/6;
     const depth=.5+.5*Math.cos(phase),s=portrait?.75+depth*.36:.6+depth*.53;
     const x=r*(portrait?.91:.8)*Math.sin(phase),y=rz*(portrait?.49:.72)*Math.cos(phase);
     const ox=x*Math.cos(.11)+y*.08,oy=y-(portrait?0:x*.27);
     item.style.transform='translate('+(ball.width*.5+ox).toFixed(2)+'px,'+(ball.height*.5+oy).toFixed(2)+'px) translate(-50%,-50%) scale('+s.toFixed(4)+')';
     item.style.zIndex=String(10+Math.round(20*depth));
     item.style.opacity=(.67+.33*depth).toFixed(2);
     anchors.push([cx+ox,cy+oy]);
   }
   return anchors;
 }
 function draw(time,mode,progress,active,moving,force=false,finish=null){
   if(!w||!h||!eye)return;
   if(!force&&last!=null&&time-last<34)return;
   const dt=last==null?0:clamp(time-last,0,70);last=time;
   if(moving&&!hover&&!gesture&&!focus&&!reduce.matches)angle+=dt*.0002;
   const c=ctx;
   c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h);
   const anchors=globe(time);
   const act=mode==='reuse'?1:0,inkCol=act?rust:teal,r=eye.r;
   if(printed!==act)drawInk(act);
   const next=routes[act];
   if(mode==='compose')retrieve(progress/.213);
   const storing=mode==='store',end=finish!==null;
   // The foreground can only reveal an X or a Y after the corresponding write.
   
   chips[xIdx].classList.toggle('arrived',Boolean(act)||storing&&progress>.51);
   chips[yIdx].classList.toggle('arrived',end&&finish>.53);
   chips[xIdx].classList.toggle('charged',(storing&&progress>=.48)||Boolean(act)&&progress<.143);
   chips[yIdx].classList.toggle('charged',end&&finish>.49);
   for(let k=0;k<next.length;k++){
     const pathPts=next[k],lit=k===active||storing,alpha=lit?.96:.38;
     const col=k===1&&(act||storing)?rust:teal;
     path(c,pathPts,col,alpha,lit?2.35:1);
     ink(c,...pathPts[3],4.9,cream,1);ink(c,...pathPts[3],3.4,col,alpha);
     if(lit&&!storing)for(const n of [0,.5])pulse(pathPts,(time*.00068+n)%1,col);
   }
   arc(c,eye.x,eye.y,r+8,r+8,0,1,inkCol,2.6,-Math.PI/2,-Math.PI/2+tau*progress);
   ink(c,...at(eye,r+8,tau*progress-Math.PI/2),3.9,inkCol,1);
   if(storing||end){
     path(c,tail,inkCol,.95,2);
     for(let i=0;i<3;i++)pulse(tail,(time*.00042+i/3)%1,inkCol);
   }
   const stop=anchors[end?yIdx:xIdx];
   const recall=act&&progress<.143,save=storing&&progress<.62||end&&finish<.64;
   if(end!==fly.classList.contains('y-copy')){
     fly.classList.toggle('y-copy',end);const imgs=all('img',fly);imgs[0].hidden=end;imgs[1].hidden=!end;q('span',fly).textContent=end?'Y':'X';
   }
   if(!reduce.matches&&(save||recall)){
     const a=slots[1][0],p=end?finish/.64:save?progress/.62:progress/.143;
     // A copy of X travels into the bank and then returns to the input side.
     const voyage=save?route([eye.x,eye.y],stop):
       [stop,portrait?[eye.x-r*1.91,eye.y+r*1.62]:[ball.x,eye.y-r*1.49],
        portrait?[eye.x-r*1.94,eye.y-r*.92]:[a.x+r*.48,eye.y-r*1.47],[a.x,a.y]];
     const from=live(voyage,ease(p));
     const z=save?mix(.93*r,ball.width*.27,ease(p)):mix(.245*ball.width,a.width,ease(p))*(1-.32*Math.sin(p*Math.PI));
     const [x,y]=protect(from,z,recall?12:5);
     if(!recall)path(c,voyage,end?rust:teal,.35*Math.sin(p*Math.PI),1.3,[2,3]);
     fly.style.transform='translate('+x+'px,'+y+'px) translate(-50%,-50%) scale('+(z/160)+')';
     fly.style.left=(space.clientWidth-w)*.5+'px';fly.style.opacity=String(clamp(Math.min(p*7,(1-p)*10)));
   }else fly.style.opacity='0';
   c.globalAlpha=1;
 }
 bank.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')hover=true});
 bank.addEventListener('pointerleave',()=>hover=false);
 bank.addEventListener('focusin',e=>{focus=e.target.matches(':focus-visible')?e.target:null});
 bank.addEventListener('focusout',()=>focus=null);
 bank.addEventListener('pointerdown',e=>{
   if(!e.isPrimary||e.button!==0||e.target.closest('.browse-memory'))return;
   ignore=0;gesture={id:e.pointerId,x:e.clientX,y:e.clientY,angle,drag:false};
 });
 bank.addEventListener('pointermove',e=>{
   if(!gesture||e.pointerId!==gesture.id)return;
   const dx=e.clientX-gesture.x;
   if(!gesture.drag){
     if(Math.abs(dx)<5||Math.abs(dx)<Math.abs(e.clientY-gesture.y)*.85)return;
     gesture.drag=true;bank.setPointerCapture(e.pointerId);bank.classList.add('grabbing');
   }
   angle=gesture.angle+dx/ball.rx*1.6;select();
 });
 for(const evt of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(evt,e=>{
   if(!gesture||gesture.id!==e.pointerId||evt==='lostpointercapture'&&e.target!==bank)return;
   if(gesture.drag){ignore=performance.now()+270;bank.classList.remove('grabbing')}
   gesture=null;
 });
 bank.addEventListener('click',e=>{if(e.detail&&performance.now()<ignore){e.preventDefault();e.stopPropagation()}},true);
 bank.addEventListener('keydown',e=>{
   if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;
   e.preventDefault();let next=chips.indexOf(e.target);
   do next=(next+(e.key==='ArrowLeft'?-1:1)+chips.length)%chips.length;while(getComputedStyle(chips[next]).visibility==='hidden');
   angle=-next*tau/chips.length;chips[next].focus({preventScroll:true});select();
 });
 atlas.onload=()=>select(true);atlas.src='assets/lineage/memory.webp';
 resize();
 return {resize,draw};
};
