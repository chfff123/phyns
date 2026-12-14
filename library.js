(() => {
  "use strict";
  const data=window.PHYNS_LIBRARY,$=id=>document.getElementById(id);
  const listing=$("run-list"),viewer=$("archive-player"),gate=$("group"),outcome=$("outcome"),camera=$("camera"),query=$("search");
  const cover=$("archive-play");
  function showPlayer(){cover.hidden=true;viewer.controls=true;}
  cover.addEventListener("click",()=>{showPlayer();viewer.play().catch(()=>{});viewer.focus({preventScroll:true});});
  viewer.addEventListener("play",showPlayer);
  viewer.addEventListener("ended",()=>{viewer.controls=false;cover.hidden=false;});
  viewer.addEventListener("error",()=>{if(viewer.hasAttribute("src"))showPlayer();});
  const byId=new Map(data.runs.map(r=>[r.id,r])),featured=["box","handover","swap","w","x","y"].map(k=>data.featured[k]);
  const catalog=[...featured.map(k=>byId.get(k)),...data.runs.filter(r=>!featured.includes(r.id))];
  const groups=Object.entries(data.groups);
  const addOption=(target,name,value)=>target.add(new Option(name,value));
  for(const [k,name] of groups)addOption(gate,name+" ("+catalog.filter(r=>r.group===k).length+")",k);
  for(const name of new Set(catalog.map(r=>r.outcome)))addOption(outcome,name,name);
  $("count-entries").textContent=catalog.length;$("count-views").textContent=catalog.reduce((n,r)=>n+r.views.length,0);
  const norm=s=>s.normalize("NFKD").toLowerCase().trim().replace(/[‘’]/g,"'");
  const flat=s=>s.replace(/[^a-z0-9]/g,"");
  const index=new Map(catalog.map(r=>{
    const raw=norm([r.id,r.study,r.title,r.condition,r.outcome,data.groups[r.group],...r.views.map(v=>v[0])].join(" "));
    return [r.id,{raw,compressed:flat(raw)}];
  }));
  const per=8, totalPages=()=>Math.ceil(hits.length/per);
  let hits=[], current=null, selectedView=0, page=0;
  const prettyTime=v=>{let s=Math.round(v);return Math.floor(s/60)+":"+String(s%60).padStart(2,"0");};
  function urlFor(run,view){
    const url=new URL(location.href);url.search="";url.hash="";url.searchParams.set("run",run.id);if(view)url.searchParams.set("view",view+1);return url.href;
  }
  function save(){
    const u=new URL(location.href);u.search="";u.hash="";
    if(gate.value)u.searchParams.set("group",gate.value);
    if(outcome.value)u.searchParams.set("outcome",outcome.value);
    if(query.value.trim())u.searchParams.set("q",query.value.trim());
    if(current)u.searchParams.set("run",current.id);
    if(selectedView)u.searchParams.set("view",String(selectedView+1));
    if(page>0)u.searchParams.set("page",String(page+1));
    try{history.replaceState(null,"",u.href);}catch{}
  }
  function selectView(i,autoplay=false){
    if(!current)return;
    const views=current.views;selectedView=(Number.isInteger(i)&&i>=0&&i<views.length)?i:0;
    camera.value=String(selectedView);const [label,k]=views[selectedView],v=data.media[k];
    viewer.pause();viewer.poster=v.poster;viewer.src=v.file;viewer.setAttribute("aria-label",current.title+" · "+label);
    const box=viewer.parentElement;
    box.classList.toggle("square",v.rate===1&&current.group!=="bimanual");box.classList.toggle("wide",v.rate!==1);
    viewer.controls=autoplay;cover.hidden=autoplay;
    cover.setAttribute("aria-label","Play "+current.title+" · "+label);viewer.load();
    $("direct").href=v.file;$("permalink").href=urlFor(current,selectedView);
    $("play-time").textContent=prettyTime(v.seconds);
    let timing=v.rate===8?"The full recording plays at eightfold capture speed.":v.rate===1?"Playback follows the archived simulation timeline.":"Edited project footage.";
    if(views.length>1)timing+=" Each camera starts at the beginning of its recording.";
    $("timing-note").textContent=timing;
    if(autoplay)viewer.play().catch(()=>{if(viewer.paused)showPlayer();});
  }
  function open(run,view=0){
    $("detail").hidden=!run;$("no-matches").hidden=!!run;
    if(!run){
      current=null;selectedView=0;viewer.pause();viewer.removeAttribute("src");viewer.removeAttribute("poster");viewer.load();return;
    }
    if(run===current&&view===selectedView)return;
    current=run;
    $("run-heading").textContent=run.title;$("run-study").textContent=run.study;$("run-condition").textContent=run.condition;
    $("current-note").textContent=run.note;$("current-collection").textContent=data.groups[run.group];
    const badge=$("status-badge");badge.textContent=run.outcome;badge.dataset.tone=run.outcome==="Passed"?"pass":run.outcome==="Not passed"?"fail":"other";
    camera.replaceChildren();run.views.forEach(([name],i)=>addOption(camera,name,String(i)));camera.disabled=run.views.length<2;
    selectView(view);
  }
  function render(){
    const list=document.createDocumentFragment(), pageStart=per*page;
    for(const item of hits.slice(pageStart,pageStart+per)){
      const li=document.createElement("li"),b=document.createElement("button"),img=document.createElement("img"),caption=document.createElement("span"),title=document.createElement("strong"),meta=document.createElement("small");
      b.type="button";b.className="run-row";b.dataset.run=item.id;
      if(current===item)b.setAttribute("aria-current","true");
      img.src=data.media[item.views[0][1]].poster;img.alt="";img.width=92;img.height=62;img.loading="lazy";
      title.textContent=item.title;meta.textContent=item.study+" · "+item.outcome;
      caption.append(title,meta);b.append(img,caption);li.append(b);list.append(li);
      b.addEventListener("click",()=>{
        const previous=listing.querySelector("[aria-current]");if(previous)previous.removeAttribute("aria-current");
        b.setAttribute("aria-current","true");open(item);save();
        if(matchMedia("(max-width:680px)").matches||$("detail").getBoundingClientRect().top<0)$("detail").scrollIntoView({block:"start"});
      });
    }
    listing.replaceChildren(list);
    $("matches").textContent=hits.length+(hits.length===1?" entry":" entries");
    $("page-indicator").textContent=hits.length?(page+1)+" / "+totalPages():"0 / 0";
    $("prev-page").disabled=page===0;$("next-page").disabled=page+1>=totalPages();
  }
  function filter(preferred="",view=0,askedPage=-1){
    const terms=norm(query.value).split(/\s+/).filter(Boolean);
    hits=catalog.filter(r=>{
      if(gate.value&&r.group!==gate.value)return false;
      if(outcome.value&&r.outcome!==outcome.value)return false;
      const row=index.get(r.id);
      return terms.every(q=>row.raw.includes(q)||(flat(q).length>=3&&row.compressed.includes(flat(q))));
    });
    const where=hits.findIndex(h=>h.id===preferred);
    page=Number.isInteger(askedPage)&&askedPage>=0&&askedPage<totalPages()?askedPage:Math.floor(Math.max(0,where)/per);
    open(hits[where<0?per*page:where],view);render();save();
  }
  function reset(){gate.value="";query.value="";outcome.value="";filter();}
  $("filters").addEventListener("submit",e=>{e.preventDefault();filter();});
  query.addEventListener("input",()=>filter());gate.addEventListener("change",()=>filter());outcome.addEventListener("change",()=>filter());
  $("clear").addEventListener("click",reset);$("empty-reset").addEventListener("click",reset);
  camera.addEventListener("change",()=>{selectView(Number(camera.value),!viewer.paused);save();});
  for(const [button,delta] of [["prev-page",-1],["next-page",1]])$(button).addEventListener("click",()=>{
    const target=page+delta;if(target<0||target>=totalPages())return;page=target;render();save();
    const browser=document.querySelector(".browser-list");if(browser.getBoundingClientRect().top<0)browser.scrollIntoView({block:"start"});
    listing.querySelector("button")?.focus({preventScroll:true});
  });
  $("copy-run").addEventListener("click",async()=>{
    const target=$("permalink");const label=$("copy-run").querySelector("span");const address=target.href;
    try{await navigator.clipboard.writeText(address);label.textContent="Link copied";}
    catch{
      const field=document.createElement("input");field.value=address;field.readOnly=true;field.setAttribute("aria-label","Link to recording");field.className="url-field";
      for(const old of document.querySelectorAll(".url-field"))old.remove();
      target.parentElement.append(field);field.select();
      let copied=false;try{copied=document.execCommand("copy");}catch{}
      if(copied)field.remove();else field.addEventListener("blur",()=>field.remove(),{once:true});
      label.textContent=copied?"Link copied":"Link selected";
    }
    setTimeout(()=>{label.textContent="Copy link";},2000);
  });
  const params=new URL(location.href).searchParams;
  if(groups.some(([k])=>k===params.get("group")))gate.value=params.get("group");
  if(Array.from(outcome.options).some(v=>v.value===params.get("outcome")))outcome.value=params.get("outcome");
  query.value=params.get("q")||"";
  filter(params.get("run")||"",Number(params.get("view")||1)-1,Number(params.get("page")||0)-1);
})();
