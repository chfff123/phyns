// Resolve the visitor's saved preference before the first paint, including offline.
(() => {
  let choice;
  try { choice=localStorage.getItem("phyns.project.theme"); } catch {}
  const isDark=choice ? choice==="dark" : matchMedia("(prefers-color-scheme:dark)").matches;
  document.documentElement.dataset.theme=isDark?"dark":"light";
})();
