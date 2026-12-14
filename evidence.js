/* Data transcribed from the preprint, Tables I and acquisition / reuse appendix tables. */
(() => {
 "use strict";
 const one=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s));
 const studyButtons=all("[data-study]"), metric=one("#metric"), bars=one("#plot-list");
 const benchmarkNote="30 minutes and 40 API requests per trial. Time and estimated API cost are means over successful trials.";
 const suites={
   derived:{
    tag:"E3-B · 10 derived goals × 3 checkpoints",
    title:"Reuse on derived goals",
    body:"Each method succeeded on all 30 trials. Of the 12 calls PhyNS made with source memory alone, three were for new scenes and nine addressed composed goals.",
    note:"Costs cover target execution only. Acquiring the source skills cost PhyNS an estimated $40.89.",
    names:["PhyNS","CaP-Agent0","ASPIRE"],
    measures:[["Target API cost","Total USD","money",[1.77,162.21,178.75]],["VLM calls","Total calls","number",[12,44,73]],["Time to success","Mean minutes","time",[6.23,10.93,10.73]],["Success","30 trials","ratio",[30,30,30],30]]
   },
   acquisition:{
    tag:"E3-A · 5 source tasks × 3 rounds",
    title:"Acquisition on five source tasks",
    body:"PhyNS completed all five tasks in each round. Its first 61 calls included saving the skills. It then completed rounds two and three from different starts without VLM reasoning.",
    note:"The first round had five PhyNS successes, four for CaP-Agent0 and three for ASPIRE. The ASPIRE protocol allowed scene resets.",
    names:["Round 1","Round 2","Round 3"],
    measures:[["PhyNS calls","VLM calls","number",[61,0,0]],["CaP-Agent0 calls","VLM calls","number",[7,8,6]],["ASPIRE calls","VLM calls","number",[4,6,5]],["PhyNS time","Mean minutes","time",[7.84,4.14,4.37]],["Acquisition cost","Total USD","money",[40.89,57.42,37.55]]]
   },
   long:{
    tag:"E1 · 10 held-out tasks × 3 starts",
    title:"Held-out long-horizon tasks",
    body:"The frozen memory contained no complete target programs. Successful LIBERO-Long trials used L3 reasoning. PhyNS solved 25 of the 30 starts.",
    note:benchmarkNote,
    names:["PhyNS","CaP-Agent0","ASPIRE-derived"],
    measures:[["Success rate","30 trials","percent",[25,8,21],30],["Time to success","Mean minutes","time",[12.12,17.32,14.66]],["API cost","Mean USD","money",[5.96,4.06,8.38]]]
   },
   base:{
    tag:"E1 · 43 tasks × 3 starts",
    title:"Source tasks",
    body:"PhyNS completed successful trials in 6.29 minutes on average. During two trials, the contact monitor paused motion after a sustained drop in force and passed recovery to L3.",
    note:benchmarkNote,
    names:["PhyNS","CaP-Agent0","ASPIRE-derived"],
    measures:[["Success rate","129 trials","percent",[123,91,121],129],["Time to success","Mean minutes","time",[6.29,13.94,8.94]],["API cost","Mean USD","money",[3.48,3.26,4.41]]]
   }
 };
 let suite;
 function draw(){
   const [label,unit,kind,values,denom]=suite.measures[+metric.value];
   const models=(suite===suites.acquisition&&kind==="money")?suites.derived.names:suite.names;
   const fmt=x=>kind==="money"?"$"+x.toFixed(2):kind==="time"?x.toFixed(2):kind==="percent"?x+"/"+denom+"  ·  "+(100*x/denom).toFixed(1)+"%":kind==="ratio"?x+"/"+denom:String(x);
   one("#unit").textContent=unit;
   one("#chart-title").textContent=label+", "+unit;
   one("#chart-foot").textContent=kind==="money"?"Estimated at common API rates.":kind==="time"?"Time from instruction to first success, among successful trials.":kind==="number"?"Calls summed across all trials in each condition.":"All scheduled starts are included.";
   const max=denom||Math.max(...values,1);
   bars.classList.toggle("by-round",models[0]==="Round 1");
   bars.replaceChildren(...values.map((v,j)=>{
     const li=document.createElement("li");
     li.innerHTML="<div><span></span><strong></strong></div><div class='bar-track'><i></i></div>";
     li.querySelector("span").textContent=models[j];li.querySelector("strong").textContent=fmt(v);
     li.querySelector("i").style.width=v?"max(3px,"+(100*v/max)+"%)":"0";
     return li;
   }));
 }
 function study(key){
   suite=suites[key];
   studyButtons.forEach(el=>el.setAttribute("aria-pressed",String(el.dataset.study===key)));
   ["code","heading","copy","note"].forEach((field,i)=>one("#study-"+field).textContent=[suite.tag,suite.title,suite.body,suite.note][i]);
   metric.replaceChildren(...suite.measures.map(([title],i)=>new Option(title,i)));
   metric.value="0";metric.hidden=false;draw();
 }
 studyButtons.forEach(button=>button.addEventListener("click",()=>study(button.dataset.study)));
 all("[data-show]").forEach(link=>link.addEventListener("click",()=>{one("#metric-detail").open=true;study(link.dataset.show)}));
 metric.addEventListener("change",draw);study("derived");
 const plan=one(".plan"),explanation=one("#explainer"),ok=explanation.textContent,pass=plan.innerHTML;
 function strategy(type){
   const parts=type==="parts";
   all("[data-mode]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.mode===type)));
   one(".logic").dataset.strategy=type;one("#plan-label").textContent=parts?"Selected placements":"Constraints on the plan";
   plan.innerHTML=parts?pass:"<p><b>Source A</b>Both objects go to the basket</p><p><b>Source B</b>Stove activation is inseparable</p>";
   one(".statusline").textContent=parts?"3/3 successful trials":"0/3 successful trials";
   explanation.textContent=parts?ok:"Rebinding a single destination cannot send the two objects to different places. Chaining the routines also retains the stove operation. The planner finds no complete plan.";
 }
 all("[data-mode]").forEach(b=>b.addEventListener("click",()=>strategy(b.dataset.mode)));
 document.documentElement.classList.add('interactive');
})();
