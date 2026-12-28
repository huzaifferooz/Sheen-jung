(function(){
 const root=document.documentElement;
 const game=document.getElementById("game-ui");
 const hint=document.getElementById("rotate-hint");
 const buttons=[document.getElementById("lobby-landscape"),document.getElementById("game-landscape"),document.getElementById("rotate-enter")];
 const portrait=matchMedia("(orientation: portrait)");
 const touch=matchMedia("(any-pointer: coarse)");
 let dismissed=false, gameWasVisible=false, orientationOwned=false, fullScreenOwned=false, resizeTimer=0;
 const isMobile=()=>touch.matches || (navigator.maxTouchPoints>0 && Math.min(innerWidth,innerHeight)<850);
 function refresh(){
  const mobile=isMobile(), active=!game.classList.contains("hidden");
  root.classList.toggle("is-touch-screen",mobile);
  root.classList.toggle("is-portrait",portrait.matches);
  if(active&&!gameWasVisible)dismissed=false;
  if(!active&&gameWasVisible){
   // Only release fullscreen and orientation requested by this game.
   if(orientationOwned){try{window.screen.orientation?.unlock?.()}catch{} orientationOwned=false}
   if(fullScreenOwned&&document.fullscreenElement){document.exitFullscreen?.().catch(()=>{});}
   fullScreenOwned=false;
  }
  gameWasVisible=active;
  const blocked=["waiting","results","help-modal","exit-modal"].some(id=>!document.getElementById(id).classList.contains("hidden"));
  hint.classList.toggle("hidden",!mobile||!active||!portrait.matches||dismissed||blocked);
 }
 function orientationChange(){
  refresh();clearTimeout(resizeTimer);
  resizeTimer=setTimeout(()=>{window.dispatchEvent(new Event("resize"));refresh()},220);
 }
 async function landscape(){
  if(!isMobile())return;
  // Browser fullscreen/lock both require a user gesture. iOS may not expose these APIs.
  let entered=false;
  try{
   if(!document.fullscreenElement&&document.documentElement.requestFullscreen){
    await document.documentElement.requestFullscreen();fullScreenOwned=true;entered=true;
   }
   if(window.screen.orientation?.lock){
    await window.screen.orientation.lock("landscape");orientationOwned=true;
   }
  }catch{/* Manual rotation remains available on unsupported devices. */}
  refresh();
  if(portrait.matches){
   dismissed=false;
   refresh();
   const text=document.getElementById("rotate-message");
   text.textContent="Rotate your phone sideways (turn off rotation lock if needed).";
  }
  if(entered)orientationChange();
 }
 for(const b of buttons)b.addEventListener("click",landscape);
 document.getElementById("rotate-dismiss").addEventListener("click",()=>{dismissed=true;refresh()});
 ["waiting","results","help-modal","exit-modal","game-ui"].forEach(id=>{
  new MutationObserver(refresh).observe(document.getElementById(id),{attributes:true,attributeFilter:["class"]});
 });
 if(portrait.addEventListener)portrait.addEventListener("change",orientationChange);
 else portrait.addListener(orientationChange);
 if(touch.addEventListener)touch.addEventListener("change",refresh);
 window.addEventListener("resize",refresh);
 window.addEventListener("orientationchange",orientationChange);
 document.addEventListener("fullscreenchange",()=>{if(!document.fullscreenElement)fullScreenOwned=false;orientationChange()});
 refresh();
})();
