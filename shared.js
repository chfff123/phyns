(() => {
  "use strict";
  const root=document.documentElement, toggle=document.querySelector(".theme"), menu=document.querySelector(".menu");
  const key="phyns.project.theme",system=matchMedia("(prefers-color-scheme: dark)");
  const reflect=()=>{ const dark=root.dataset.theme==="dark";toggle.setAttribute("aria-pressed",String(dark));toggle.setAttribute("aria-label",dark?"Use light theme":"Use dark theme"); };
  reflect();toggle.hidden=false;
  toggle.addEventListener("click",()=>{
    root.dataset.theme=root.dataset.theme==="dark"?"light":"dark";
    try{localStorage.setItem(key,root.dataset.theme);}catch{}reflect();
  });
  system.addEventListener("change",()=>{
    try{if(localStorage.getItem(key))return;}catch{}
    root.dataset.theme=system.matches?"dark":"light";reflect();
  });
  document.addEventListener("keydown",e=>{
    if(e.key==="Escape" && menu.open){menu.open=false;menu.querySelector("summary").focus();}
  });
  document.addEventListener("click",e=>{
    if(menu.open&&(!menu.contains(e.target)||e.target.closest("a")))menu.open=false;
  });
  menu.addEventListener("focusout",()=>requestAnimationFrame(()=>{if(!menu.contains(document.activeElement))menu.open=false;}));
  window.addEventListener("resize",()=>{if(menu.offsetWidth===0)menu.open=false;});
  window.phyCopy=async(button,text,node)=>{
    const status=button.querySelector("span");const label=button.dataset.originalLabel||status.textContent;button.dataset.originalLabel=label;
    try{
      await navigator.clipboard.writeText(text);status.textContent="Copied";
    }catch{
      const sel=getSelection(),range=document.createRange();range.selectNodeContents(node);sel.removeAllRanges();sel.addRange(range);
      let copied=false;try{copied=document.execCommand("copy");}catch{}
      if(copied)sel.removeAllRanges();
      status.textContent=copied?"Copied":"Text selected";
    }
    clearTimeout(button._resetTimer);button._resetTimer=setTimeout(()=>{status.textContent=label;},2100);
  };
})();
